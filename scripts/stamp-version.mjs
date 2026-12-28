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
  'v6.3.0 擬真男女潛水員進化 Round 6（毫米級平滑腿部關節、拉絲金屬氣瓶＆實時二級頭吐氣泡泡）：精準對齊髖／膝／踝半徑消除階差，升級拉絲鋁合金氣瓶紋理、BCD 充排氣金屬按鍵、高透低鐵面鏡與清澈瞳孔反光、耳後服貼女性碎髮',
  '3P 第三人稱視覺體驗升級：主角與潛伴吐氣時改為直接從二級頭嘴部（RegulatorMouth）實時湧出上升氣泡流，並將 3P 鏡頭拉近至 3.45m 搭配電影級水下柔光補光',
];

const changelogByLang = {
  'zh-TW': changelog,
  'zh-CN': [
    'v6.3.0 拟真男女潜水员进化 Round 6（毫米级平滑腿部关节、拉丝金属气瓶＆实时二级头吐气泡泡）：精准对齐髋／膝／踝半径消除阶差，升级拉丝铝合金气瓶纹理、BCD 充排气金属按键、高透低铁面镜与清澈瞳孔反光、耳后服帖女性碎发',
    '3P 第三人称视觉体验升级：主角与潜伴吐气时改为直接从二级头嘴部（RegulatorMouth）实时涌出上升气泡流，并将 3P 镜头拉近至 3.45m 搭配电影级水下柔光补光',
  ],
  ja: [
    'v6.3.0 リアル男女ダイバー進化 Round 6（ミリ単位シームレス脚関節＆レギュレーター実吐気泡）：股・膝・足首の段差を解消し、ヘアライン金属タンク・BCD充排気ボタン・高透過低鉄マスクと瞳ハイライトを実装',
    '3Pカメラを3.45mへ近接＆柔光フィルライト追加、主角とバディのレギュレーター口元から直接気泡が湧き上がる演出へ進化',
  ],
  en: [
    'v6.3.0 Photorealistic Male & Female Divers Round 6 (Precision-Matched Leg Joints, Brushed Tank PBR & Regulator-Mouth Exhale Bubbles): millimeter-matched hip/knee/ankle radii, brushed metallic cylinder texture, BCD inflator buttons, ultra-clear low-iron mask glass & tucked female ear wisps',
    'Upgraded 3rd-person underwater presentation: live exhale bubble streams now emit directly from player & buddy RegulatorMouth world positions, with closer 3.45m cinematic camera & subtle aqua rim-fill light',
  ],
  fr: [
    'v6.3.0 Plongeurs Homme/Femme Round 6 (articulations sans ressaut, bouteille brossée PBR & bulles directes du détendeur) : rayons hanches/genoux/chevilles alignés au millimètre, aluminium brossé, boutons de gilet et verre ultra-clair',
    'Caméra 3P cinématique rapprochée à 3,45 m avec éclairage doux et bulles d’expiration émises directement par le détendeur',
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
