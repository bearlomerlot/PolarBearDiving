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
  'v5.4.0 完整公英制體驗與桌面快捷鍵升級：2D 等深線海圖與即時深度剖面圖同步支援公制／英制（m ↔ ft），並於準備大廳頂部加入單位切換鈕',
  '新增完整水下桌面快捷鍵：M（2D 海圖）、G（即時攝影相簿）、P（第一／第三人稱視角）、U（公英制切換）、H（純淨攝影模式）',
];

const changelogByLang = {
  'zh-TW': changelog,
  'zh-CN': [
    'v5.4.0 完整公英制体验与桌面快捷键升级：2D 等深线海图与实时深度剖面图同步支持公制／英制（m ↔ ft），并于准备大厅顶部加入单位切换钮',
    '新增完整水下桌面快捷键：M（2D 海图）、G（实时摄影相册）、P（第一／第三人称视角）、U（公英制切换）、H（纯净摄影模式）',
  ],
  ja: [
    'v5.4.0 単位完全同期＆PCショートカット強化：2D等深線海図・リアルタイム深度プロフィールもメートル／フィート切替に対応し、準備画面ヘッダーに単位切替ボタンを追加',
    '潜水ショートカット拡充：M（海図）・G（フォトギャラリー）・P（1人称/3人称）・U（単位切替）・H（クリーン撮影）',
  ],
  en: [
    'v5.4.0 Full Metric/Imperial Sync & Desktop Hotkeys: 2D Bathymetry Chart isobaths, scale bar & live depth profile now sync with m/ft units, plus a Pre-Dive Setup header unit toggle',
    'Expanded diving keyboard shortcuts: M (Dive Chart), G (Photo Gallery), P (1st/3rd Person), U (Metric/Imperial), H (Clean-Photo HUD)',
  ],
  fr: [
    'v5.4.0 Synchronisation Unités & Raccourcis Clavier : carte bathymétrique 2D, courbes de niveau et profil de profondeur synchronisés en m/ft + bouton d’unité en page d’accueil',
    'Nouveaux raccourcis clavier : M (Carte), G (Galerie Photo), P (1re/3e personne), U (Métrique/Impérial), H (Mode Photo Épuré)',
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
