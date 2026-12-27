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
  'v4.3.0 潛水電腦 HUD 純淨攝影隱藏模式（一鍵或快捷鍵 H 隱藏介面，僅留快門與恢復鈕），打造無遮擋水下廣角攝影取景窗',
  '升級 2D 海底地形海圖：新增 5m 主等深線數值標註、依深度漸層變色的潛水麵包屑軌跡，以及內建 5m 安全停留參考線的即時深度剖面圖',
];

const changelogByLang = {
  'zh-TW': changelog,
  'zh-CN': [
    'v4.3.0 潜水电脑 HUD 纯净摄影隐藏模式（一键或快捷键 H 隐藏界面，仅留快门与恢复钮），打造无遮挡水下广角摄影取景窗',
    '升级 2D 海底地形海图：新增 5m 主等深线数值标注、依深度渐变变色的潜水面包屑轨迹，以及内置 5m 安全停留参考线的实时深度剖面图',
  ],
  ja: [
    'v4.3.0 クリーン撮影モードを追加（ワンタップまたはHキーでHUDを非表示にし、シャッターのみ残す水中広角ファインダー）',
    '2D海底地形チャートを刷新：5m等深線ラベル、深度カラーグラデーション潜水軌跡、5m安全停止ライン付きリアルタイム深度プロフィールを搭載',
  ],
  en: [
    'v4.3.0 Clean-Photo HUD Mode: one-tap (or Key H) uncluttered viewfinder hiding HUD & touch controls while keeping a floating shutter & restore pill',
    'Upgraded Bathymetry Dive Chart: 5m major isobath depth labels, depth-colored 2D dive breadcrumb trail, and live Dive Computer depth-vs-time profile sparkline with 5m safety stop line',
  ],
  fr: [
    'v4.3.0 Mode Photo Épuré : masquage du HUD en un geste (ou touche H) pour un viseur sous-marin dégagé avec déclencheur flottant',
    'Carte bathymétrique améliorée : courbes de niveau 5m étiquetées, trace colorée par profondeur et profil de profondeur en direct avec ligne de palier 5m',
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
