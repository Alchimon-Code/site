"use client";

import { matchCodes } from "./api-client";
import { RFQ_MAX_LINES } from "./limits";
import { makeLine, type LineInput } from "./rfq-draft";
import { updateDraft } from "./rfq-store";

/** Подбирает позиции на сервере и дописывает их в черновик. При ошибке черновик не меняется. */
export async function addToDraft(inputs: LineInput[]): Promise<number> {
  const results = await matchCodes(inputs.map((i) => i.requested));
  const lines = inputs.map((input, i) => makeLine(input, results[i] ?? { kind: "none", suggestions: [] }));
  updateDraft((d) => {
    if (d.lines.length + lines.length > RFQ_MAX_LINES) throw new Error(`В заявке помещается ${RFQ_MAX_LINES} строк, сейчас в ней ${d.lines.length}.`);
    return { ...d, lines: [...d.lines, ...lines] };
  });
  return lines.length;
}
