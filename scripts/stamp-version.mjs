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
  'v7.5.0 真實海圖・面鏡除霧排水・全裝備強化・入水與浮力帶動畫大升級：新增 Esri Ocean 等深線＋OpenSeaMap 航標即時互動海圖、Google 地圖網址解析定位與一鍵生成 3D 潛點（5×5 海底等深網格即時塑形）',
  '新增面鏡起霧（blur 凝結）與面鏡進水（動態上升水面）PADI 脫著排水練習、世界潛點代表照片與 2D 海床剖面圖；修復手機截圖白色六邊形粒子、淺水上方地形遮蔽、過高海草遮擋、魚群倒游與浮水問題；56 項商店裝備全數具備真實能力加成',
];

const changelogByLang = {
  'zh-TW': changelog,
  'zh-CN': [
    'v7.5.0 真实海图・面镜除雾排水・全装备强化・入水与浮力带动画大升级：新增 Esri Ocean 等深线＋OpenSeaMap 航标实时互动海图、Google 地图网址解析定位与一键生成 3D 潜点（5×5 海底等深网格实时塑形）',
    '新增面镜起雾（blur 凝结）与面镜进水（动态上升水面）PADI 脱著排水练习、世界潜点代表照片与 2D 海床剖面图；修复手机截图白色六边形粒子、浅水上方地形遮蔽、过高海草遮挡、鱼群倒游与浮水问题；56 项商店装备全数具备真实能力加成',
  ],
  ja: [
    'v7.5.0 リアル海図・マスククリア・全56装備強化・エントリー/DSMB演出刷新：Esri Ocean等深線＋OpenSeaMap航路標識のインタラクティブ海図、GoogleマップURL解析と5×5海底グリッド3D潜点生成を実装',
    'マスク曇り/浸水のPADI手順クリア訓練、世界マップ代表写真＆2D断面プロファイルを追加；気泡/砂煙の六角形破綻、浅水オーバーハング、海草の高さ、魚の逆泳ぎと浮遊を修正',
  ],
  en: [
    'v7.5.0 Live Nautical Chart, Mask Clearing Drills, 56-Item Gear Stats & Entry/DSMB Upgrade: added interactive Esri Ocean Bathymetry + OpenSeaMap seamark map, Google Maps URL parser, and click-to-generate 3D dive sites sculpted by a 5x5 bathymetry grid',
    'Added PADI Mask Fogging & Mask Flooding R&R clearing drills, World Dive Map representative photos + 2D depth cross-section profiler; fixed hexagonal particle blobs, shallow terrain overhangs, tall seagrass, backwards-swimming fish, and floating props',
  ],
  fr: [
    'v7.5.0 Carte Marine Réelle, Vidage de Masque, Bonus des 56 Équipements & Animations Entrée/DSMB : carte bathymétrique Esri Ocean + OpenSeaMap interactive, analyse d’URL Google Maps et génération 3D sur grille 5×5',
    'Ajout des exercices PADI buée/inondation du masque, photos représentatives et profil 2D des fonds ; correction des particules hexagonales, plafonds rocheux, herbiers trop hauts, poissons à l’envers et objets flottants',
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
