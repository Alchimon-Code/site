/**
 * Валидация входных данных и тарифная математика.
 * Сервер — источник истины по ценам: клиентские цифры только для отображения.
 */
'use strict';

const crypto = require('crypto');

/* ---------- Валидация ---------- */
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function cleanStr(value, { min = 0, max = 10000, field = 'поле' } = {}) {
  if (typeof value !== 'string') return { ok: false, error: `${field}: ожидается строка` };
  // Убираем управляющие символы и обрезаем
  const v = value.replace(/[\u0000-\u001f\u007f]/g, '').trim();
  if (v.length < min) return { ok: false, error: `${field}: минимум ${min} символов` };
  if (v.length > max) return { ok: false, error: `${field}: максимум ${max} символов` };
  return { ok: true, value: v };
}

function cleanEmail(value) {
  const r = cleanStr(value, { min: 5, max: 254, field: 'email' });
  if (!r.ok) return r;
  const email = r.value.toLowerCase();
  if (!EMAIL_RE.test(email)) return { ok: false, error: 'email: некорректный адрес' };
  return { ok: true, value: email };
}

function cleanInt(value, { min, max, field = 'поле' }) {
  const n = Number(value);
  if (!Number.isFinite(n)) return { ok: false, error: `${field}: ожидается число` };
  const i = Math.round(n);
  if (i < min || i > max) return { ok: false, error: `${field}: допустимо от ${min} до ${max}` };
  return { ok: true, value: i };
}

function cleanEnum(value, allowed, field = 'поле') {
  if (!allowed.includes(value)) return { ok: false, error: `${field}: недопустимое значение` };
  return { ok: true, value };
}

/* ---------- Тарифы ---------- */
const PLANS = {
  solo: {
    name: 'Solo',
    monthly: 1490, // ₽/мес
    yearlyTotal: 14300, // ₽/год (скидка ~20%)
    baseSeats: 1,
    minSeats: 1,
    maxSeats: 1,
    seatMonthly: 0,
    seatYearlyTotal: 0,
  },
  team: {
    name: 'Team',
    monthly: 4900, // ₽/мес за базовые места
    yearlyTotal: 47040, // ₽/год
    baseSeats: 5,
    minSeats: 5,
    maxSeats: 60,
    seatMonthly: 890, // ₽/мес за место сверх базовых
    seatYearlyTotal: 8544, // ₽/год за место
  },
};

const PROMOS = {
  WELCOME15: { rate: 0.15, label: 'Промокод −15%' },
};

function calcOrder(planId, billing, seats, promoCode) {
  const plan = PLANS[planId];
  if (!plan) return { ok: false, error: 'Неизвестный тариф' };

  const seatsClamped = Math.min(Math.max(Math.round(seats) || plan.minSeats, plan.minSeats), plan.maxSeats);
  const extra = Math.max(0, seatsClamped - plan.baseSeats);

  let total;
  if (billing === 'yearly') {
    total = plan.yearlyTotal + extra * plan.seatYearlyTotal;
  } else {
    total = plan.monthly + extra * plan.seatMonthly;
  }

  const promo = PROMOS[promoCode] ? promoCode : null;
  const discount = promo ? PROMOS[promo].rate : 0;
  const finalTotal = Math.round(total * (1 - discount));
  const months = billing === 'yearly' ? 12 : 1;

  return {
    ok: true,
    plan: planId,
    planName: plan.name,
    billing,
    seats: seatsClamped,
    months,
    total,
    finalTotal,
    discount,
    promo,
    perMonth: Math.round(finalTotal / months),
    currency: 'RUB',
  };
}

/* ---------- Ключи лицензий и номера ---------- */
const KEY_ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ'; // без 0/O, 1/I

function generateLicenseKey() {
  const block = () => {
    const bytes = crypto.randomBytes(5);
    let out = '';
    for (const b of bytes) out += KEY_ALPHABET[b % KEY_ALPHABET.length];
    return out;
  };
  return `NX-${block()}-${block()}-${block()}`;
}

function makeOrderId(seq) {
  return `NX-${new Date().getFullYear()}-${String(seq).padStart(5, '0')}`;
}

function makeTicketId(seq) {
  const d = new Date();
  const ymd = `${String(d.getFullYear()).slice(2)}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
  return `INC-${ymd}-${String(seq).padStart(4, '0')}`;
}

module.exports = {
  cleanStr,
  cleanEmail,
  cleanInt,
  cleanEnum,
  PLANS,
  PROMOS,
  calcOrder,
  generateLicenseKey,
  makeOrderId,
  makeTicketId,
};
