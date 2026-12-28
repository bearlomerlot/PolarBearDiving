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
  'v5.9.0 擬真男女潛水員進化 Round 2（Cycles 視覺檢驗校正版）：修正水平 Trim 頭部前視角度與低容積雙鏡片透視面鏡對位（面鏡後方雙眼清晰可見），升級服貼高領防寒領口、緊貼腰身配重帶與柔順無折角 NURBS 主副調節器軟管走位',
  '強化男女外觀區分：消除關節縫隙（髖／膝／踝／腕無縫包覆＋防磨護膝），升級女性 7 束分層水下飄逸馬尾與霧面濕髮／自然膚色次表面散射質感',
];

const changelogByLang = {
  'zh-TW': changelog,
  'zh-CN': [
    'v5.9.0 拟真男女潜水员进化 Round 2（Cycles 视觉检验校正版）：修正水平 Trim 头部前视角度与低容积双镜片透视面镜对位（面镜后方双眼清晰可见），升级服帖高领防寒领口、紧贴腰身配重带与柔顺无折角 NURBS 主副调节器软管走位',
    '强化男女外观区分：消除关节缝隙（髋／膝／踝／腕无缝包覆＋防磨护膝），升级女性 7 束分层水下飘逸马尾与雾面湿发／自然肤色次表面散射质感',
  ],
  ja: [
    'v5.9.0 リアル男女ダイバー進化 Round 2：水平トリム時の自然な前方視線とクリアマスク越しの瞳・顔立ちを精密校正。滑らかなNURBSホース・密着ネックカラー・シームレス関節・7束の揺れる女性ポニーテールを搭載',
    '質感大幅向上：プラスチック光沢を抑えたマットなウェットスーツ＆自然なウェットヘア・肌質表現へ進化',
  ],
  en: [
    'v5.9.0 Photorealistic Male & Female Divers Round 2 (Cycles Visual-QA Refined): corrected horizontal-trim forward head gaze & low-volume clear mask alignment (eyes clearly visible through glass), snug turtleneck wetsuit collar, contoured waist weight belt & silky NURBS scuba hoses',
    'Seamless overlapping hip/knee/ankle/wrist anatomy, 7-strand flowing female ponytail, matte-satin neoprene & warm subsurface human skin PBR',
  ],
  fr: [
    'v5.9.0 Plongeurs Homme/Femme Round 2 (calibré par QA Cycles) : alignement naturel du regard vers l’avant et du masque transparent (yeux visibles), col néoprène ajusté, ceinture de lestage moulante et flexibles NURBS fluides',
    'Articulations sans couture (hanches/genoux/chevilles/poignets), queue-de-cheval féminine à 7 mèches et peau naturelle à diffusion sous-cutanée',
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
