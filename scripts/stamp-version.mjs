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
  'v8.0.0 寫實潛水員進化 Round 5 里程碑版（浮力狀態體態・DPV 推進尾流氣泡・潛伴動態壓彎與鞋尖渦流）：正浮力時微微低頭控制深度並柔化踢力、負浮力時抬胸增強推進；新增調節器呼吸連動的頭部微點頭',
  '啟動 DPV 時會從水下推進器後方噴出細緻氣泡尾流；所有潛伴現在皆具備順應地形起伏的俯仰姿態、轉彎壓傾斜滾動、男女差異化動作節奏與蛙踢鞋尖微氣泡渦流',
];

const changelogByLang = {
  'zh-TW': changelog,
  'zh-CN': [
    'v8.0.0 写实潜水员进化 Round 5 里程碑版（浮力状态体态・DPV 推进尾流气泡・潜伴动态压弯与鞋尖涡流）：正浮力时微微低头控制深度并柔化踢力、负浮力时抬胸增强推进；新增调节器呼吸连动的头部微点头',
    '启动 DPV 时会从水下推进器后方喷出细致气泡尾流；所有潜伴现在皆具备顺应地形起伏的俯仰姿态、转弯压倾斜滚动、男女差异化动作节奏与蛙踢鞋尖微气泡涡流',
  ],
  ja: [
    'v8.0.0 リアルダイバー進化 Round 5 マイルストーン（浮力トリム姿勢・DPVプロペラ気泡・バディ旋回バンク）：プラス浮力でわずかに前傾＋キック軽減、マイナス浮力で胸を上げ推進強化、呼吸に連動した頭部の微細な頷きを追加',
    'DPV走行時の後方気泡ストリームを実装；全バディダイバーに地形追従ピッチ、旋回バンク角、性別ごとのリズム差、フロッグキック先端マイクロ気泡を適用',
  ],
  en: [
    'v8.0.0 Diver Realism Round 5 Milestone (Buoyancy-State Trim, DPV Prop-Wash & Living Buddy Banking): positive buoyancy subtly trims nose-down with softer kicks, negative buoyancy lifts chest with firmer kicks, plus diaphragmatic breathing head micro-nod',
    'Added shimmering DPV propeller-wash bubble trails behind the 3P scooter, terrain-following buddy pitch, smooth turn-banking roll, gender-calibrated buddy cadence, and buddy fin-tip micro-vortex bubbles',
  ],
  fr: [
    'v8.0.0 Plongeurs Réalistes Round 5 (assiette liée à la flottabilité, sillage DPV & inclinaison binômes) : flottabilité positive légèrement piquée, négative plus soutenue, et micro-mouvement respiratoire de la tête',
    'Ajout du flux de bulles derrière le scooter DPV, de l’assiette des binômes suivant le relief, de leur inclinaison en virage, de leur cadence par genre et des micro-bulles en bout de palmes',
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
