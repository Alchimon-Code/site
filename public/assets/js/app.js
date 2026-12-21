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

  /* ---------- Звуковая алхимия ---------- */
  var soundFx = (function () {
    var actx = null, master = null, bus = null;
    var enabled = true;
    try { enabled = localStorage.getItem('alchimon-fx') !== 'off'; } catch (e) { /* приватный режим */ }

    function ensure() {
      if (actx) {
        if (actx.state === 'suspended') actx.resume();
        return true;
      }
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      actx = new AC();
      master = actx.createGain();
      master.gain.value = 0.85;
      bus = actx.createGain();
      bus.gain.value = 1;
      bus.connect(master);
      master.connect(actx.destination);
      return true;
    }

    function tone(freq, dur, type, gain, slideTo, delay) {
      var t = actx.currentTime + (delay || 0);
      var o = actx.createOscillator();
      var g = actx.createGain();
      o.type = type || 'sine';
      o.frequency.setValueAtTime(freq, t);
      if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(gain, t + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g);
      g.connect(bus);
      o.start(t);
      o.stop(t + dur + 0.05);
    }

    function noise(dur, freq, gain, delay, sweepTo) {
      var t = actx.currentTime + (delay || 0);
      var len = Math.ceil(actx.sampleRate * dur);
      var buf = actx.createBuffer(1, len, actx.sampleRate);
      var d = buf.getChannelData(0);
      for (var i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
      var src = actx.createBufferSource();
      src.buffer = buf;
      var f = actx.createBiquadFilter();
      f.type = 'bandpass';
      f.Q.value = 1.1;
      f.frequency.setValueAtTime(freq, t);
      if (sweepTo) f.frequency.exponentialRampToValueAtTime(sweepTo, t + dur);
      var g = actx.createGain();
      g.gain.setValueAtTime(gain, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      src.connect(f);
      f.connect(g);
      g.connect(bus);
      src.start(t);
    }

    var voices = {
      tick: function () {
        var p = 860 + Math.random() * 260;
        tone(p, 0.085, 'triangle', 0.05);
        noise(0.045, 2600, 0.022);
      },
      seal: function () {
        tone(155, 0.38, 'sine', 0.1, 68);
        tone(655, 0.55, 'triangle', 0.045);
        noise(0.32, 850, 0.028, 0, 300);
      },
      close: function () {
        tone(310, 0.18, 'sine', 0.055, 175);
        noise(0.12, 700, 0.02, 0, 350);
      },
      chime: function () {
        tone(784, 1.05, 'sine', 0.05);
        tone(988, 1.0, 'sine', 0.045, 0, 0.09);
        tone(1319, 1.2, 'sine', 0.04, 0, 0.18);
      },
      whoosh: function () {
        noise(0.55, 320, 0.045, 0, 1400);
      }
    };

    function play(name) {
      if (!enabled) return;
      try {
        if (!ensure()) return;
        if (voices[name]) voices[name]();
      } catch (e) { /* тишина вместо ошибки */ }
    }

    /* кнопка-переключатель */
    var btn = document.createElement('button');
    btn.className = 'fx-btn' + (enabled ? ' is-on' : '');
    btn.type = 'button';
    btn.setAttribute('aria-label', 'Звуки ритуала');
    btn.innerHTML = '✦<span class="whisper-btn__label">звуки ритуала</span>';
    document.body.appendChild(btn);
    on(btn, 'click', function () {
      enabled = !enabled;
      try { localStorage.setItem('alchimon-fx', enabled ? 'on' : 'off'); } catch (e) { /* ok */ }
      btn.classList.toggle('is-on', enabled);
      if (enabled) play('chime');
    });

    /* делегирование: клики по интерфейсу */
    on(document, 'click', function (e) {
      var t = e.target.closest && e.target.closest('a, button');
      if (!t || t === btn) return;
      if (t.hasAttribute('data-order') || t.hasAttribute('data-folio')) {
        play('seal');
      } else if (t.hasAttribute('data-modal-close')) {
        play('close');
      } else if (t.matches('a[href^="#"]')) {
        play('whoosh');
      } else {
        play('tick');
      }
    }, true);

    return { play: play, get enabled() { return enabled; } };
  })();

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
    var mx = 0, my = 0, scrollOff = 0;
    function applyRing() {
      ring.style.transform = 'translateY(-50%) translate(' + mx + 'px,' + (my + scrollOff) + 'px)';
    }
    on(hero, 'mousemove', function (e) {
      var r = hero.getBoundingClientRect();
      mx = ((e.clientX - r.left) / r.width - 0.5) * 22;
      my = ((e.clientY - r.top) / r.height - 0.5) * 18;
      applyRing();
    }, { passive: true });
    on(window, 'scroll', function () {
      var y = window.scrollY;
      scrollOff = y < window.innerHeight * 1.6 ? y * -0.09 : scrollOff;
      applyRing();
    }, { passive: true });
    on(hero, 'mouseleave', function () {
      mx = 0; my = 0;
      applyRing();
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
    soundFx.play(type === 'error' ? 'close' : 'chime');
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
    var glyphs = ['✦', '✧', '·', '✵'];
    qsa('.fog').forEach(function (fog) {
      for (var i = 0; i < 4; i++) {
        var r = document.createElement('span');
        r.className = 'rune';
        r.setAttribute('aria-hidden', 'true');
        r.textContent = glyphs[i % glyphs.length];
        r.style.left = (5 + Math.random() * 90).toFixed(1) + '%';
        r.style.top = (6 + Math.random() * 88).toFixed(1) + '%';
        r.style.fontSize = (10 + Math.random() * 9).toFixed(0) + 'px';
        r.style.animationDuration = (7 + Math.random() * 8).toFixed(1) + 's';
        r.style.animationDelay = (-Math.random() * 9).toFixed(1) + 's';
        var o = (0.07 + Math.random() * 0.11).toFixed(2);
        r.style.setProperty('--o', o);
        r.style.opacity = o;
        fog.appendChild(r);
      }
    });
  })();

  /* ---------- Счётчики свитка цифр ---------- */
  (function counters() {
    var els = qsa('[data-count]');
    if (!els.length) return;
    function fmtCount(v) { return String(v).replace(/\B(?=(\d{3})+(?!\d))/g, ' '); }
    function run(el) {
      if (el._done) return;
      el._done = true;
      var target = parseFloat(el.getAttribute('data-count')) || 0;
      if (reduceMotion) { el.textContent = fmtCount(target); return; }
      var dur = 1500, t0 = performance.now();
      (function tick(now) {
        var k = Math.min((now - t0) / dur, 1);
        var v = target * (1 - Math.pow(1 - k, 3));
        el.textContent = fmtCount(Math.round(v));
        if (k < 1) requestAnimationFrame(tick);
      })(t0);
    }
    if (!('IntersectionObserver' in window)) { els.forEach(run); return; }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { run(e.target); io.unobserve(e.target); }
      });
    }, { threshold: 0.4 });
    els.forEach(function (el) { io.observe(el); });
    setTimeout(function () { els.forEach(run); }, 3000);
  })();

  /* ---------- Лунный оракул (реальная астрономия) ---------- */
  (function moon() {
    var titleEl = qs('#moon-title');
    var textEl = qs('#moon-text');
    var shadow = qs('#moon-shadow');
    if (!titleEl) return;
    var SYN = 29.530588853;
    var epoch = Date.UTC(2000, 0, 6, 18, 14, 0);
    var days = (Date.now() - epoch) / 86400000;
    var phase = ((days / SYN) % 1 + 1) % 1;
    var illum = (1 - Math.cos(2 * Math.PI * phase)) / 2;
    var data = [
      ['Новолуние', 'Начало синодического месяца'],
      ['Растущий серп', 'Освещённость прибывает'],
      ['Первая четверть', 'Половина лунного цикла'],
      ['Растущая луна', 'Освещённость растёт'],
      ['Полнолуние', 'Максимум освещённости'],
      ['Убывающая луна', 'Освещённость убывает'],
      ['Последняя четверть', 'Половина цикла пройдена'],
      ['Убывающий серп', 'Цикл близится к завершению']
    ];
    var idx = Math.floor(phase * 8 + 0.5) % 8;
    titleEl.textContent = data[idx][0] + ' · ' + Math.round(illum * 100) + '%';
    textEl.textContent = data[idx][1];
    if (shadow) shadow.style.transform = 'translateX(' + (-illum * 100).toFixed(1) + '%)';
  })();

  /* ---------- Свиток продукта ---------- */
  (function folio() {
    var modal = qs('#folio-modal');
    if (!modal) return;
    var GUIDE_SLUGS = {
      smetazen: 'ks2-ks3-aosr-pto', electrozen: 'elektroshchit-ugo-pue7',
      teplozen: 'teplopoteri-sp50-kollektor', ventzen: 'ventilyaciya-skorost-poteri',
      vodozen: 'vodokanal-balans-sp30-644', pozharzen: 'kategorii-pb-sp12-evakuaciya',
      skladzen: 'adresnyj-sklad-abc-xyz-pogruzka', trudzen: 'ohrana-truda-etn-767n-opr',
      ecozen: 'ekologiya-zhurnal-1028-nvos', metrozen: 'metrologiya-grafik-poverki-arshin',
      rknzen: 'audit-152fz-ispdn-pp1119', kadrzen: 'tabel-t13-grafik-otpuskov-t7',
      zakupzen: 'nmck-44fz-567-audit-tz', doczen: 'schet-qr-gost-56042-upd',
      arhivzen: 'elektronnyj-arhiv-sroki-236', transzen: 'putevye-listy-390-gsm-mintrans',
      sellerzen: 'etiketki-58x40-datamatrix-kiz', ordzen: 'markirovka-reklamy-erid-sbor-3',
      rutubezen: 'paketnaya-konvertaciya-4k-hls', deskzen: 'razbor-rabochego-stola-dublikaty-zip'
    };
    var DL_NAMES = {
      smetazen: 'СметаПТО', electrozen: 'ЭлектроЩит', teplozen: 'ТеплоРасчёт',
      ventzen: 'ВентПроект', vodozen: 'ВодоКанал', pozharzen: 'ПожарПроект',
      skladzen: 'СкладЛогист', trudzen: 'ОхранаТруда', ecozen: 'ЭкологОтчёт',
      metrozen: 'Метролог', rknzen: 'ПерсДанные', kadrzen: 'КадрыТабель',
      zakupzen: 'ГосЗакупки', doczen: 'ДокументБизнес', arhivzen: 'АрхивПоиск',
      transzen: 'АвтоПарк', sellerzen: 'ТоргМаркет', ordzen: 'РекламМаркировка',
      rutubezen: 'МедиаСтудия', deskzen: 'ПорядокПК'
    };

    function open(card, id, page) {
      var g = function (sel) { var el = qs(sel, card); return el ? el.textContent.trim() : '—'; };
      qs('#folio-no', modal).textContent = g('.artifact__no');
      qs('#folio-cat', modal).textContent = g('.artifact__cat');
      qs('#folio-name', modal).textContent = g('.artifact__name');
      qs('#folio-norms', modal).textContent = g('.artifact__norms');
      qs('#folio-desc', modal).textContent = g('.artifact__desc');

      var base = DL_NAMES[id] || 'Программа';
      qs('#folio-dl', modal).href = 'https://alchimonstore.ru/downloads/' +
        encodeURIComponent(base + '_Установка_5.1.0.exe');
      var slug = GUIDE_SLUGS[id];
      var guideLink = qs('#folio-guide', modal);
      if (slug) {
        guideLink.href = 'https://alchimonstore.ru/guides/' + slug;
        guideLink.style.display = '';
      } else {
        guideLink.style.display = 'none';
      }
      qs('#folio-page', modal).href = page || 'https://alchimonstore.ru/';

      var buy = qs('[data-order="' + id + '"]', card);
      if (buy) {
        qs('#folio-prices', modal).textContent =
          '30 дней ' + fmtMoney(+buy.getAttribute('data-p30') || 0) +
          ' · 1 год ' + fmtMoney(+buy.getAttribute('data-pyear') || 0) +
          ' · бессрочно ' + fmtMoney(+buy.getAttribute('data-perp') || 0);
        qs('#folio-buy', modal).onclick = function () {
          close();
          buy.click();
        };
      }
      modal.classList.add('is-open');
      document.body.style.overflow = 'hidden';
    }
    function close() {
      modal.classList.remove('is-open');
      document.body.style.overflow = '';
    }

    qsa('[data-folio]').forEach(function (btn) {
      on(btn, 'click', function () {
        var card = btn.closest('.artifact');
        if (card) open(card, btn.getAttribute('data-folio'), btn.getAttribute('data-page'));
      });
    });
    qsa('[data-modal-close]', modal).forEach(function (el) { on(el, 'click', close); });
    on(modal, 'click', function (e) { if (e.target === modal) close(); });
    on(document, 'keydown', function (e) {
      if (e.key === 'Escape' && modal.classList.contains('is-open')) close();
    });
  })();

  /* ---------- Три оракула: вкладки, тепло, воздух ---------- */
  (function oracles() {
    var tabs = qsa('.oracle-tab');
    if (tabs.length) {
      tabs.forEach(function (tab) {
        on(tab, 'click', function () {
          tabs.forEach(function (t) { t.classList.remove('is-active'); });
          tab.classList.add('is-active');
          var key = tab.getAttribute('data-otab');
          qsa('[data-opanel]').forEach(function (panel) {
            panel.classList.toggle('is-active', panel.getAttribute('data-opanel') === key);
          });
        });
      });
    }

    function fillRange(el) {
      if (!el) return;
      var min = +el.min || 0, max = +el.max || 100;
      el.style.setProperty('--fill', (((+el.value - min) / (max - min)) * 100) + '%');
    }
    function num(v, d) { return v.toFixed(d === undefined ? 1 : d).replace('.', ','); }

    /* Тепло */
    var hArea = qs('#h-area'), hHeight = qs('#h-height'), hTout = qs('#h-tout'), hInsul = qs('#h-insul');
    if (hArea) {
      function calcHeat() {
        var V = +hArea.value * +hHeight.value;
        var dT = 21 - (+hTout.value);
        var Q = V * dT * (+hInsul.value);
        qs('#h-area-out').textContent = hArea.value + ' м²';
        qs('#h-height-out').textContent = num(+hHeight.value) + ' м';
        qs('#h-tout-out').textContent = '−' + Math.abs(+hTout.value) + ' °C';
        qs('#h-power').textContent = num(Q / 1000);
        qs('#h-loss').textContent = Math.round(Q).toLocaleString('ru-RU') + ' Вт';
        qs('#h-rads').textContent = Math.ceil(Q / 180) + ' × 180 Вт';
        qs('#h-flow').textContent = Math.round(Q * 0.043) + ' кг/ч';
        qs('#h-verdict').textContent = Q / 1000 < 25
          ? 'Оракул вещает: тепло найдёт каждый угол.'
          : 'Оракул вещает: разделите систему на контуры.';
        [hArea, hHeight, hTout].forEach(fillRange);
      }
      [hArea, hHeight, hTout, hInsul].forEach(function (el) {
        on(el, 'input', calcHeat);
        on(el, 'change', calcHeat);
      });
      calcHeat();
    }

    /* Воздух */
    var aArea = qs('#a-area'), aHeight = qs('#a-height'), aType = qs('#a-type'), aVel = qs('#a-vel');
    if (aArea) {
      function calcAir() {
        var V = +aArea.value * +aHeight.value;
        var L = (+aType.value) * V;
        var sec = L / (3600 * (+aVel.value));
        var dia = Math.sqrt(4 * sec / Math.PI) * 1000;
        var std = [100, 125, 160, 200, 250, 315, 400, 500, 630];
        var pick = std.find(function (d) { return d >= dia; }) || 630;
        qs('#a-area-out').textContent = aArea.value + ' м²';
        qs('#a-height-out').textContent = num(+aHeight.value) + ' м';
        qs('#a-vel-out').textContent = aVel.value + ' м/с';
        qs('#a-flow').textContent = Math.round(L).toLocaleString('ru-RU');
        qs('#a-bal').textContent = Math.round(L / 2) + ' · ' + Math.round(L / 2) + ' м³/ч';
        qs('#a-sec').textContent = Math.round(sec * 10000) + ' см²';
        qs('#a-dia').textContent = 'Ø ' + pick + ' мм';
        qs('#a-verdict').textContent = L < 3000
          ? 'Оракул вещает: воздух движется верно.'
          : 'Оракул вещает: разделите приток на несколько ветвей.';
        [aArea, aHeight, aVel].forEach(fillRange);
      }
      [aArea, aHeight, aType, aVel].forEach(function (el) {
        on(el, 'input', calcAir);
        on(el, 'change', calcAir);
      });
      calcAir();
    }
  })();

  /* ---------- Искры курсора ---------- */
  (function sparks() {
    if (reduceMotion || !window.matchMedia('(pointer: fine)').matches) return;
    var canvas = document.createElement('canvas');
    canvas.className = 'spark-layer';
    canvas.setAttribute('aria-hidden', 'true');
    document.body.appendChild(canvas);
    var ctx = canvas.getContext('2d');
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var W = 0, H = 0, parts = [], lastEmit = 0;
    function resize() {
      W = window.innerWidth; H = window.innerHeight;
      canvas.width = W * dpr; canvas.height = H * dpr;
      canvas.style.width = W + 'px'; canvas.style.height = H + 'px';
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    resize();
    on(window, 'resize', resize, { passive: true });
    on(window, 'mousemove', function (e) {
      var now = performance.now();
      if (now - lastEmit < 55) return;
      lastEmit = now;
      parts.push({
        x: e.clientX + (Math.random() - 0.5) * 14,
        y: e.clientY + (Math.random() - 0.5) * 14,
        vx: (Math.random() - 0.5) * 0.7,
        vy: -0.35 - Math.random() * 0.85,
        life: 1,
        decay: 0.012 + Math.random() * 0.02,
        r: 1 + Math.random() * 2.2
      });
      if (parts.length > 200) parts.splice(0, parts.length - 200);
    }, { passive: true });
    (function loop() {
      ctx.clearRect(0, 0, W, H);
      for (var i = parts.length - 1; i >= 0; i--) {
        var p = parts[i];
        p.x += p.vx; p.y += p.vy; p.vy += 0.005;
        p.life -= p.decay;
        if (p.life <= 0) { parts.splice(i, 1); continue; }
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r * p.life, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(242, 214, 138,' + (p.life * 0.85).toFixed(3) + ')';
        ctx.shadowBlur = 8;
        ctx.shadowColor = 'rgba(255, 170, 90, 0.75)';
        ctx.fill();
        ctx.shadowBlur = 0;
      }
      requestAnimationFrame(loop);
    })();
  })();

  /* ---------- Парение карточек ---------- */
  /* Плавный взлёт, покачивание, 3D-наклон и мягкая посадка.
     Ключевое правило: CSS НЕ должен иметь transition/transform на этих
     карточках — иначе пошаговый JS-трансформ «смазывается» и дёргается. */
  (function levitate() {
    var cards = qsa('.artifact');

    /* touch-экраны: импульс левитации по касанию */
    if (!window.matchMedia('(pointer: fine)').matches) {
      cards.forEach(function (card) {
        on(card, 'touchstart', function () {
          card.classList.remove('levitate-pulse');
          void card.offsetWidth;
          card.classList.add('levitate-pulse');
          setTimeout(function () { card.classList.remove('levitate-pulse'); }, 780);
        }, { passive: true });
      });
      return;
    }
    if (reduceMotion) return;

    var LIFT = -16;   // высота зависания
    var TILT = 7.5;   // наклон от края карточки
    var BOB = 3.2;    // амплитуда покачивания
    var DIP = -3.2;   // приседание при посадке

    cards.forEach(function (card) {
      var t = { rx: 0, ry: 0, lift: 0 };   // цели
      var c = { rx: 0, ry: 0, lift: 0 };   // текущие значения (лерп)
      var hover = false, bobT = Math.random() * 6.28, raf = 0;

      function frame() {
        bobT += 0.029;                     // покачивание ~2.2 с на цикл
        var k = hover ? 0.15 : 0.11;
        c.rx += (t.rx - c.rx) * k;
        c.ry += (t.ry - c.ry) * k;
        c.lift += (t.lift - c.lift) * k;
        var bob = hover ? Math.sin(bobT) * BOB : 0;
        var y = c.lift + bob;
        if (!hover && Math.abs(c.rx) + Math.abs(c.ry) + Math.abs(y) < 0.08) {
          card.style.transform = '';       // чистый сброс после посадки
          card.style.willChange = 'auto';
          raf = 0;
          return;
        }
        card.style.transform =
          'perspective(950px) rotateX(' + c.rx.toFixed(2) + 'deg) rotateY(' + c.ry.toFixed(2) +
          'deg) translateY(' + y.toFixed(2) + 'px)';
        raf = requestAnimationFrame(frame);
      }

      function begin() {
        if (!raf) raf = requestAnimationFrame(frame);
        card.style.willChange = 'transform';
      }

      on(card, 'mouseenter', function () {
        hover = true;
        t.lift = LIFT;
        begin();
      });
      on(card, 'mousemove', function (e) {
        var r = card.getBoundingClientRect();  // свежий rect — не «липнет» после скролла
        var nx = Math.max(-0.55, Math.min(0.55, (e.clientX - r.left) / r.width - 0.5));
        var ny = Math.max(-0.55, Math.min(0.55, (e.clientY - r.top) / r.height - 0.5));
        t.ry = nx * TILT * 2;
        t.rx = -ny * TILT * 2;
      });
      on(card, 'mouseleave', function () {
        hover = false;
        t.rx = 0; t.ry = 0;
        t.lift = DIP;                        // присесть...
        setTimeout(function () { if (!hover) t.lift = 0; }, 150);  // ...и всплыть к покою
        begin();
      });
    });
  })();

  /* ---------- Шёпот мастерской (эмбиент) ---------- */
  (function whisper() {
    var btn = document.createElement('button');
    btn.className = 'whisper-btn';
    btn.type = 'button';
    btn.setAttribute('aria-label', 'Шёпот мастерской — атмосферный звук');
    btn.innerHTML = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M12 3.5c1.1 1.5 1.8 2.4 1.8 3.4a1.8 1.8 0 1 1-3.6 0c0-1 .7-1.9 1.8-3.4z"/><rect x="8.5" y="10.5" width="7" height="10" rx="1.2"/><path d="M12 10.5V9"/></svg><span class="whisper-btn__label">шёпот мастерской</span>';
    document.body.appendChild(btn);

    var actx = null, master = null, isOn = false;

    function build() {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) throw new Error('no audio');
      actx = new AC();
      master = actx.createGain();
      master.gain.value = 0;
      master.connect(actx.destination);

      /* ветер: красноватый шум через дышащий фильтр */
      var len = actx.sampleRate * 2;
      var buf = actx.createBuffer(1, len, actx.sampleRate);
      var d = buf.getChannelData(0);
      var last = 0;
      for (var i = 0; i < len; i++) {
        var w = Math.random() * 2 - 1;
        last = (last + 0.02 * w) / 1.02;
        d[i] = last * 3.2;
      }
      var noise = actx.createBufferSource();
      noise.buffer = buf;
      noise.loop = true;
      var lp = actx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 380;
      lp.Q.value = 0.7;
      var ng = actx.createGain();
      ng.gain.value = 0.5;
      noise.connect(lp);
      lp.connect(ng);
      ng.connect(master);
      noise.start();

      var lfo = actx.createOscillator();
      lfo.frequency.value = 0.07;
      var lg = actx.createGain();
      lg.gain.value = 150;
      lfo.connect(lg);
      lg.connect(lp.frequency);
      lfo.start();

      /* дрон: расстроенные волны с трепетом */
      [[55, 'triangle', 0.05, 0.02, 0.05], [82.41, 'triangle', 0.035, 0.015, 0.08], [110, 'sine', 0.02, 0.01, 0.11]]
        .forEach(function (cfg) {
          var o = actx.createOscillator();
          o.type = cfg[1];
          o.frequency.value = cfg[0];
          var g = actx.createGain();
          g.gain.value = cfg[2];
          var trem = actx.createOscillator();
          trem.frequency.value = cfg[4];
          var tg = actx.createGain();
          tg.gain.value = cfg[3];
          trem.connect(tg);
          tg.connect(g.gain);
          trem.start();
          o.connect(g);
          g.connect(master);
          o.start();
        });
    }

    on(btn, 'click', function () {
      try {
        if (!actx) build();
        if (actx.state === 'suspended') actx.resume();
        isOn = !isOn;
        btn.classList.toggle('is-on', isOn);
        var now = actx.currentTime;
        master.gain.cancelScheduledValues(now);
        master.gain.setValueAtTime(master.gain.value, now);
        master.gain.linearRampToValueAtTime(isOn ? 0.55 : 0, now + 1.4);
        toast(isOn ? 'Шёпот включён' : 'Шёпот затих',
          isOn ? 'Мастерская дышит. Громкость — системным регулятором.' : 'Тишина вернулась.');
      } catch (e) {
        toast('Звук недоступен', 'Браузер не дал звука — молчим достойно.', 'error');
      }
    });
  })();

  /* ---------- Печать-загрузчик ---------- */
  (function ritualLoader() {
    if (reduceMotion || sessionStorage.getItem('alchimon-loaded')) return;
    try { sessionStorage.setItem('alchimon-loaded', '1'); } catch (e) { /* приватный режим */ }
    var el = document.createElement('div');
    el.className = 'ritual-loader';
    el.setAttribute('aria-hidden', 'true');
    el.innerHTML =
      '<svg viewBox="0 0 130 130" fill="none">' +
      '<circle class="draw" cx="65" cy="65" r="58" stroke="#c9a227" stroke-width="1.6"/>' +
      '<circle class="draw-slow" cx="65" cy="65" r="42" stroke="rgba(201,162,39,0.6)" stroke-width="1" stroke-dasharray="6 9"/>' +
      '<path class="draw" d="M65 22 L102 92 H28 Z" stroke="#f2d98a" stroke-width="1.8" stroke-linejoin="round"/>' +
      '<circle cx="65" cy="65" r="4" fill="#f2d98a"/></svg>';
    document.body.appendChild(el);
    function done() {
      el.classList.add('is-done');
      setTimeout(function () { el.remove(); }, 800);
    }
    setTimeout(done, 1500);
  })();

  /* ---------- Оракул 404 ---------- */
  (function nfOracle() {
    var el = qs('#nf-artifact');
    if (!el) return;
    var picks = [
      'артефакт № 02 — «ЭлектроЩит: Схемы ПУЭ»',
      'артефакт № 07 — «СкладЛогист»',
      'артефакт № 12 — «КадрыТабель»',
      'артефакт № 17 — «ТоргМаркет»',
      'артефакт № 20 — «ПорядокПК»'
    ];
    el.textContent = picks[Math.floor(Math.random() * picks.length)];
  })();

  /* ---------- Скрэмбл рун в главах ---------- */
  (function scramble() {
    if (reduceMotion) return;
    var glyphs = '✦◆❖✧✵☾⚗◇※§';
    var targets = qsa('.section__label');
    if (!targets.length || !('IntersectionObserver' in window)) return;
    function run(el) {
      if (el._scr) return;
      el._scr = true;
      var finalText = el.textContent;
      var chars = finalText.split('');
      var start = performance.now();
      var dur = 750;
      (function tick(now) {
        var k = Math.min((now - start) / dur, 1);
        var settled = Math.floor(k * chars.length);
        var out = '';
        for (var i = 0; i < chars.length; i++) {
          if (i < settled || chars[i] === ' ' || chars[i] === '·') {
            out += chars[i];
          } else {
            out += glyphs[Math.floor(Math.random() * glyphs.length)];
          }
        }
        el.textContent = out;
        if (k < 1) requestAnimationFrame(tick);
        else el.textContent = finalText;
      })(start);
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { run(e.target); io.unobserve(e.target); }
      });
    }, { threshold: 0.6 });
    targets.forEach(function (el) { io.observe(el); });
  })();

  /* ---------- Рябь прикосновений ---------- */
  (function ripple() {
    if (reduceMotion) return;
    on(document, 'click', function (e) {
      var t = e.target.closest && e.target.closest('a, button');
      if (!t) return;
      var r = document.createElement('span');
      r.className = 'click-ripple';
      r.setAttribute('aria-hidden', 'true');
      r.style.left = e.clientX + 'px';
      r.style.top = e.clientY + 'px';
      document.body.appendChild(r);
      setTimeout(function () { r.remove(); }, 780);
    }, true);
  })();

})();
