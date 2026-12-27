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
  '完成水下攝影挑戰彈窗（PhotoMiniGameModal）5 語系全面翻譯，並去除珊瑚物種「PADI 水中生物觀察家」中文後綴',
  '將水下遭遇海流挑戰與上升速率過快扣分通知納入 5 語系即時翻譯',
  '雙重偵錯驗證與網頁／Android APK／iOS 同步建置',
];

const changelogByLang = {
  'zh-TW': changelog,
  'zh-CN': [
    '完成水下摄影挑战弹窗（PhotoMiniGameModal）5 语系全面翻译，并去除珊瑚物种「PADI 水中生物观察家」中文后缀',
    '将水下遭遇海流挑战与上升速率过快扣分通知纳入 5 语系实时翻译',
    '双重调试验证与网页／Android APK／iOS 同步构建',
  ],
  ja: [
    '水中フォトチャレンジ画面を5言語に完全対応し、サンゴ種の中国語サフィックスを除去',
    '海流チャレンジ通知・浮上速度超過ペナルティ通知を5言語に対応',
    '二重デバッグおよびWeb・Android APK・iOS同期ビルド完了',
  ],
  en: [
    'Fully localized the Underwater Photo Challenge modal across 5 languages and stripped leftover Chinese PADI naturalist suffixes',
    'Localized underwater current surge & fast ascent penalty toast notifications',
    'Completed double-debug checks and synced Web, Android APK & iOS builds',
  ],
  fr: [
    'Traduction complète du Défi Photo Sous-Marine en 5 langues et suppression des suffixes chinois',
    'Traduction des alertes de courant et de vitesse de remontée excessive',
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
