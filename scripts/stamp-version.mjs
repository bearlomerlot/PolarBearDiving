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
  'v5.8.0 擬真男女潛水員進化 Round 1 & 自然蛙踢引擎：全新重建 12 組男女解剖學骨架潛水員（男性倒三角寬肩短髮／女性纖腰曲線與動態馬尾、透視雙鏡片面鏡與五官、彈簧帶噴射蛙鞋與腕戴電腦錶），並與個人檔案性別連動',
  '全新 GUE/PADI 四階段生物力學蛙踢引擎（收腿內翻 → 外展推進 → 夾水收腳 → 流線滑行停頓），徹底取代生硬正弦波踢水，同步升級臀部驅動自然自由踢',
];

const changelogByLang = {
  'zh-TW': changelog,
  'zh-CN': [
    'v5.8.0 拟真男女潜水员进化 Round 1 & 自然蛙踢引擎：全新重建 12 组男女解剖学骨架潜水员（男性倒三角宽肩短发／女性纤腰曲线与动态马尾、透视双镜片面镜与五官、弹簧带喷射蛙鞋与腕戴电脑表），并与个人档案性别联动',
    '全新 GUE/PADI 四阶段生物力学蛙踢引擎（收腿内翻 → 外展推进 → 夹水收脚 → 流线滑行停顿），彻底取代生硬正弦波踢水，同步升级臀部驱动自然自由踢',
  ],
  ja: [
    'v5.8.0 リアル男女ダイバー進化 Round 1＆自然フロッグキック：男女の体型差（男性の逆三角形・女性のくびれと揺れるポニーテール）と透過マスク下の顔立ちを備えた12体の新解剖学モデルへ刷新しプロフィール性別と連動',
    'GUE/PADI準拠の4フェーズ生体力学フロッグキック（引き付け→外回し推進→挟み込み→滑走グライド）を実装し自然な泳ぎを実現',
  ],
  en: [
    'v5.8.0 Photorealistic Male & Female Divers Round 1 + Natural Frog Kick Engine: rebuilt all 12 anatomical diver models with distinct male/female proportions, flowing female ponytail, visible face/eyes behind clear dual-lens mask, and profile gender sync',
    'New biomechanical GUE/PADI 4-phase asymmetric Frog Kick (Load/Cock -> Power Sweep -> Squeeze Snap -> Streamlined Glide Pause) + hip-driven phase-lagged Flutter Kick',
  ],
  fr: [
    'v5.8.0 Plongeurs Homme/Femme Round 1 & Frog Kick Naturel : 12 nouveaux modèles anatomiques différenciés homme/femme (visage visible sous masque transparent, queue-de-cheval animée) synchronisés avec le profil',
    'Nouveau moteur biomécanique de Frog Kick GUE/PADI en 4 phases (armement, poussée, serrage, glisse hydrodynamique) et battement fluide depuis les hanches',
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
