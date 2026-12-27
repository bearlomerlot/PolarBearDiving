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
  'v4.0.0 水下渲染核心重構：以週期性 fBM 紋理、Trilinear Mipmap 與 Anisotropy 上限 8 根除遠景海圖暗色髒點與摩爾紋',
  '升級 Beer-Lambert 深度與視距雙重衰減、柔和雙層世界空間動態焦散、微光束與自然去飽和珊瑚礁材質，並根除泰迪熊遍歷遞迴造成的 RangeError 零報錯',
];

const changelogByLang = {
  'zh-TW': changelog,
  'zh-CN': [
    'v4.0.0 水下渲染核心重构：以周期性 fBM 纹理、Trilinear Mipmap 与 Anisotropy 上限 8 根除远景海图暗色脏点与摩尔纹',
    '升级 Beer-Lambert 深度与视距双重衰减、柔和双层世界空间动态焦散、微光束与自然去饱和珊瑚礁材质，并根除泰迪熊遍历递归造成的 RangeError 零报错',
  ],
  ja: [
    'v4.0.0 水中レンダリング基盤を刷新：周期的 fBM ノイズ・トリリニア Mipmap・異方性フィルタリング（上限 8）で遠景の暗色ノイズやモアレを解消',
    'Beer-Lambert 深度・距離二重減衰、滑らかな二層コースティクス、自然な低彩度サンゴ質感へ強化し、テディベア再帰バグ（RangeError）を完全修正',
  ],
  en: [
    'v4.0.0 Rendering Core Refactor: periodic fBM textures, trilinear mipmaps, capped anisotropy (<=8), tightened depth buffer & Z-fighting removal eliminate far-distance dark speckles',
    'Upgraded Beer-Lambert depth/distance attenuation, soft dual-layer caustics, desaturated reef materials, removed floating polyhedra & fixed teddy-bear traverse RangeError',
  ],
  fr: [
    'Refonte du moteur de rendu v4.0.0 : bruit fBM périodique, mipmaps trilinéaires, anisotropie (<=8) et suppression du Z-fighting éliminant les taches sombres à distance',
    'Atténuation Beer-Lambert profondeur/distance, caustiques douces double couche, coraux naturels désaturés et correction du RangeError de récursion',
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
