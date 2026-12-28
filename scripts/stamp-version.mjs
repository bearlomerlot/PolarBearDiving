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
  'v5.7.0 水中百科圖片全面校對與響應式升級：新增 12 組專類物種攝影（鯊魚、鯨豚、小丑魚、獅子魚、海葵、章魚、海草巨藻、硨磲貝、海星海膽、海參、寶螺法螺、管蟲）解決照片錯配並改為全寬 16:9 適應螢幕比例',
  '水下裝備商店產品圖上線：為 4 款鏡頭與 6 大裝備分類（電腦錶、蛙鞋、防寒衣、照明、安全導航、調節器）補齊高質感 AI 與 3D 棚拍產品縮圖',
];

const changelogByLang = {
  'zh-TW': changelog,
  'zh-CN': [
    'v5.7.0 水下百科图片全面校对与响应式升级：新增 12 组专类物种摄影（鲨鱼、鲸豚、小丑鱼、狮子鱼、海葵、章鱼、海草巨藻、砗磲贝、海星海胆、海参、宝螺法螺、管虫）解决照片错配并改为全宽 16:9 适应屏幕比例',
    '水下装备商店产品图上线：为 4 款镜头与 6 大装备分类补齐高质感 AI 与 3D 棚拍产品缩图',
  ],
  ja: [
    'v5.7.0 海洋百科事典の写真総点検＆画面最適化：サメ・クマノミ・ミノカサゴ・イソギンチャク・タコ・シャコガイ・ヒトデ・ウニ・ナマコ・タカラガイ・イバラカンザシ等12種の新規写真を追加し16:9レスポンシブ表示へ刷新',
    'ショップ器材写真を追加：全4種のレンズと6大器材カテゴリにAI＆3Dスタジオ製品写真を搭載',
  ],
  en: [
    'v5.7.0 Encyclopedia Photo Audit & Responsive Framing: added 12 dedicated species photo archetypes (sharks, whales, clownfish, lionfish, anemones, octopus, kelp, giant clams, starfish/urchins, sea cucumbers, cowries, tube worms) with accurate taxonomy mapping and 16:9 responsive detail banners',
    'Gear & Lens Shop Product Photos: added high-res AI & 3D studio product thumbnails for all 4 camera lenses and all 6 gear categories',
  ],
  fr: [
    'v5.7.0 Audit photos de l’Encyclopédie & cadrage 16:9 : 12 nouvelles catégories photo vérifiées (requins, poissons-clowns, rascasses, anémones, poulpes, bénitiers, étoiles de mer/oursins, holothuries, porcelaines, vers spirographes) et bannière adaptative',
    'Boutique avec photos produits : vignettes studio IA & 3D pour les 4 objectifs et les 6 catégories d’équipement',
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
