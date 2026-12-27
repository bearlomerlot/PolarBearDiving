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
  '完成水下探索任務清單（拍照／中性浮力／深淵耶穌／泰迪熊）與 PADI 實技測驗提示的 5 語系在地化',
  '強化潛水電腦錶教學顯示與 5 語系更新紀錄視窗同步',
  '雙重偵錯驗證（i18n + QA + TypeScript）與網頁／Android／iOS 同步建置',
];

const changelogByLang = {
  'zh-TW': changelog,
  'zh-CN': [
    '完成水下探索任务清单（拍照／中性浮力／深渊耶稣／泰迪熊）与 PADI 实技测验提示的 5 语系本地化',
    '强化潜水电脑表教学显示与 5 语系更新记录窗口同步',
    '双重调试验证（i18n + QA + TypeScript）与网页／Android／iOS 同步构建',
  ],
  ja: [
    '水中ミッション（撮影・中性浮力・深淵のキリスト・テディベア）とPADIスキルテスト通知を5言語に対応',
    'ダイブコンピュータ表示と5言語対応アップデート履歴を強化',
    '二重デバッグ（i18n + QA + TypeScript）およびWeb・Android・iOS同期ビルド完了',
  ],
  en: [
    'Localized all underwater dive missions (photos, neutral buoyancy, Christ statue, teddy bear) and PADI skill exam toasts across 5 languages',
    'Enhanced Dive Computer telemetry & 5-language release notes',
    'Completed double-debug checks and synced Web, Android APK & iOS Capacitor builds',
  ],
  fr: [
    'Traduction complète des missions sous-marines et notifications d’examen PADI en 5 langues',
    'Amélioration des données de l’ordinateur de plongée et des notes de version multilingues',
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
