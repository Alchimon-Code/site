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
    pageTitle: 'ALCHIMON — магазин программ для инженерных расчётов',
    pageDesc: '20 программ для Windows 10/11: сметы КС-2, электрощиты ПУЭ, отопление, вентиляция, кадры, метрология. Нормы РФ внутри, работа без интернета, ключ сразу после оплаты. Демо бесплатно.',
    bodyClass: 'page-home',
  },
  '404.html': {
    pageTitle: 'Страница не найдена — ALCHIMON',
    pageDesc: 'Эта страница растворилась в тумане. Вернитесь в каталог программ ALCHIMON.',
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

    if (file === '404.html') {
      // A server-side 404 keeps the requested (possibly nested) URL.
      const base = process.env.SITE_BASE_PATH || '/';
      if (!/^\/(?:[A-Za-z0-9._-]+\/)*$/.test(base)) throw new Error('Invalid SITE_BASE_PATH');
      html = html.replace('<head>', '<head>\n<base href="' + base + '">')
        .replace(/href="#([a-z][\w-]*)"/g, 'href="index.html#$1"');
    }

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
