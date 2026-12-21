/**
 * Скачивает веб-шрифты с Google Fonts и сохраняет их локально,
 * чтобы сайт работал без внешних CDN. Пишет public/assets/fonts/fonts.css
 * с @font-face правилами и локальными путями.
 */
'use strict';

const fs = require('fs');
const path = require('path');
const https = require('https');

const OUT_DIR = path.join(__dirname, '..', 'public', 'assets', 'fonts');
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36';

const FAMILIES = [
  { css: 'Cormorant+Garamond:ital,wght@0,300..700;1,300..700', slug: 'cormorant' },
  { css: 'Golos+Text:wght@400..900', slug: 'golos' },
  { css: 'JetBrains+Mono:wght@400;500', slug: 'jetbrains-mono' },
];

function get(url, headers = {}) {
  return new Promise((resolve, reject) => {
    https
      .get(url, { headers: { 'User-Agent': UA, ...headers } }, (res) => {
        if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
          res.resume();
          return resolve(get(res.headers.location, headers));
        }
        if (res.statusCode !== 200) {
          res.resume();
          return reject(new Error(`HTTP ${res.statusCode} for ${url}`));
        }
        const chunks = [];
        res.on('data', (c) => chunks.push(c));
        res.on('end', () => resolve(Buffer.concat(chunks)));
      })
      .on('error', reject);
  });
}

async function main() {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  let cssOut = '/* Локальные шрифты (сгенерировано scripts/fetch-fonts.js) */\n';
  const byUrl = new Map(); // fileUrl -> имя локального файла

  for (const family of FAMILIES) {
    const url = `https://fonts.googleapis.com/css2?family=${family.css}&display=swap`;
    const css = (await get(url)).toString('utf8');

    // Разбираем пары «комментарий-подмножества + @font-face блок»
    const re = /\/\*\s*([a-z-]+)\s*\*\/\s*@font-face\s*\{([^}]+)\}/g;
    let idx = 0;
    let m;
    while ((m = re.exec(css)) !== null) {
      const subset = m[1];
      const block = '@font-face {' + m[2] + '}';
      const urlMatch = block.match(/url\((https:[^)]+)\)\s*format\('woff2'\)/);
      if (!urlMatch) continue;
      const fileUrl = urlMatch[1];
      // Нас интересуют только кириллица и латиница (со всеми расширениями)
      if (!/^(latin|cyrillic)/.test(subset)) continue;

      let fileName = byUrl.get(fileUrl);
      if (!fileName) {
        fileName = `${family.slug}-${subset}-${idx}.woff2`;
        const buf = await get(fileUrl);
        fs.writeFileSync(path.join(OUT_DIR, fileName), buf);
        byUrl.set(fileUrl, fileName);
      }
      idx++;
      cssOut += block.replace(fileUrl, `./${fileName}`) + '\n';
    }
    console.log(`✓ ${family.slug}: обработано ${idx} начертаний/подмножеств`);
  }

  fs.writeFileSync(path.join(OUT_DIR, 'fonts.css'), cssOut, 'utf8');
  console.log('✓ fonts.css записан');
}

main().catch((err) => {
  console.error('Ошибка загрузки шрифтов:', err.message);
  process.exit(1);
});
