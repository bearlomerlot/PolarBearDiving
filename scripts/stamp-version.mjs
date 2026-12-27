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
  '統一全系統海洋生物顯示名稱（formatSpeciesDisplayName），徹底去除日／英／法語系下首頁簡報、發現通知與圖鑑中的中文前綴與標籤',
  '為水推（DPV）控制列加上半透明膠囊底框，與下方蛙踢／自由踢切換列視覺對齊統一',
  '完成雙重偵錯驗證與 Web／Android APK／iOS 同步打包',
];

const changelogByLang = {
  'zh-TW': changelog,
  'zh-CN': [
    '统一全系统海洋生物显示名称（formatSpeciesDisplayName），彻底去除日／英／法语系下首页简报、发现通知与图鉴中的中文前缀与标签',
    '为水推（DPV）控制列加上半透明胶囊底框，与下方蛙踢／自由踢切换列视觉对齐统一',
    '完成双重调试验证与 Web／Android APK／iOS 同步打包',
  ],
  ja: [
    '海洋生物名の多言語表示（formatSpeciesDisplayName）を統一し、日・英・仏での中国語表記混在を解消',
    'DPV（水中スクーター）コントロールバーに半透明カプセル背景を追加しUIを統一',
    '二重デバッグおよびWeb・Android APK・iOS同期ビルドを完了',
  ],
  en: [
    'Unified species display names (formatSpeciesDisplayName) to remove leftover Chinese prefixes in JA/EN/FR briefings, spotted toasts & logbook',
    'Added translucent pill container styling to the DPV scooter control bar to match the kick-style bar',
    'Completed double-debug checks and synced Web, Android APK & iOS Capacitor builds',
  ],
  fr: [
    'Unification des noms d’espèces (formatSpeciesDisplayName) supprimant les préfixes chinois en JA/EN/FR',
    'Ajout d’un conteneur pilule translucide pour la barre de contrôle du scooter sous-marin (DPV)',
    'Double vérification i18n/QA et builds Web, Android APK et iOS synchronisés',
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
