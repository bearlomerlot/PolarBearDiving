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
  'v4.7.0 夜潛生物發光浮游生物（藍眼淚）：夜潛模式新增動態螢光藍浮游粒子，關掉手電筒時星點最為璀璨，並會隨潛水員撥水游動速度增強閃耀尾跡',
  '日間潛水自動零消耗隱藏，全平台 Web 與 Android APK 流暢運行',
];

const changelogByLang = {
  'zh-TW': changelog,
  'zh-CN': [
    'v4.7.0 夜潜生物发光浮游生物（蓝眼泪）：夜潜模式新增动态荧光蓝浮游粒子，关掉手电筒时星点最为璀璨，并会随潜水员拨水游动速度增强闪耀尾迹',
    '日间潜水自动零消耗隐藏，全平台 Web 与 Android APK 流畅运行',
  ],
  ja: [
    'v4.7.0 ナイトダイブ夜光虫（バイオルミネッセンス）：夜間潜水時に青白く光るプランクトン粒子を追加。ライト消灯時に最も美しく輝き、ダイバーの動きに合わせて発光が強まります',
    '日中ダイブ時は描画コストゼロで自動非表示、Web・Android APK 両対応',
  ],
  en: [
    'v4.7.0 Night Dive Bioluminescent Plankton: dynamic electric-cyan dinoflagellate sparkles during night dives that shine brightest with flashlight OFF and flare brighter as you swim',
    'Zero draw-call overhead during daytime dives across Web and Android APK',
  ],
  fr: [
    'v4.7.0 Plancton Bioluminescent en Plongée de Nuit : scintillements cyan électriques qui brillent le plus phare éteint et s’intensifient avec les mouvements du plongeur',
    'Aucun surcoût graphique de jour sur Web et APK Android',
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
