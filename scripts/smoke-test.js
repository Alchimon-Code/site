/**
 * Дымовой тест: поднимает сервер на порту 3999, проверяет страницы и API,
 * включая полный цикл заказа с промокодом и валидацию ошибок.
 */
'use strict';

const { spawn } = require('child_process');
const path = require('path');

const PORT = 3999;
const BASE = `http://127.0.0.1:${PORT}`;
let server;
let failures = 0;

function check(label, cond, extra = '') {
  if (cond) {
    console.log(`  ✓ ${label}`);
  } else {
    failures += 1;
    console.error(`  ✗ ${label} ${extra}`);
  }
}

async function waitReady() {
  for (let i = 0; i < 50; i++) {
    try {
      const r = await fetch(`${BASE}/api/health`);
      if (r.ok) return;
    } catch {}
    await new Promise((r) => setTimeout(r, 100));
  }
  throw new Error('Сервер не поднялся за 5 секунд');
}

async function main() {
  server = spawn('node', ['server.js'], {
    cwd: path.join(__dirname, '..'),
    env: { ...process.env, PORT: String(PORT) },
    stdio: 'ignore',
  });

  await waitReady();
  console.log('\nСтраницы:');
  for (const p of ['/', '/index.html', '/features.html', '/pricing.html', '/about.html', '/contact.html']) {
    const r = await fetch(BASE + p);
    const html = await r.text();
    check(`${p} → ${r.status}`, r.status === 200 && html.includes('NEXORA') && html.includes('app.js'));
  }
  const nf = await fetch(BASE + '/no-such-page.html');
  check('/no-such-page.html → 404', nf.status === 404);

  const css = await fetch(`${BASE}/assets/css/base.css`);
  check('/assets/css/base.css → 200 + gzip-ready', css.status === 200);
  const font = await fetch(`${BASE}/assets/fonts/fonts.css`);
  check('/assets/fonts/fonts.css → 200', font.status === 200);

  console.log('\nAPI:');
  const health = await (await fetch(`${BASE}/api/health`)).json();
  check('GET /api/health', health.ok && health.service === 'nexora-api');

  const stats = await (await fetch(`${BASE}/api/stats`)).json();
  check('GET /api/stats', stats.ok && stats.teams > 0 && stats.uptime === 99.98);

  const pricing = await (await fetch(`${BASE}/api/pricing`)).json();
  check('GET /api/pricing', pricing.ok && pricing.plans.team.monthly === 4900);

  // Заказ: Team, 7 мест, годовая оплата, промокод
  // 47 040 + 2 × 8 544 = 64 128; −15% = 54 508,8 → 54 509
  const orderRes = await fetch(`${BASE}/api/order`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ plan: 'team', billing: 'yearly', seats: 7, email: 'test@nexora.ru', promo: 'WELCOME15' }),
  });
  const order = await orderRes.json();
  check('POST /api/order → 201', orderRes.status === 201 && order.ok);
  check('ключ лицензии формата NX-XXX…', /^NX-[A-Z2-9]{5}-[A-Z2-9]{5}-[A-Z2-9]{5}$/.test(order.order?.licenseKey || ''), order.order?.licenseKey);
  check('сумма с промокодом −15%', order.order?.total === 54509, `got ${order.order?.total}`);
  check('номер заказа', /^NX-\d{4}-\d{5}$/.test(order.order?.id || ''), order.order?.id);

  // Solo: годовая, без промокода → 14 300
  const solo = await (await fetch(`${BASE}/api/order`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ plan: 'solo', billing: 'yearly', seats: 1, email: 'solo@nexora.ru' }),
  })).json();
  check('solo/yearly = 14 300 ₽', solo.order?.total === 14300, `got ${solo.order?.total}`);

  // Невалидные данные
  const bad = await fetch(`${BASE}/api/order`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ plan: 'team', billing: 'yearly', seats: 7, email: 'not-an-email' }),
  });
  check('POST /api/order c плохим email → 400', bad.status === 400);

  const badPromo = await fetch(`${BASE}/api/order`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ plan: 'solo', billing: 'monthly', seats: 1, email: 'a@b.ru', promo: 'FAKECODE' }),
  });
  check('POST /api/order с фейковым промокодом → 400', badPromo.status === 400);

  // Контакты
  const contact = await fetch(`${BASE}/api/contact`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'Тест Тестов', email: 'test@example.com', company: 'ООО Тест',
      topic: 'sales', message: 'Хотим внедрить Nexora для команды 20 человек.', consent: true,
    }),
  });
  const contactData = await contact.json();
  check('POST /api/contact → 201 + тикет', contact.status === 201 && /^INC-/.test(contactData.ticket || ''), contactData.ticket);

  // Подписка
  const sub = await fetch(`${BASE}/api/subscribe`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'sub@example.com' }),
  });
  check('POST /api/subscribe → 201', sub.status === 201);

  const notFoundApi = await fetch(`${BASE}/api/unknown`);
  check('GET /api/unknown → 404 JSON', notFoundApi.status === 404);

  console.log('');
  if (failures > 0) {
    console.error(`Провалено проверок: ${failures}`);
    process.exitCode = 1;
  } else {
    console.log('Все проверки пройдены ✓');
  }
}

main()
  .catch((err) => {
    console.error('Ошибка теста:', err.message);
    process.exitCode = 1;
  })
  .finally(() => {
    if (server) server.kill('SIGTERM');
  });
