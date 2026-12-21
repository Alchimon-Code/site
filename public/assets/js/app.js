/* ============================================================================
   NEXORA · app.js — интерактив и анимации фронтенда:
   шапка, мобильное меню, reveal-система, параллакс, счётчики, табы, FAQ,
   тарифный переключатель, модальное окно заказа, формы, тосты, калькулятор.
   Работает и с Node-бекендом, и в статическом демо-режиме (GitHub Pages).
   ========================================================================== */
'use strict';

/* ---------- Утилиты ---------- */
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const fmt = (n, digits = 0) =>
  new Intl.NumberFormat('ru-RU', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(n);

const debounce = (fn, ms) => {
  let t;
  return (...args) => {
    clearTimeout(t);
    t = setTimeout(() => fn(...args), ms);
  };
};

/* ---------- Мини-стили (скролл-прогресс, якоря) ---------- */
document.head.insertAdjacentHTML(
  'beforeend',
  `<style>
    .scroll-progress{position:fixed;top:0;left:0;right:0;height:3px;z-index:1200;transform-origin:0 50%;transform:scaleX(0);
      background:linear-gradient(90deg,var(--accent),var(--amber));pointer-events:none}
    [id]{scroll-margin-top:calc(var(--header-h) + 22px)}
  </style>`
);

/* ---------- Тосты ---------- */
const toastsEl = (() => {
  const el = document.createElement('div');
  el.className = 'toasts';
  el.setAttribute('aria-live', 'polite');
  document.body.appendChild(el);
  return el;
})();

function showToast(title, text = '', type = 'success') {
  const el = document.createElement('div');
  el.className = `toast${type === 'error' ? ' toast--error' : ''}`;
  el.innerHTML = `
    <div class="toast__icon">${type === 'error'
      ? '<svg width="12" height="12" viewBox="0 0 12 12" fill="none"><path d="M2 2l8 8M10 2l-8 8" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>'
      : '<svg width="12" height="12" viewBox="0 0 12 12" fill="none"><path d="M2 6.2 4.8 9 10 3.4" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>'}
    </div>
    <div class="toast__body">
      <div class="toast__title"></div>
      <div class="toast__text"></div>
    </div>`;
  $('.toast__title', el).textContent = title;
  $('.toast__text', el).textContent = text;
  toastsEl.appendChild(el);
  setTimeout(() => {
    el.classList.add('is-leaving');
    el.addEventListener('animationend', () => el.remove(), { once: true });
  }, 4200);
}

/* ---------- API и демо-режим статического хостинга ----------
   На GitHub Pages нет сервера: POST уходит в 404, и мы эмулируем
   ответ прямо в браузере, чтобы демо оставался интерактивным. */
async function apiPost(path, payload) {
  try {
    const res = await fetch(path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (res.status === 404) return { demo: true };
    return await res.json();
  } catch {
    return { demo: true };
  }
}

const KEY_ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
function demoLicenseKey() {
  const block = () =>
    Array.from({ length: 5 }, () => KEY_ALPHABET[Math.floor(Math.random() * KEY_ALPHABET.length)]).join('');
  return `NX-${block()}-${block()}-${block()}`;
}
function demoTicket() {
  const d = new Date();
  const ymd = `${String(d.getFullYear()).slice(2)}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
  return `INC-${ymd}-${String(Math.floor(Math.random() * 9000) + 1000)}`;
}

/* ---------- Шапка и мобильное меню ---------- */
const header = $('[data-header]');
const onScrollHeader = () => {
  if (!header) return;
  header.classList.toggle('is-scrolled', window.scrollY > 24);
};
onScrollHeader();
window.addEventListener('scroll', onScrollHeader, { passive: true });

const burger = $('[data-burger]');
const mobileNav = $('[data-mobile-nav]');
if (burger && mobileNav) {
  const toggle = (open) => {
    burger.classList.toggle('is-open', open);
    mobileNav.classList.toggle('is-open', open);
    document.body.style.overflow = open ? 'hidden' : '';
    burger.setAttribute('aria-expanded', String(open));
  };
  burger.addEventListener('click', () => toggle(!mobileNav.classList.contains('is-open')));
  $$('.mobile-nav__link', mobileNav).forEach((l) => l.addEventListener('click', () => toggle(false)));
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') toggle(false);
  });
}

/* Активный пункт навигации */
(() => {
  const path = location.pathname.replace(/\/+$/, '') || '/';
  $$('.nav__link, .mobile-nav__link').forEach((link) => {
    const href = (link.getAttribute('href') || '').replace(/\/+$/, '');
    const isHome = href === '' || href === 'index.html' || href === '/';
    if ((isHome && (path === '/' || path.endsWith('index.html'))) || (!isHome && path.endsWith(href))) {
      link.classList.add('is-active');
    }
  });
})();

/* ---------- Скролл-прогресс ---------- */
(() => {
  const bar = document.createElement('div');
  bar.className = 'scroll-progress';
  document.body.appendChild(bar);
  const update = () => {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    bar.style.transform = `scaleX(${max > 0 ? Math.min(window.scrollY / max, 1) : 0})`;
  };
  update();
  window.addEventListener('scroll', update, { passive: true });
  window.addEventListener('resize', update);
})();

/* ---------- Reveal-система (появление при скролле) ---------- */
(() => {
  const items = $$('[data-reveal]');
  if (!items.length) return;
  const forceAll = () => {
    items.forEach((el) => {
      el.classList.add('is-visible');
      el.style.opacity = '1';
      el.style.transform = 'none';
    });
  };
  if (prefersReducedMotion || !('IntersectionObserver' in window)) {
    forceAll();
    return;
  }
  let ioAlive = false;
  const io = new IntersectionObserver(
    (entries) => {
      ioAlive = true;
      for (const entry of entries) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          io.unobserve(entry.target);
        }
      }
    },
    { threshold: 0.12, rootMargin: '0px 0px -7% 0px' }
  );
  items.forEach((el) => io.observe(el));

  // Страховка для превью-фреймов, где IntersectionObserver может
  // не отработать (троттлинг скрытого iframe и т.п.): показываем контент.
  setTimeout(() => {
    if (!ioAlive) forceAll();
  }, 2200);
})();

/* ---------- Параллакс героя за курсором ---------- */
(() => {
  const hero = $('[data-parallax-scope]');
  if (!hero || prefersReducedMotion) return;
  const layers = $$('[data-parallax]', hero);
  if (!layers.length) return;
  let raf = null;
  hero.addEventListener('mousemove', (e) => {
    if (raf) return;
    raf = requestAnimationFrame(() => {
      const r = hero.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5;
      const y = (e.clientY - r.top) / r.height - 0.5;
      layers.forEach((el) => {
        const depth = Number(el.dataset.parallax) || 10;
        el.style.transform = `translate3d(${-x * depth}px, ${-y * depth}px, 0)`;
      });
      raf = null;
    });
  });
  hero.addEventListener('mouseleave', () => {
    layers.forEach((el) => (el.style.transform = ''));
  });
})();

/* ---------- Магнитные кнопки ---------- */
(() => {
  if (prefersReducedMotion) return;
  $$('[data-magnetic]').forEach((btn) => {
    btn.addEventListener('mousemove', (e) => {
      const r = btn.getBoundingClientRect();
      const x = e.clientX - r.left - r.width / 2;
      const y = e.clientY - r.top - r.height / 2;
      btn.style.transform = `translate(${x * 0.18}px, ${y * 0.22}px)`;
    });
    btn.addEventListener('mouseleave', () => {
      btn.style.transform = '';
    });
  });
})();

/* ---------- Анимация счётчиков ---------- */
function animateCounter(el, target, { digits = 0, suffix = '', prefix = '', duration = 1600 } = {}) {
  if (prefersReducedMotion) {
    el.textContent = prefix + fmt(target, digits) + suffix;
    return;
  }
  const start = performance.now();
  const tick = (now) => {
    const p = Math.min((now - start) / duration, 1);
    const eased = 1 - Math.pow(1 - p, 3);
    el.textContent = prefix + fmt(target * eased, digits) + suffix;
    if (p < 1) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

(() => {
  const counters = $$('[data-counter]');
  if (!counters.length) return;

  const run = (el) => {
    const digits = Number(el.dataset.digits || 0);
    const suffix = el.dataset.suffix || '';
    const prefix = el.dataset.prefix || '';
    const fallback = Number(el.dataset.counter || 0);
    const key = el.dataset.key;
    const api = el.dataset.source === 'api';

    if (api && key) {
      fetch('api/stats')
        .then((r) => (r.ok ? r.json() : Promise.reject()))
        .then((data) => {
          const val = Number(data[key] ?? fallback);
          animateCounter(el, val, { digits, suffix, prefix });
        })
        .catch(() => animateCounter(el, fallback, { digits, suffix, prefix }));
    } else {
      animateCounter(el, fallback, { digits, suffix, prefix });
    }
  };

  if (!('IntersectionObserver' in window)) {
    counters.forEach(run);
    return;
  }
  const io = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          run(entry.target);
          io.unobserve(entry.target);
        }
      }
    },
    { threshold: 0.4 }
  );
  counters.forEach((el) => io.observe(el));
})();

/* ---------- Марки-бегущая строка (дублируем контент) ---------- */
$$('.marquee__track').forEach((track) => {
  track.innerHTML += track.innerHTML;
});

/* ---------- Табы ---------- */
$$('[data-tabs]').forEach((scope) => {
  const tabs = $$('.tab', scope);
  const panels = $$('.tab-panel', scope);
  tabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      tabs.forEach((t) => t.classList.toggle('is-active', t === tab));
      panels.forEach((p) => p.classList.toggle('is-active', p.dataset.panel === tab.dataset.tab));
    });
  });
});

/* ---------- FAQ-аккордеон ---------- */
$$('.faq').forEach((faq) => {
  $$('.faq__item', faq).forEach((item) => {
    const q = $('.faq__q', item);
    if (!q) return;
    q.addEventListener('click', () => {
      const isOpen = item.classList.contains('is-open');
      $$('.faq__item', faq).forEach((i) => {
        i.classList.remove('is-open');
        const btn = $('.faq__q', i);
        if (btn) btn.setAttribute('aria-expanded', 'false');
      });
      if (!isOpen) {
        item.classList.add('is-open');
        q.setAttribute('aria-expanded', 'true');
      }
    });
  });
});

/* ---------- Тарифы: переключатель оплаты ---------- */
(() => {
  const toggle = $('[data-billing]');
  if (!toggle) return;
  const buttons = $$('.billing__btn', toggle);
  const priceEls = $$('[data-monthly]');

  const setBilling = (mode) => {
    buttons.forEach((b) => b.classList.toggle('is-active', b.dataset.billingBtn === mode));
    priceEls.forEach((el) => {
      const next = Number(mode === 'yearly' ? el.dataset.yearly : el.dataset.monthly);
      animateCounter(el, next, { duration: 520 });
    });
    $$('[data-billed-note]').forEach((el) => {
      el.textContent = mode === 'yearly' ? el.dataset.billedYearly : el.dataset.billedMonthly;
    });
    document.body.dataset.billing = mode;
  };

  buttons.forEach((b) => b.addEventListener('click', () => setBilling(b.dataset.billingBtn)));
})();

/* ---------- Планы и модальное окно заказа ---------- */
const PLANS = {
  solo: {
    name: 'Solo',
    monthly: 1490, // ₽/мес
    yearlyPerMonth: 1192, // ₽/мес при годовой оплате
    minSeats: 1,
    maxSeats: 1,
    seatMonthly: 0,
    seatYearlyPerMonth: 0,
  },
  team: {
    name: 'Team',
    monthly: 4900, // ₽/мес за 5 мест
    baseSeats: 5,
    yearlyPerMonth: 3920,
    minSeats: 5,
    maxSeats: 60,
    seatMonthly: 890,
    seatYearlyPerMonth: 712,
  },
};
const PROMOS = { WELCOME15: 0.15 };

function calcOrder(planId, billing, seats) {
  const p = PLANS[planId];
  if (!p) return null;
  const extraSeats = Math.max(0, seats - (p.baseSeats || p.minSeats));
  const perMonth =
    billing === 'yearly'
      ? p.yearlyPerMonth + extraSeats * p.seatYearlyPerMonth
      : p.monthly + extraSeats * p.seatMonthly;
  const months = billing === 'yearly' ? 12 : 1;
  return { perMonth, months, total: perMonth * months };
}

const modal = $('[data-order-modal]');
const modalPlanName = $('[data-modal-plan-name]');
const modalPlanPrice = $('[data-modal-plan-price]');
const modalSeats = $('[data-modal-seats]');
const modalEmail = $('[data-modal-email]');
const modalPromo = $('[data-modal-promo]');
const modalTotal = $('[data-modal-total]');
const modalTotalNote = $('[data-modal-total-note]');
const orderForm = $('[data-order-form]');
const orderSuccess = $('[data-order-success]');

let currentPlan = 'solo';
let currentBilling = 'monthly';

function updateOrderTotal() {
  if (!modalTotal) return;
  const seats = Math.max(1, Number(modalSeats?.value || 1));
  const promoCode = (modalPromo?.value || '').trim().toUpperCase();
  const calc = calcOrder(currentPlan, currentBilling, seats);
  if (!calc) return;
  const discount = PROMOS[promoCode] || 0;
  const total = Math.round(calc.total * (1 - discount));
  animateCounter(modalTotal, total, { duration: 420 });
  modalTotalNote.textContent =
    (discount ? `Промокод −${Math.round(discount * 100)}% · ` : '') +
    (currentBilling === 'yearly'
      ? `годовая оплата · ${fmt(calc.perMonth)} ₽/мес`
      : `помесячная оплата · ${fmt(calc.perMonth)} ₽/мес`);
}

function openOrderModal(planId) {
  if (!modal || !PLANS[planId]) return;
  currentPlan = planId;
  currentBilling = document.body.dataset.billing === 'yearly' ? 'yearly' : 'monthly';
  const p = PLANS[planId];
  if (modalPlanName) modalPlanName.textContent = `Тариф ${p.name}`;
  if (modalPlanPrice) {
    modalPlanPrice.textContent =
      currentBilling === 'yearly'
        ? `${fmt(p.yearlyPerMonth)} ₽/мес`
        : `${fmt(p.monthly)} ₽/мес`;
  }
  if (modalSeats) {
    modalSeats.min = p.minSeats;
    modalSeats.max = p.maxSeats;
    modalSeats.value = p.minSeats;
    modalSeats.disabled = p.minSeats === p.maxSeats;
  }
  if (orderForm) orderForm.style.display = '';
  if (orderSuccess) orderSuccess.classList.remove('is-visible');
  $$('.seg__btn', modal).forEach((b) =>
    b.classList.toggle('is-active', b.dataset.seg === currentBilling)
  );
  updateOrderTotal();
  modal.classList.add('is-open');
  document.body.style.overflow = 'hidden';
  setTimeout(() => modalEmail?.focus(), 260);
}

function closeOrderModal() {
  if (!modal) return;
  modal.classList.remove('is-open');
  document.body.style.overflow = '';
}

$$('[data-order]').forEach((btn) => {
  btn.addEventListener('click', () => openOrderModal(btn.dataset.order));
});
$$('[data-modal-close]').forEach((btn) => btn.addEventListener('click', closeOrderModal));
modal?.addEventListener('click', (e) => {
  if (e.target === modal) closeOrderModal();
});
window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') closeOrderModal();
});

$$('.seg__btn', modal || document).forEach((b) => {
  b.addEventListener('click', () => {
    currentBilling = b.dataset.seg;
    $$('.seg__btn', modal).forEach((x) => x.classList.toggle('is-active', x === b));
    const p = PLANS[currentPlan];
    if (modalPlanPrice && p) {
      modalPlanPrice.textContent =
        currentBilling === 'yearly'
          ? `${fmt(p.yearlyPerMonth)} ₽/мес`
          : `${fmt(p.monthly)} ₽/мес`;
    }
    updateOrderTotal();
  });
});

modalSeats?.addEventListener('input', updateOrderTotal);
modalPromo?.addEventListener('input', debounce(updateOrderTotal, 250));

/* Валидация и отправка заказа */
orderForm?.addEventListener('submit', async (e) => {
  e.preventDefault();
  const emailField = modalEmail?.closest('.field');
  const email = (modalEmail?.value || '').trim();
  const validEmail = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email);
  emailField?.classList.toggle('is-error', !validEmail);
  if (!validEmail) return;

  const agree = $('[data-modal-agree]', orderForm);
  if (agree && !agree.checked) {
    showToast('Нужно согласие', 'Отметьте согласие с условиями лицензионного договора.', 'error');
    return;
  }

  const submitBtn = $('button[type="submit"]', orderForm);
  const originalText = submitBtn?.textContent;
  if (submitBtn) {
    submitBtn.disabled = true;
    submitBtn.textContent = 'Оформляем…';
  }

  try {
    const data = await apiPost('api/order', {
      plan: currentPlan,
      billing: currentBilling,
      seats: Number(modalSeats?.value || 1),
      email,
      promo: (modalPromo?.value || '').trim().toUpperCase(),
    });

    orderForm.style.display = 'none';
    orderSuccess.classList.add('is-visible');
    const keyEl = $('[data-license-key]', orderSuccess);
    const metaEl = $('[data-order-meta]', orderSuccess);

    if (data.demo) {
      // Статический хостинг: генерируем ключ прямо в браузере
      if (keyEl) keyEl.textContent = demoLicenseKey();
      const calc = calcOrder(currentPlan, currentBilling, Number(modalSeats?.value || 1)) || { total: 0 };
      const discount = PROMOS[(modalPromo?.value || '').trim().toUpperCase()] || 0;
      if (metaEl) {
        metaEl.textContent =
          `${PLANS[currentPlan].name} · ${currentBilling === 'yearly' ? 'годовая' : 'помесячная'} оплата · ` +
          `${fmt(Math.round(calc.total * (1 - discount)))} ₽ · демо-режим`;
      }
      showToast('Демо-режим', 'Сервер недоступен — заказ и ключ сгенерированы в браузере.');
      return;
    }

    if (!data.ok) throw new Error(data.error || 'Не удалось оформить заказ');
    if (keyEl) keyEl.textContent = data.order.licenseKey;
    if (metaEl) {
      metaEl.textContent = `${data.order.planName} · ${data.order.billing === 'yearly' ? 'годовая' : 'помесячная'} оплата · ${fmt(data.order.total)} ₽`;
    }
    showToast('Заказ оформлен', `Лицензия ${data.order.id} активна. Ключ продублирован на почту.`);
  } catch (err) {
    showToast('Ошибка оформления', err.message || 'Попробуйте позже.', 'error');
  } finally {
    if (submitBtn) {
      submitBtn.disabled = false;
      submitBtn.textContent = originalText;
    }
  }
});

/* Копирование ключа */
$$('[data-copy]').forEach((btn) => {
  btn.addEventListener('click', async () => {
    const sel = btn.dataset.copy;
    const el = $(sel);
    const text = el?.textContent?.trim();
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      showToast('Скопировано', 'Ключ лицензии в буфере обмена.');
    } catch {
      showToast('Копирование недоступно', 'Выделите ключ вручную.', 'error');
    }
  });
});

/* ---------- Форма контактов ---------- */
const contactForm = $('[data-contact-form]');
if (contactForm) {
  const successBox = $('[data-form-success]', contactForm.parentElement);
  contactForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    let valid = true;
    const fields = {
      name: $('[name="name"]', contactForm),
      email: $('[name="email"]', contactForm),
      message: $('[name="message"]', contactForm),
    };
    Object.entries(fields).forEach(([key, input]) => {
      if (!input) return;
      const value = input.value.trim();
      const ok = key === 'email'
        ? /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value)
        : key === 'message' ? value.length >= 10 : value.length >= 2;
      input.closest('.field')?.classList.toggle('is-error', !ok);
      if (!ok) valid = false;
    });
    const consent = $('[name="consent"]', contactForm);
    if (consent && !consent.checked) {
      showToast('Нужно согласие', 'Подтвердите согласие на обработку данных.', 'error');
      valid = false;
    }
    if (!valid) return;

    const submitBtn = $('button[type="submit"]', contactForm);
    const originalText = submitBtn?.textContent;
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = 'Отправляем…';
    }
    try {
      const data = await apiPost('api/contact', {
        name: fields.name?.value.trim(),
        email: fields.email?.value.trim(),
        company: $('[name="company"]', contactForm)?.value.trim() || '',
        topic: $('[name="topic"]', contactForm)?.value || 'other',
        message: fields.message?.value.trim(),
        consent: true,
      });
      contactForm.style.display = 'none';
      successBox?.classList.add('is-visible');
      if (data.demo) {
        showToast('Демо-режим', `Обращение ${demoTicket()} принято (без сервера).`);
      } else {
        if (!data.ok) throw new Error(data.error || 'Не удалось отправить сообщение');
        showToast('Сообщение отправлено', `Обращение №${data.ticket} — ответим в течение рабочего дня.`);
      }
    } catch (err) {
      showToast('Ошибка отправки', err.message || 'Попробуйте позже.', 'error');
    } finally {
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = originalText;
      }
    }
  });
}

/* ---------- Подписка в подвале ---------- */
$$('[data-subscribe]').forEach((form) => {
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const input = $('input[type="email"]', form);
    const email = (input?.value || '').trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
      showToast('Проверьте почту', 'Похоже, адрес указан с ошибкой.', 'error');
      return;
    }
    try {
      const data = await apiPost('api/subscribe', { email });
      input.value = '';
      if (data.demo) {
        showToast('Демо-режим', 'Подписка записана в браузере (сервер недоступен).');
      } else {
        if (!data.ok) throw new Error(data.error || 'Не удалось подписаться');
        showToast('Вы подписаны', 'Раз в две недели — разборы и обновления продукта.');
      }
    } catch (err) {
      showToast('Ошибка', err.message || 'Попробуйте позже.', 'error');
    }
  });
});

/* ---------- Калькулятор экономии (pricing) ---------- */
(() => {
  const calc = $('[data-calculator]');
  if (!calc) return;
  const teamRange = $('[data-calc="team"]', calc);
  const hoursRange = $('[data-calc="hours"]', calc);
  const rateRange = $('[data-calc="rate"]', calc);
  const outTeam = $('[data-calc-out="team"]', calc);
  const outHours = $('[data-calc-out="hours"]', calc);
  const outRate = $('[data-calc-out="rate"]', calc);
  const outMonthly = $$('[data-calc-out="monthly"]', calc);
  const outAnnual = $$('[data-calc-out="annual"]', calc);
  const outPayback = $('[data-calc-out="payback"]', calc);

  const fill = (range) => {
    const pct = ((range.value - range.min) / (range.max - range.min)) * 100;
    range.style.setProperty('--fill', `${pct}%`);
  };

  const recalc = () => {
    [teamRange, hoursRange, rateRange].forEach(fill);
    const team = Number(teamRange.value);
    const hours = Number(hoursRange.value);
    const rate = Number(rateRange.value);
    outTeam.textContent = `${team} чел.`;
    outHours.textContent = `${hours} ч/нед`;
    outRate.textContent = `${fmt(rate)} ₽`;

    const AUTOMATION_SHARE = 0.38; // долю рутины берёт на себя Nexora
    const monthlySave = Math.round(hours * 4.33 * rate * AUTOMATION_SHARE);
    const annualSave = monthlySave * 12;
    const planCostMonthly = team <= 5 ? 4900 : 4900 + (team - 5) * 890;
    const paybackMonths = monthlySave > 0 ? planCostMonthly / monthlySave : 0;

    outMonthly.forEach((el) => animateCounter(el, monthlySave, { duration: 500 }));
    outAnnual.forEach((el) => animateCounter(el, annualSave, { duration: 600 }));
    outPayback.textContent = paybackMonths < 1 ? 'меньше месяца' : `${paybackMonths.toFixed(1)} мес`;
  };

  [teamRange, hoursRange, rateRange].forEach((r) => r?.addEventListener('input', recalc));
  recalc();
})();

/* ---------- Кнопка «наверх» ---------- */
$$('[data-to-top]').forEach((btn) => {
  btn.addEventListener('click', (e) => {
    e.preventDefault();
    window.scrollTo({ top: 0, behavior: prefersReducedMotion ? 'auto' : 'smooth' });
  });
});

/* ---------- Год в подвале ---------- */
$$('[data-year]').forEach((el) => {
  el.textContent = String(new Date().getFullYear());
});

/* ---------- Failsafe: герой всегда виден ----------
   CSS-анимации могут «замёрзнуть» в скрытых превью-фреймах —
   через 2,2 с принудительно показываем заголовочную зону. */
setTimeout(() => {
  $$('[data-hero]').forEach((el) => {
    const op = getComputedStyle(el).opacity;
    if (op !== '1') {
      el.style.opacity = '1';
      el.style.transform = 'none';
    }
  });
}, 2200);
