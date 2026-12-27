import fs from 'fs';
import path from 'path';

const now = new Date();
const pad = (n) => String(n).padStart(2, '0');
const buildId = `${now.getFullYear()}.${pad(now.getMonth() + 1)}.${pad(now.getDate())}.${pad(now.getHours())}${pad(now.getMinutes())}`;

const root = process.cwd();
const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
const appVersion = pkg.version || '2.1.0';

fs.writeFileSync(
  path.join(root, 'src', 'version.ts'),
  `// Auto-updated by scripts/stamp-version.mjs on every build\nexport const APP_VERSION = '${appVersion}';\nexport const APP_BUILD_ID = '${buildId}';\n`,
  'utf8'
);

const changelog = [
  'v5.1.0 潛水電腦公制／英制即時切換（m / °C / bar ↔ ft / °F / psi）：一鍵切換深度、殘壓、水溫與上升速率單位並自動記憶偏好',
  '全面支援 5 語系切換提示，滿足台灣、日本與歐美潛水員習慣',
];

const changelogByLang = {
  'zh-TW': changelog,
  'zh-CN': [
    'v5.1.0 潜水电脑公制／英制实时切换（m / °C / bar ↔ ft / °F / psi）：一键切换深度、残压、水温与上升速率单位并自动记忆偏好',
    '全面支持 5 语系切换提示，满足亚洲与欧美潜水员习惯',
  ],
  ja: [
    'v5.1.0 ダイブコンピュータ単位切替（m / °C / bar ↔ ft / °F / psi）：水深・残圧・水温・浮上速度をワンタップで切替＆設定自動保存',
    '全5言語での切替通知に対応',
  ],
  en: [
    'v5.1.0 Dive Computer Metric / Imperial Unit Toggle (m / °C / bar ↔ ft / °F / psi): one-tap conversion for depth, tank pressure, water temperature, and ascent rate with persistent preference',
    'Complete 5-language notifications for international divers',
  ],
  fr: [
    'v5.1.0 Sélecteur d’Unités Métrique / Impérial (m / °C / bar ↔ ft / °F / psi) : conversion instantanée de la profondeur, pression, température et vitesse de remontée avec sauvegarde',
    'Notifications traduites dans les 5 langues',
  ],
};

const publicDir = path.join(root, 'public');
fs.mkdirSync(publicDir, { recursive: true });
fs.writeFileSync(
  path.join(publicDir, 'version.json'),
  JSON.stringify(
    {
      version: appVersion,
      buildId,
      updatedAt: now.toISOString(),
      webUrl: 'https://bearlomerlot.github.io/PolarBearDiving/',
      apkUrl: `https://github.com/bearlomerlot/PolarBearDiving/releases/download/v${appVersion}/PolarBearDiving.apk`,
      changelog,
      changelogByLang,
    },
    null,
    2
  ),
  'utf8'
);

console.log('[stamp-version] Stamped buildId:', buildId);

// Also bust Service Worker cache version on every build so browsers never load stale index.html -> missing hashed chunk
const swPath = path.join(publicDir, 'sw.js');
if (fs.existsSync(swPath)) {
  let swSrc = fs.readFileSync(swPath, 'utf8');
  swSrc = swSrc.replace(
    /const CACHE_NAME = '[^']+';/,
    `const CACHE_NAME = 'polarbeardiving-runtime-${buildId}';`
  );
  fs.writeFileSync(swPath, swSrc, 'utf8');
  console.log('[stamp-version] Updated sw.js CACHE_NAME to', `polarbeardiving-runtime-${buildId}`);
}
