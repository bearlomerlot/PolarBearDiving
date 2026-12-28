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
  'v6.0.0 擬真男女潛水員進化 Round 3（單一連續參數化頭雕＆專業裝備）：全面重寫為單一無縫人體頭雕網格（自然眼窩、顴骨、男女下顎線條），升級雙鏡片中樑與側扣面鏡、11 束女性飄逸馬尾、雙線拼接防寒衣、高氧氣瓶肩帶與三孔導流噴射蛙鞋',
  '蛙踢引擎升級為連續相位積分（起游／懸停零跳幀），強化腳踝切水收腿內翻與推進期微俯仰水力平衡',
];

const changelogByLang = {
  'zh-TW': changelog,
  'zh-CN': [
    'v6.0.0 拟真男女潜水员进化 Round 3（单一连续参数化头雕＆专业装备）：全面重写为单一无缝人体头雕网格（自然眼窝、颧骨、男女下颌线条），升级双镜片中梁与侧扣面镜、11 束女性飘逸马尾、双线拼接防寒衣、高氧气瓶肩带与三孔导流喷射蛙鞋',
    '蛙踢引擎升级为连续相位积分（起游／悬停零跳帧），强化脚踝切水收腿内翻与推进期微俯仰水力平衡',
  ],
  ja: [
    'v6.0.0 リアル男女ダイバー進化 Round 3（一体型パラメータ頭部造形＆プロ仕様器材）：継ぎ目のない一体型人体頭部メッシュへ刷新。2眼マスクの中央ブリッジ＆サイドバックル、11束ポニーテール、多パネルスーツ、ジェットフィン通水ベントを搭載',
    'フロッグキックを連続位相積分へ強化し、泳ぎ始め・ホバリング切替時のブレを完全解消',
  ],
  en: [
    'v6.0.0 Photorealistic Male & Female Divers Round 3 (Unified Sculpted Head & Pro Scuba Gear): rebuilt head as a single continuous parametric anatomical mesh (eliminating cheek seams), dual-lens mask with nose bridge & temple buckles, 11-strand female ponytail, multi-panel wetsuit, tank shoulder band & hydro-vented Jet Fins',
    'Upgraded Frog Kick engine to continuous phase integration (zero leg snap on start/stop) with edge-first ankle feathering & hydrodynamic stroke pitch balance',
  ],
  fr: [
    'v6.0.0 Plongeurs Homme/Femme Round 3 (tête anatomique unifiée & matériel pro) : maillage céphalique paramétrique continu sans couture, masque bi-verre à boucles latérales, queue-de-cheval 11 mèches, combinaison multi-panneaux et palmes Jet Fins ventilées',
    'Moteur de Frog Kick à intégration de phase continue (zéro saut au démarrage/arrêt) avec inclinaison hydrodynamique naturelle',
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
