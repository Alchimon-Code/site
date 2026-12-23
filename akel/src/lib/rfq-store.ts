"use client";

import { useSyncExternalStore } from "react";
import { rfqDraftSchema, type RfqDraft } from "@/domain/schemas";
import { EMPTY_DRAFT } from "./rfq-draft";

const KEY = "akel.rfq.v1";
const BROKEN_KEY = "akel.rfq.broken";

export type RfqState = {
  /** loading — сервер и первый кадр гидратации: содержимое localStorage ещё неизвестно. */
  status: "loading" | "ready";
  draft: RfqDraft;
  /** Сообщение, если черновик не прочитан или не сохраняется. */
  problem: string | null;
};

const LOADING: RfqState = { status: "loading", draft: EMPTY_DRAFT, problem: null };
let state: RfqState | null = null;
const listeners = new Set<() => void>();

function read(): RfqState {
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(KEY);
    if (!raw) return { status: "ready", draft: EMPTY_DRAFT, problem: null };
    return { status: "ready", draft: rfqDraftSchema.parse(JSON.parse(raw)), problem: null };
  } catch {
    if (raw === null) return { status: "ready", draft: EMPTY_DRAFT, problem: "Браузер запретил доступ к хранилищу. Черновик пропадёт после закрытия вкладки, скачайте его в XLSX." };
    // Не затираем: исходный текст можно достать и починить вручную.
    try { localStorage.setItem(BROKEN_KEY, raw); } catch { /* места нет, исходник остаётся под основным ключом до первой записи */ }
    return { status: "ready", draft: EMPTY_DRAFT, problem: `Сохранённый черновик повреждён и не открылся. Копия лежит в хранилище браузера под ключом ${BROKEN_KEY}.` };
  }
}

const snapshot = (): RfqState => (state ??= read());
const emit = () => listeners.forEach((l) => l());

function onStorage(e: StorageEvent) {
  if (e.key !== KEY && e.key !== null) return;
  state = read();
  emit();
}

function subscribe(listener: () => void) {
  if (!listeners.size) window.addEventListener("storage", onStorage);
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
    if (!listeners.size) window.removeEventListener("storage", onStorage);
  };
}

export function updateDraft(change: (d: RfqDraft) => RfqDraft): void {
  const draft = change(snapshot().draft);
  let problem: string | null = null;
  try {
    localStorage.setItem(KEY, JSON.stringify(draft));
  } catch {
    problem = "Черновик не сохраняется: хранилище браузера недоступно или заполнено. Скачайте заявку в XLSX, чтобы не потерять её.";
  }
  state = { status: "ready", draft, problem };
  emit();
}

export const useRfq = (): RfqState => useSyncExternalStore(subscribe, snapshot, () => LOADING);
