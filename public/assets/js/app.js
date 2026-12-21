/* ============================================================================
   ALCHIMON · app.js — дымка и искры, каталог-фильтр, оракул расчётов,
   ритуал заказа (модалка + ключ), FAQ, тосты. Zero-dep.
   ========================================================================== */
(function () {
  'use strict';

  /* ---------- Утилиты ---------- */
  var qs = function (sel, ctx) { return (ctx || document).querySelector(sel); };
  var qsa = function (sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); };
  var on = function (el, ev, fn, opts) { if (el) el.addEventListener(ev, fn, opts); };
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function fmtMoney(n) {
    return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + ' ₽';
  }

  /* ---------- Reveal при скролле (с многоуровневой страховкой) ---------- */
  (function reveal() {
    var els = qsa('[data-reveal]');
    if (!els.length) return;
    if (!('IntersectionObserver' in window) || reduceMotion) {
      els.forEach(function (el) { el.classList.add('is-visible'); });
      return;
    }

    function sweep() {
      var vh = window.innerHeight || 800;
      els.forEach(function (el) {
        if (el.classList.contains('is-visible')) return;
        var r = el.getBoundingClientRect();
        if (r.top < vh * 1.15 && r.bottom > -60) el.classList.add('is-visible');
      });
    }

    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    els.forEach(function (el) { io.observe(el); });

    /* Страховка №1: скролл/ризайз/загрузка — пассивная проверка геометрии */
    var ticking = false;
    function schedule() {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(function () { ticking = false; sweep(); });
    }
    on(window, 'scroll', schedule, { passive: true });
    on(window, 'resize', schedule);
    on(window, 'load', schedule);

    /* Страховка №2: геометрический sweep каждые 2 с */
    var sweeps = 0;
    var timer = setInterval(function () {
      sweep();
      if (++sweeps > 25) clearInterval(timer);
    }, 2000);

    /* Страховка №2b: через 6 секунд показать всё безусловно —
       анимация приятна, но контент не должен зависеть от неё
       (печать, скриншоты, webview, нестандартные рендеры) */
    setTimeout(revealAll, 6000);

    /* Страховка №3: перед печатью — показать всё без анимаций */
    function revealAll() {
      els.forEach(function (el) { el.classList.add('is-visible'); });
    }
    on(window, 'beforeprint', revealAll);
    if (window.matchMedia) {
      var mq = window.matchMedia('print');
      if (mq.addEventListener) mq.addEventListener('change', function (e) { if (e.matches) revealAll(); });
    }
    sweep();
  })();

  /* ---------- Шапка: скролл, бургер, скроллспай ---------- */
  (function header() {
    var el = qs('.header');
    var burger = qs('.burger');
    var mobileNav = qs('.mobile-nav');
    var lastY = -1;

    function onScroll() {
      var y = window.scrollY | 0;
      if (y === lastY) return;
      lastY = y;
      if (el) el.classList.toggle('is-scrolled', y > 24);
    }
    on(window, 'scroll', onScroll, { passive: true });
    onScroll();

    function closeMenu() {
      if (!burger || !mobileNav) return;
      burger.classList.remove('is-open');
      burger.setAttribute('aria-expanded', 'false');
      mobileNav.classList.remove('is-open');
      document.body.style.overflow = '';
    }
    on(burger, 'click', function () {
      var open = !mobileNav.classList.contains('is-open');
      burger.classList.toggle('is-open', open);
      burger.setAttribute('aria-expanded', String(open));
      mobileNav.classList.toggle('is-open', open);
      document.body.style.overflow = open ? 'hidden' : '';
    });
    qsa('.mobile-nav a').forEach(function (a) { on(a, 'click', closeMenu); });

    /* Плавный скролл с учётом фиксированной шапки */
    on(document, 'click', function (e) {
      var a = e.target.closest && e.target.closest('a[href^="#"]');
      if (!a) return;
      if (a.hasAttribute('data-order')) return; /* кнопки заказа открывают модалку */
      var id = a.getAttribute('href');
      if (!id || id === '#' || id.length < 2) return;
      var target = qs(id);
      if (!target) return;
      e.preventDefault();
      closeMenu();
      var headerH = el ? el.offsetHeight : 70;
      var top = target.getBoundingClientRect().top + window.scrollY - headerH - 10;
      window.scrollTo({ top: Math.max(top, 0), behavior: reduceMotion ? 'auto' : 'smooth' });
    });

    /* Активный пункт навигации */
    var links = qsa('.nav__link');
    var map = {};
    links.forEach(function (a) {
      var t = qs(a.getAttribute('href'));
      if (t) map[t.id] = a;
    });
    if ('IntersectionObserver' in window && Object.keys(map).length) {
      var spy = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            links.forEach(function (a) { a.classList.remove('is-active'); });
            var a = map[entry.target.id];
            if (a) a.classList.add('is-active');
          }
        });
      }, { rootMargin: '-38% 0px -54% 0px' });
      Object.keys(map).forEach(function (id) { spy.observe(qs('#' + id)); });
    }
  })();

  /* ---------- Свечение курсора ---------- */
  (function cursorGlow() {
    if (reduceMotion || !window.matchMedia('(pointer: fine)').matches) return;
    var glow = document.createElement('div');
    glow.className = 'cursor-glow';
    glow.style.opacity = '0';
    document.body.appendChild(glow);
    var tx = -600, ty = -600, x = -600, y = -600, raf = 0;

    function tick() {
      x += (tx - x) * 0.12;
      y += (ty - y) * 0.12;
      glow.style.transform = 'translate(' + x + 'px,' + y + 'px) translate(-50%,-50%)';
      raf = requestAnimationFrame(tick);
    }
    on(window, 'mousemove', function (e) {
      tx = e.clientX; ty = e.clientY;
      glow.style.opacity = '1';
      if (!raf) raf = requestAnimationFrame(tick);
    }, { passive: true });
  })();

  /* ---------- Парящие искры (canvas-дымка) ---------- */
  (function motes() {
    var canvas = qs('#motes');
    if (!canvas || !canvas.getContext) return;
    var ctx = canvas.getContext('2d');
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var W = 0, H = 0, parts = [];

    function resize() {
      W = window.innerWidth; H = window.innerHeight;
      canvas.width = W * dpr; canvas.height = H * dpr;
      canvas.style.width = W + 'px'; canvas.style.height = H + 'px';
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    function seed() {
      var count = Math.min(90, Math.round(W / 16));
      parts = [];
      for (var i = 0; i < count; i++) {
        parts.push({
          x: Math.random() * W,
          y: Math.random() * H,
          r: 0.6 + Math.random() * 1.9,
          vy: -(0.08 + Math.random() * 0.3),
          sway: Math.random() * Math.PI * 2,
          swaySpeed: 0.002 + Math.random() * 0.006,
          a: 0.12 + Math.random() * 0.5,
          warm: Math.random() > 0.72
        });
      }
    }
    function draw() {
      ctx.clearRect(0, 0, W, H);
      for (var i = 0; i < parts.length; i++) {
        var p = parts[i];
        p.y += p.vy;
        p.sway += p.swaySpeed;
        p.x += Math.sin(p.sway) * 0.22;
        if (p.y < -12) { p.y = H + 10; p.x = Math.random() * W; }
        if (p.x < -12) p.x = W + 10;
        if (p.x > W + 12) p.x = -10;
        var alpha = p.a * (0.7 + 0.3 * Math.sin(p.sway * 2));
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = p.warm
          ? 'rgba(255, 170, 90,' + alpha + ')'
          : 'rgba(220, 190, 110,' + alpha + ')';
        ctx.fill();
      }
    }
    resize(); seed();
    on(window, 'resize', function () { resize(); seed(); }, { passive: true });
    if (reduceMotion) { draw(); return; }
    (function loop() {
      draw();
      requestAnimationFrame(loop);
    })();
  })();

  /* ---------- Параллакс печати в герое ---------- */
  (function heroParallax() {
    var hero = qs('.hero');
    var ring = qs('.hero__sigil-ring');
    if (!hero || !ring || reduceMotion) return;
    on(hero, 'mousemove', function (e) {
      var r = hero.getBoundingClientRect();
      var dx = (e.clientX - r.left) / r.width - 0.5;
      var dy = (e.clientY - r.top) / r.height - 0.5;
      ring.style.transform = 'translateY(-50%) translate(' + (dx * 22) + 'px,' + (dy * 18) + 'px)';
    }, { passive: true });
    on(hero, 'mouseleave', function () {
      ring.style.transform = 'translateY(-50%)';
    });
  })();

  /* ---------- Каталог: поиск и фильтры ---------- */
  (function catalog() {
    var grid = qs('#catalog-grid');
    if (!grid) return;
    var cards = qsa('.artifact', grid);
    var chips = qsa('.filter-chips .chip');
    var input = qs('#catalog-search');
    var empty = qs('#catalog-empty');
    var counter = qs('#catalog-count');
    var activeCat = 'all';

    function apply() {
      var q = (input && input.value || '').trim().toLowerCase();
      var visible = 0;
      cards.forEach(function (card) {
        var cat = card.getAttribute('data-cat') || '';
        var hay = card.getAttribute('data-search') || '';
        var okCat = activeCat === 'all' || cat === activeCat;
        var okQ = !q || hay.indexOf(q) !== -1;
        var show = okCat && okQ;
        card.style.display = show ? '' : 'none';
        if (show) visible++;
      });
      if (empty) empty.classList.toggle('is-visible', visible === 0);
      if (counter) counter.textContent = String(visible);
    }

    chips.forEach(function (chip) {
      on(chip, 'click', function () {
        chips.forEach(function (c) { c.classList.remove('is-active'); });
        chip.classList.add('is-active');
        activeCat = chip.getAttribute('data-filter') || 'all';
        apply();
      });
    });
    if (input) {
      var t = 0;
      on(input, 'input', function () {
        clearTimeout(t);
        t = setTimeout(apply, 120);
      });
    }
    apply();
  })();

  /* ---------- FAQ аккордеон ---------- */
  (function faq() {
    qsa('.faq__item').forEach(function (item) {
      var btn = qs('.faq__q', item);
      on(btn, 'click', function () {
        var open = item.classList.toggle('is-open');
        if (btn) btn.setAttribute('aria-expanded', String(open));
      });
    });
  })();

  /* ---------- Оракул расчётов (кабельный) ---------- */
  (function oracle() {
    var root = qs('#oracle');
    if (!root) return;

    var power = qs('#o-power', root);
    var length = qs('#o-length', root);
    var phase = qs('#o-phase', root);
    var cosf = qs('#o-cosf', root);
    var outPower = qs('#o-power-out', root);
    var outLength = qs('#o-length-out', root);
    var outCosf = qs('#o-cosf-out', root);
    var outCurrent = qs('#o-current', root);
    var outBreaker = qs('#o-breaker', root);
    var outSection = qs('#o-section', root);
    var outDU = qs('#o-du', root);
    var outVerdict = qs('#o-verdict', root);
    var outDUStatus = qs('#o-du-status', root);

    var BREAKERS = [6, 10, 16, 20, 25, 32, 40, 50, 63, 80, 100, 125, 160];
    var SECTIONS = [
      { s: 1.5, iz: 19 }, { s: 2.5, iz: 25 }, { s: 4, iz: 35 }, { s: 6, iz: 42 },
      { s: 10, iz: 55 }, { s: 16, iz: 75 }, { s: 25, iz: 95 }, { s: 35, iz: 115 },
      { s: 50, iz: 145 }, { s: 70, iz: 185 }
    ];
    var RHO = 0.0175;

    function fillRange(el) {
      if (!el) return;
      var min = +el.min || 0, max = +el.max || 100;
      var pct = ((+el.value - min) / (max - min)) * 100;
      el.style.setProperty('--fill', pct + '%');
    }

    function calc() {
      if (!power) return;
      var P = +power.value;
      var L = +length.value;
      var pf = +cosf.value;
      var is3 = phase && phase.value === '3';

      if (outPower) outPower.textContent = P.toLocaleString('ru-RU') + ' кВт';
      if (outLength) outLength.textContent = L + ' м';
      if (outCosf) outCosf.textContent = pf.toFixed(2).replace('.', ',');

      var I = is3 ? (P * 1000) / (1.732 * 380 * pf) : (P * 1000) / (220 * pf);
      var breaker = BREAKERS.find(function (b) { return b >= I; }) || 160;
      var sec = SECTIONS.find(function (x) { return x.iz >= I; }) || SECTIONS[SECTIONS.length - 1];
      var dU = is3
        ? (1.732 * L * I * RHO) / (sec.s * 380) * 100
        : (2 * L * I * RHO) / (sec.s * 220) * 100;

      if (outCurrent) {
        var target = I;
        var start = parseFloat((outCurrent.textContent || '0').replace(',', '.')) || 0;
        if (reduceMotion || Math.abs(target - start) < 0.05) {
          outCurrent.textContent = target.toFixed(1).replace('.', ',');
        } else {
          var t0 = performance.now();
          cancelAnimationFrame(outCurrent._raf);
          (function tick(now) {
            var k = Math.min((now - t0) / 280, 1);
            var v = start + (target - start) * (1 - Math.pow(1 - k, 3));
            outCurrent.textContent = v.toFixed(1).replace('.', ',');
            if (k < 1) outCurrent._raf = requestAnimationFrame(tick);
          })(t0);
        }
      }
      if (outBreaker) outBreaker.textContent = 'автомат ' + breaker + ' А';
      if (outSection) outSection.textContent = 'кабель ' + String(sec.s).replace('.', ',') + ' мм² · медь';
      if (outDU) outDU.textContent = dU.toFixed(1).replace('.', ',') + ' %';

      if (outDUStatus) {
        if (dU <= 3) {
          outDUStatus.textContent = 'ритуал чист';
          outDUStatus.className = 'ok';
        } else if (dU <= 5) {
          outDUStatus.textContent = 'в допуске';
          outDUStatus.className = 'warn';
        } else {
          outDUStatus.textContent = 'линия дышит тяжело';
          outDUStatus.className = 'warn';
        }
      }
      if (outVerdict) {
        outVerdict.textContent = dU <= 5
          ? 'Оракул вещает: сечение выбрано верно.'
          : 'Оракул вещает: увеличьте сечение на ступень.';
      }
      [power, length, cosf].forEach(fillRange);
    }

    [power, length, cosf, phase].forEach(function (el) {
      on(el, 'input', calc);
      on(el, 'change', calc);
    });
    calc();
  })();

  /* ---------- Тосты ---------- */
  var toasts = qs('#toasts');
  function toast(title, text, type) {
    if (!toasts) return;
    var el = document.createElement('div');
    el.className = 'toast' + (type === 'error' ? ' toast--error' : '');
    el.innerHTML =
      '<span class="toast__icon">' + (type === 'error' ? '!' : '✓') + '</span>' +
      '<div class="toast__body"><div class="toast__title"></div><div class="toast__text"></div></div>';
    qs('.toast__title', el).textContent = title;
    qs('.toast__text', el).textContent = text;
    toasts.appendChild(el);
    setTimeout(function () {
      el.classList.add('is-leaving');
      setTimeout(function () { el.remove(); }, 380);
    }, 5200);
  }

  /* ---------- Демо-режим API (как на Pages без бекенда) ---------- */
  function postJSON(url, body) {
    return fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    }).then(function (r) {
      if (r.status === 404) {
        var err = new Error('demo');
        err.demo = true;
        throw err;
      }
      return r.json().then(function (data) {
        if (!r.ok) { var e = new Error(data.error || 'Ошибка'); e.data = data; throw e; }
        return data;
      });
    });
  }

  function demoKey() {
    var alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    function chunk() {
      var s = '';
      for (var i = 0; i < 4; i++) s += alphabet[Math.floor(Math.random() * alphabet.length)];
      return s;
    }
    return 'ALCH-' + chunk() + '-' + chunk() + '-' + chunk();
  }

  /* ---------- Модалка заказа ---------- */
  (function orderModal() {
    var modal = qs('#order-modal');
    if (!modal) return;
    var nameEl = qs('#order-name', modal);
    var priceEl = qs('#order-price', modal);
    var totalEl = qs('#order-total', modal);
    var form = qs('#order-form', modal);
    var success = qs('#order-success', modal);
    var keyEl = qs('#order-key', modal);
    var seg = qsa('.seg__btn', modal);
    var current = { id: '', name: '', term: 'perp', prices: { d30: 0, y1: 0, perp: 0 } };

    function updatePrice() {
      var p = current.prices[current.term] || 0;
      var labels = { d30: '30 дней', y1: '1 год', perp: 'бессрочно' };
      if (priceEl) priceEl.textContent = fmtMoney(p) + ' · ' + labels[current.term];
      if (totalEl) totalEl.innerHTML = fmtMoney(p) + '<small>' + labels[current.term] + '</small>';
    }

    function open(data) {
      current.id = data.id;
      current.name = data.name;
      current.prices = { d30: +data.p30 || 0, y1: +data.pyear || 0, perp: +data.perp || 0 };
      current.term = data.term && current.prices[data.term] ? data.term : 'perp';
      if (nameEl) nameEl.textContent = data.name;
      seg.forEach(function (b) {
        b.classList.toggle('is-active', b.getAttribute('data-term') === current.term);
      });
      if (form) form.style.display = '';
      if (success) success.style.display = 'none';
      updatePrice();
      modal.classList.add('is-open');
      document.body.style.overflow = 'hidden';
    }
    function close() {
      modal.classList.remove('is-open');
      document.body.style.overflow = '';
    }

    qsa('[data-order]').forEach(function (btn) {
      on(btn, 'click', function () {
        open({
          id: btn.getAttribute('data-order'),
          name: btn.getAttribute('data-name') || 'Продукт',
          p30: btn.getAttribute('data-p30'),
          pyear: btn.getAttribute('data-pyear'),
          perp: btn.getAttribute('data-perp'),
          term: btn.getAttribute('data-term') || 'perp'
        });
      });
    });

    seg.forEach(function (b) {
      on(b, 'click', function () {
        seg.forEach(function (x) { x.classList.remove('is-active'); });
        b.classList.add('is-active');
        current.term = b.getAttribute('data-term') || 'perp';
        updatePrice();
      });
    });

    qsa('[data-modal-close]', modal).forEach(function (el) { on(el, 'click', close); });
    on(modal, 'click', function (e) { if (e.target === modal) close(); });
    on(document, 'keydown', function (e) {
      if (e.key === 'Escape' && modal.classList.contains('is-open')) close();
    });

    /* Копирование ключа */
    var copyBtn = qs('#order-copy', modal);
    on(copyBtn, 'click', function () {
      if (!keyEl) return;
      var text = keyEl.textContent.trim();
      function done() { toast('Скопировано', 'Ключ активации в буфере обмена.'); }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(done, function () { toast('Копирование', text); });
      } else {
        toast('Ключ', text);
      }
    });

    function showSuccess(key) {
      if (keyEl) keyEl.textContent = key;
      if (form) form.style.display = 'none';
      if (success) success.style.display = '';
    }

    if (form) {
      on(form, 'submit', function (e) {
        e.preventDefault();
        var email = qs('#order-email', form);
        var hwid = qs('#order-hwid', form);
        var terms = qs('#order-terms', form);
        var ok = true;

        [email, hwid].forEach(function (f) {
          var wrap = f && f.closest('.field');
          if (wrap) wrap.classList.remove('is-error');
        });

        if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value.trim())) {
          ok = false;
          var wrap = email && email.closest('.field');
          if (wrap) wrap.classList.add('is-error');
        }
        if (!terms || !terms.checked) {
          ok = false;
          toast('Нужно согласие', 'Примите условия оферты и согласие на обработку данных.', 'error');
        }
        if (!ok) return;

        var payload = {
          productId: current.id,
          term: current.term,
          hwid: hwid ? hwid.value.trim() : '',
          email: email.value.trim()
        };

        var btn = qs('button[type="submit"]', form);
        if (btn) { btn.disabled = true; btn.textContent = 'Совершается ритуал…'; }

        postJSON('/api/order', payload).then(function (data) {
          if (btn) { btn.disabled = false; btn.textContent = 'Получить ключ'; }
          showSuccess(data.activationKey || data.licenseKey || demoKey());
          toast('Ключ у вас', 'Активационный ключ выдан. Чек придёт на почту.');
        }).catch(function (err) {
          if (btn) { btn.disabled = false; btn.textContent = 'Получить ключ'; }
          if (err && err.demo) {
            showSuccess(demoKey());
            toast('Демо-режим', 'Бекенд не подключён — ключ сгенерирован локально для демонстрации.');
          } else {
            toast('Не удалось выдать ключ', (err && err.message) || 'Попробуйте позже.', 'error');
          }
        });
      });
    }
  })();

  /* ---------- Подписка в подвале ---------- */
  (function newsletter() {
    var form = qs('#newsletter-form');
    if (!form) return;
    on(form, 'submit', function (e) {
      e.preventDefault();
      var input = qs('input[type="email"]', form);
      var email = input ? input.value.trim() : '';
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        toast('Проверьте почту', 'Похоже, адрес указан с ошибкой.', 'error');
        return;
      }
      postJSON('/api/subscribe', { email: email }).then(function () {
        toast('Готово', 'Вы подписаны на вести мастерской.');
        if (input) input.value = '';
      }).catch(function (err) {
        if (err && err.demo) {
          toast('Готово', 'Вы подписаны (демо-режим).');
          if (input) input.value = '';
        } else {
          toast('Не вышло', (err && err.message) || 'Попробуйте позже.', 'error');
        }
      });
    });
  })();

  /* ---------- Фитиль прогресса ---------- */
  (function scrollFuse() {
    if (reduceMotion) return;
    var fuse = document.createElement('div');
    fuse.className = 'scroll-fuse';
    fuse.innerHTML = '<i></i>';
    document.body.appendChild(fuse);
    var bar = fuse.firstChild;
    var ticking = false;
    function update() {
      var max = document.documentElement.scrollHeight - window.innerHeight;
      var pct = max > 0 ? (window.scrollY / max) * 100 : 0;
      bar.style.width = pct + '%';
    }
    on(window, 'scroll', function () {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(function () { ticking = false; update(); });
    }, { passive: true });
    update();
  })();

  /* ---------- Призыв букв в заголовке героя ---------- */
  (function summonLetters() {
    if (reduceMotion) return;
    var lines = qsa('.hero__title .line');
    if (!lines.length) return;
    var idx = 0;
    lines.forEach(function (line, li) {
      var text = line.textContent;
      line.textContent = '';
      text.split('').forEach(function (ch) {
        if (ch === ' ') {
          line.appendChild(document.createTextNode(' '));
          idx++;
          return;
        }
        var s = document.createElement('span');
        s.className = 'ch';
        s.textContent = ch;
        s.style.animationDelay = (160 + idx * 34 + li * 140) + 'ms';
        line.appendChild(s);
        idx++;
      });
    });
  })();

  /* ---------- Плавное проявление изображений ---------- */
  (function imageFade() {
    qsa('.artifact__media img, .flagship__card img, .grimoire__inner img').forEach(function (img) {
      if (img.complete) return;
      img.classList.add('is-fading');
      function done() { img.classList.add('is-loaded'); }
      img.addEventListener('load', done, { once: true });
      img.addEventListener('error', done, { once: true });
    });
  })();

  /* ---------- Магнитные кнопки ---------- */
  (function magnetic() {
    if (reduceMotion || !window.matchMedia('(pointer: fine)').matches) return;
    qsa('.btn--gold, .btn--ember').forEach(function (btn) {
      on(btn, 'mousemove', function (e) {
        var r = btn.getBoundingClientRect();
        var dx = e.clientX - (r.left + r.width / 2);
        var dy = e.clientY - (r.top + r.height / 2);
        btn.style.transform = 'translate(' + (dx * 0.14).toFixed(1) + 'px,' + (dy * 0.2).toFixed(1) + 'px)';
      });
      on(btn, 'mouseleave', function () { btn.style.transform = ''; });
    });
  })();

  /* ---------- Печать логотипа: пасхалка ---------- */
  (function seal() {
    var brand = qs('.header .brand');
    if (!brand) return;
    var clicks = 0, t = 0;
    on(brand, 'click', function (e) {
      var atHome = /\/$|index\.html$/.test(location.pathname);
      if (atHome) e.preventDefault();
      var now = Date.now();
      clicks = (now - t < 1600) ? clicks + 1 : 1;
      t = now;
      if (clicks >= 5) {
        clicks = 0;
        toast('Печать открыта', 'Мастерская шепчет: точность — это терпение, ставшее формулой.');
      }
    });
  })();

  /* ---------- Парящие руны в тумане ---------- */
  (function runes() {
    if (reduceMotion) return;
    var glyphs = ['✦', '◆', '❖', '☾', '⚗', '✧', '✵'];
    qsa('.fog').forEach(function (fog) {
      for (var i = 0; i < 7; i++) {
        var r = document.createElement('span');
        r.className = 'rune';
        r.setAttribute('aria-hidden', 'true');
        r.textContent = glyphs[i % glyphs.length];
        r.style.left = (5 + Math.random() * 90).toFixed(1) + '%';
        r.style.top = (6 + Math.random() * 88).toFixed(1) + '%';
        r.style.fontSize = (13 + Math.random() * 22).toFixed(0) + 'px';
        r.style.animationDuration = (7 + Math.random() * 8).toFixed(1) + 's';
        r.style.animationDelay = (-Math.random() * 9).toFixed(1) + 's';
        var o = (0.16 + Math.random() * 0.34).toFixed(2);
        r.style.setProperty('--o', o);
        r.style.opacity = o;
        fog.appendChild(r);
      }
    });
  })();

})();
