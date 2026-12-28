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
  'v6.2.0 擬真男女潛水員進化 Round 5（無縫鎖骨手臂＆細絲濕髮皮膚紋理）：徹底移除球形肩膀接頭，改為鎖骨至上臂一體過渡與自然 140° 手肘折角；升級絲滑細緻髮絲紋理、自然人體膚質微紋理與女性鬢角碎髮＋13 束飄逸馬尾',
  '精校主調節器低壓軟管直接嵌入二級頭鍍鉻萬向接頭（零間隙），並強化男性寬肩與女性纖腰曲線差異',
];

const changelogByLang = {
  'zh-TW': changelog,
  'zh-CN': [
    'v6.2.0 拟真男女潜水员进化 Round 5（无缝锁骨手臂＆细丝湿发皮肤纹理）：彻底移除球形肩膀接头，改为锁骨至上臂一体过渡与自然 140° 手肘折角；升级丝滑细致发丝纹理、自然人体肤质微纹理与女性鬓角碎发＋13 束飘逸马尾',
    '精校主调节器低压软管直接嵌入二级头镀铬万向接头（零间隙），并强化男性宽肩与女性纤腰曲线差异',
  ],
  ja: [
    'v6.2.0 リアル男女ダイバー進化 Round 5（シームレス肩＆繊細ウェットヘア・肌質感）：球状肩パーツを廃し鎖骨から肘・手首へ自然につながる造形へ刷新。繊細な髪繊維・肌質テクスチャ・女性13束ポニーテール＆もみあげ後れ毛を搭載',
    'メインLPホースが2ndステージのクロームスイベルへ完全に接続される精密仕上げ',
  ],
  en: [
    'v6.2.0 Photorealistic Male & Female Divers Round 5 (Seamless Shoulders, Silk Wet Hair & Natural Skin PBR): eliminated ball shoulder joints in favor of continuous clavicle-to-elbow-to-wrist anatomy, upgraded to fine silk hair strands, natural skin micro-texture, female temple wisps & 13-strand ponytail',
    'Precision hardware fit: primary LP hose plugs directly into the chrome 2nd-stage swivel nut with zero gap',
  ],
  fr: [
    'v6.2.0 Plongeurs Homme/Femme Round 5 (épaules sans couture, cheveux soyeux & grain de peau PBR) : épaules anatomiques continues avec coude naturel, mèches fines, grain de peau naturel et queue-de-cheval féminine à 13 mèches',
    'Ajustement matériel de précision : flexible LP principal raccordé directement au pivot chromé du deuxième étage',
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
