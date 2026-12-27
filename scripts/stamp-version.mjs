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
  'v4.2.0 潛水員 Trim 水平姿態升級（俯仰滑行與呼吸微調）、Boids 魚群急近驚散反應（緩慢懸停可近距離觀賞，急衝或水推則立體分流閃避）',
  '新增熱帶礁岩微生態互動：花園鰻群隨潛水員靠近快速縮入沙洞再緩慢探頭、小丑魚與海葵共生互動',
];

const changelogByLang = {
  'zh-TW': changelog,
  'zh-CN': [
    'v4.2.0 潜水员 Trim 水平姿态升级（俯仰滑行与呼吸微调）、Boids 鱼群急近惊散反应（缓慢悬停可近距离观赏，急冲或水推则立体分流闪避）',
    '新增热带礁岩微生态互动：花园鳗群随潜水员靠近快速缩入沙洞再缓慢探头、小丑鱼与海葵共生互动',
  ],
  ja: [
    'v4.2.0 ダイバーの水平トリム姿勢を強化（潜降・浮上ピッチ連動＋呼吸マイクロトリム）＆ Boids 魚群の急接近リアクション（静かなホバリングでは接近可能、急接近やDPVで立体回避）',
    '熱帯リーフの微生態インタラクションを追加：チンアナゴ群が接近時に砂穴へ素早く引っ込み、クマノミがイソギンチャクへ隠れる挙動を実装',
  ],
  en: [
    'v4.2.0 Diver Trim Silhouette & Boids Schooling: dynamic glide pitch + breath micro-trim; fish schools split radially & vertically on rapid approach/DPV while staying calm for hovering divers',
    'Interactive Reef Micro-Ecosystem: Garden Eel colonies duck rapidly into sandy burrows on approach and peek back out; symbiotic Clownfish dart into swaying sea anemone tentacles',
  ],
  fr: [
    'v4.2.0 Posture Trim & Bancs Boids : assiette de glisse dynamique et micro-trim respiratoire ; les bancs se séparent à l’approche rapide/DPV et restent calmes en flottabilité neutre',
    'Micro-écosystème récifal interactif : colonies d’anguilles jardinières se rétractant dans le sable et poissons-clowns symbiotiques se réfugiant dans les anémones',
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
