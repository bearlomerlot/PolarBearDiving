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
  '修復 BWRAF 五步驟檢查完成後 +30 起手獎勵被覆蓋歸零的 Bug，並移除 PhotoMiniGameModal 圖片 alt 屬性殘留中文',
  '安全停留完成摘要新增「✈️ PADI 禁飛時間 (No-Fly 12h/18h)」顯示與水面休息／餘氮時間 5 語系翻譯',
  '雙重偵錯驗證與 Web／Android APK／iOS 同步打包',
];

const changelogByLang = {
  'zh-TW': changelog,
  'zh-CN': [
    '修复 BWRAF 五步骤检查完成后 +30 起手奖励被覆盖归零的 Bug，并移除 PhotoMiniGameModal 图片 alt 属性残留中文',
    '安全停留完成摘要新增「✈️ PADI 禁飞时间 (No-Fly 12h/18h)」显示与水面休息／余氮时间 5 语系翻译',
    '双重调试验证与 Web／Android APK／iOS 同步打包',
  ],
  ja: [
    'BWRAF 完了時の +30 ボーナスが0に上書きされる不具合を修正し、フォトモーダル alt 属性の中国語残存を解消',
    '安全停止サマリーに「✈️ PADI 飛行機搭乗禁止時間 (12h/18h)」と水面休息・残留窒素の5言語対応を追加',
    '二重デバッグおよびWeb・Android APK・iOS同期ビルド完了',
  ],
  en: [
    'Fixed BWRAF +30 starting score bonus being overwritten to 0 on dive entry, and localized PhotoMiniGameModal img alt text',
    'Added PADI No-Fly Time (12h / 18h) and 5-language Surface Interval / Residual Nitrogen readouts to Safety Stop summary',
    'Completed double-debug checks and synced Web, Android APK & iOS builds',
  ],
  fr: [
    'Correction du bonus de départ BWRAF (+30 pts) écrasé à 0 et traduction de l’attribut alt de PhotoMiniGameModal',
    'Ajout du délai avant vol PADI (No-Fly 12h/18h) et traduction complète du résumé d’azote résiduel',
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
