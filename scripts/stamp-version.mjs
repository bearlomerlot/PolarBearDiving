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
  'v6.1.0 擬真男女潛水員進化 Round 4（無階梯自然髮際線＆內嵌 PBR 織紋材質）：以參數化極座標圓環重寫自然弧形髮際線（完全消除階梯邊緣），內嵌 128px 菱格氯丁橡膠防寒衣布紋與水下濕髮絲紋理至 GLB 材質',
  '金屬器材細節再升級：全平滑拋光鍍鉻一級頭、二級頭右側金屬萬向軟管轉接頭、背部防寒衣拉鍊細節，並持續精進男女體態與自然蛙踢表現',
];

const changelogByLang = {
  'zh-TW': changelog,
  'zh-CN': [
    'v6.1.0 拟真男女潜水员进化 Round 4（无阶梯自然发际线＆内嵌 PBR 织纹材质）：以参数化极坐标圆环重写自然弧形发际线（完全消除阶梯边缘），内嵌 128px 菱格氯丁橡胶防寒衣布纹与水下湿发丝纹理至 GLB 材质',
    '金属器材细节再升级：全平滑抛光镀铬一级头、二级头右侧金属万向软管转接头、背部防寒衣拉链细节，并持续精进男女体态与自然蛙踢表现',
  ],
  ja: [
    'v6.1.0 リアル男女ダイバー進化 Round 4（滑らか生え際＆PBRテクスチャ内蔵）：極座標メッシュで段差のない自然な生え際を実現し、ネオプレン織柄とウェットヘア繊維テクスチャをGLBへ直接ベイク内蔵',
    '金属ハードウェア精密化：滑らかなクローム1stステージ・2ndステージLPスイベル金具・背面ジッパーを追加',
  ],
  en: [
    'v6.1.0 Photorealistic Male & Female Divers Round 4 (Razor-Smooth Hairline & Embedded PBR Fabric Textures): rebuilt hair cap as parametric polar rings for a seamless curved hairline, packed diamond-knit neoprene weave & wet-hair strand textures directly into GLB materials',
    'Hardware polish: smooth-shaded chrome 1st-stage turret, metallic 2nd-stage LP hose swivel nut, and dorsal wetsuit zipper detail',
  ],
  fr: [
    'v6.1.0 Plongeurs Homme/Femme Round 4 (ligne capillaire lisse & textures PBR intégrées) : chevelure paramétrique polaire sans escalier, textures tissées néoprène et mèches humides intégrées au GLB',
    'Finition matériel : premier étage chromé lissé, raccord pivotant métallique LP et fermeture dorsale néoprène',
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
