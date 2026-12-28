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
  'v9.5.0 真實海圖＆世界各國獨立潛點自由點選修復（2小時循環第1輪）：修正點選台灣等國家後無法個別切換潛點的重大問題！所有潛點卡片現支援點擊即時定位海圖與 2D 等深剖面圖，並新增「📍 海圖定位」與「🤿 選擇此潛點」（優先對應精選 3D 場景，或依真實經緯度與深度生成）',
  '海圖上同步顯示所屬國家各個編號潛點圓標（支援直接點擊切換），並率先為台灣（5 潛點）、日本（6 潛點）與亞太前 10 國共 51 個知名潛點填入精確真實經緯度與地形類型',
];

const changelogByLang = {
  'zh-TW': changelog,
  'zh-CN': [
    'v9.5.0 真实海图＆世界各国独立潜点自由点选修复（2小时循环第1轮）：修正点选台湾等国家后无法个别切换潜点的重大问题！所有潜点卡片现支持点击即时定位海图与 2D 等深剖面图，并新增“📍 海图定位”与“🤿 选择此潜点”（优先对应精选 3D 场景，或依真实经纬度与深度生成）',
    '海图上同步显示所属国家各个编号潜点圆标（支持直接点击切换），并率先为台湾（5 潜点）、日本（6 潜点）与亚太前 10 国共 51 个知名潜点填入精确真实经纬度与地形类型',
  ],
  ja: [
    'v9.5.0 リアル海図＆各国個別スポット選択の修正（2時間改善 第1回）：台湾など国選択後に個別スポットを選べない不具合を修正。カード押下で海図移動＆2D断面更新、「海図で表示」「この潜点を選ぶ」ボタンを追加',
    '海図上に番号付き個別潜点マーカーを表示し、台湾5潜点・日本6潜点を含むアジア太平洋10ヶ国・51スポットの実測座標と地形を登録',
  ],
  en: [
    'v9.5.0 Live Nautical Chart & Individual Sub-Site Selection Fix (2h Loop Round 1): fixed the bug preventing users from choosing individual dive sites under Taiwan and other countries. Every site card now pans/zooms the real nautical chart, updates the 2D bathymetry profiler, and provides Locate & Dive Here buttons',
    'Added numbered clickable sub-site markers on the live chart and populated exact real-world coordinates and topography for 51 Asia-Pacific sites across 10 countries (including all 5 Taiwan and 6 Japan sites)',
  ],
  fr: [
    'v9.5.0 Correction de sélection des sites par pays sur la carte marine (Ronde 1/4) : chaque carte de site permet désormais de centrer la carte réelle, mettre à jour le profil bathymétrique 2D et lancer la plongée (scène 3D dédiée ou générée)',
    'Ajout des marqueurs numérotés cliquables sur la carte et des coordonnées réelles de 51 sites d’Asie-Pacifique sur 10 pays (dont les 5 sites de Taïwan et 6 du Japon)',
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
