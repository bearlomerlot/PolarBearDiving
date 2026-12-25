import fs from 'fs';
import path from 'path';

const file = path.join(process.cwd(), 'src', 'i18n', 'translations.ts');
const src = fs.readFileSync(file, 'utf8');
const langs = ['zh-TW', 'zh-CN', 'ja', 'en', 'fr'];
const counts = {};

for (const lang of langs) {
  const re = new RegExp(`['"]?${lang}['"]?:\\s*\\{`);
  if (!re.test(src)) {
    console.error(`[check-i18n] Missing language block: ${lang}`);
    process.exit(1);
  }
  counts[lang] = 'OK';
}

console.log('[check-i18n] Verified all 5 language blocks:', counts);
