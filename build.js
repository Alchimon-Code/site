/**
 * Сборка статики: src/pages/*.html + src/partials → public/*.html.
 * Синтаксис шаблонов: {{> partial }} — вставка partial-а, {{ var }} — переменная.
 */
'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = __dirname;
const PAGES_DIR = path.join(ROOT, 'src', 'pages');
const PARTIALS_DIR = path.join(ROOT, 'src', 'partials');
const OUT_DIR = path.join(ROOT, 'public');

const PAGES = {
  'index.html': {
    pageTitle: 'NEXORA — софт, в котором всё сходится',
    pageDesc: 'Платформа для продуктовых команд: задачи, аналитика и автоматизация в одном контуре. 14 дней бесплатно, без карты. Внедрение за один день.',
    bodyClass: 'page-home',
  },
  'features.html': {
    pageTitle: 'Возможности NEXORA — задачи, аналитика, автоматизация',
    pageDesc: 'Шесть модулей NEXORA: управление задачами, живая аналитика, автоматизация без кода, безопасность, 40+ интеграций и отчётность.',
    bodyClass: 'page-features',
  },
  'pricing.html': {
    pageTitle: 'Тарифы NEXORA — честная цена без звёздочек',
    pageDesc: 'Тарифы Solo, Team и Enterprise. 14 дней бесплатно, оплата в рублях, счёт для юрлиц, возврат 30 дней. Калькулятор экономии.',
    bodyClass: 'page-pricing',
  },
  'about.html': {
    pageTitle: 'О компании NEXORA — мы делаем ПО, которым хочется пользоваться',
    pageDesc: 'Российская продуктовая компания из Волгограда. С 2019 года собираем рабочий контур для продуктовых команд: ценности, история, команда.',
    bodyClass: 'page-about',
  },
  'contact.html': {
    pageTitle: 'Контакты NEXORA — напишите нам',
    pageDesc: 'Продажи, поддержка, партнёрство. Отвечаем в среднем за 7 минут. Волгоград и Москва, +7 (8442) 38-20-19, hello@nexora.ru.',
    bodyClass: 'page-contact',
  },
  '404.html': {
    pageTitle: 'Страница не найдена — NEXORA',
    pageDesc: 'Такой страницы нет. Вернитесь на главную.',
    bodyClass: 'page-404',
  },
};

function renderTemplate(html, vars, depth = 0) {
  if (depth > 5) throw new Error('Слишком глубокая вложенность partial-ов');

  // Вставки partial-ов
  html = html.replace(/\{\{>\s*([\w-]+)\s*\}\}/g, (_, name) => {
    const file = path.join(PARTIALS_DIR, `${name}.html`);
    if (!fs.existsSync(file)) throw new Error(`Partial не найден: ${name}`);
    return renderTemplate(fs.readFileSync(file, 'utf8'), vars, depth + 1);
  });

  // Переменные
  html = html.replace(/\{\{\s*([\w]+)\s*\}\}/g, (match, key) => {
    if (key in vars) return vars[key];
    return match; // неразрешённые переменные оставляем как есть — дальше проверим
  });

  return html;
}

function build() {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const files = fs.readdirSync(PAGES_DIR).filter((f) => f.endsWith('.html'));

  for (const file of files) {
    const vars = PAGES[file];
    if (!vars) throw new Error(`Нет конфига для страницы: ${file}`);
    const src = fs.readFileSync(path.join(PAGES_DIR, file), 'utf8');
    let html = renderTemplate(src, vars);

    // Абсолютные пути → относительные: сайт работает и в подкаталоге
    // (GitHub Pages: https://user.github.io/site/), и в корне сервера.
    html = html.replace(/(href|src|action)="\//g, '$1="');

    const unresolved = html.match(/\{\{[^}]+\}\}/g);
    if (unresolved) {
      throw new Error(`Неразрешённые плейсхолдеры в ${file}: ${unresolved.join(', ')}`);
    }
    fs.writeFileSync(path.join(OUT_DIR, file), html, 'utf8');
    console.log(`✓ ${file} → public/${file} (${(html.length / 1024).toFixed(1)} КБ)`);
  }
  console.log(`Собрано страниц: ${files.length}`);
}

build();
