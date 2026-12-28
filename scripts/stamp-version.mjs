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
  'v12.1.0（修正蛙鞋黑線＋3 輪光影與防寒衣花樣進化）：移除不會隨蛙鞋彎曲變形的剛性深色側肋條並微調後跟彈簧帶位置，徹底修正蛙鞋表面錯誤黑線；強化蛙鞋動態水波反光著色器',
  '新增 5 款 512×512 程序化高質感防寒衣花樣（專業拼接、海洋迷彩、蝠魟流線、等深線紋、蜂巢碳纖）並支援商店 5 語系即時切換；升級潛水員電影級光影（Snell 天窗包圍補光、雙瓣濕橡膠光澤、暖膚色次表面散射、近距清晰度保留與零 GC 深度色溫漸層三點燈光）',
];

const changelogByLang = {
  'zh-TW': changelog,
  'zh-CN': [
    'v12.1.0（修复脚蹼黑线＋3 轮光影与防寒衣花样进化）：移除不会随脚蹼弯曲变形的刚性深色侧肋条并微调后跟弹簧带位置，彻底修复脚蹼表面错误黑线；强化脚蹼动态水波反光着色器',
    '新增 5 款 512×512 程序化高质感防寒衣花样（专业拼接、海洋迷彩、蝠鲼流线、等深线纹、蜂巢碳纤）并支持商店 5 语系即时切换；升级潜水员电影级光影（Snell 天窗包围补光、双瓣湿橡胶光泽、暖肤色次表面散射、近距清晰度保留与零 GC 深度色温渐变三点灯光）',
  ],
  ja: [
    'v12.1.0（フィン黒線修正＋光影＆スーツ柄3サイクル進化）：曲げ変形に追従しない剛体ダークリブを削除しスプリング位置を微調整してフィン表面の黒線を解消。フィン水波シェーダーを強化',
    '5種の512×512高精細ウェットスーツ柄（プロ切替・海洋カモ・マンタ波・等深線・カーボン六角）をショップで5言語切替可能に追加。Snellラップ光・2層ウェット艶・肌SSS・近距離鮮明度＆ゼロGC深度3点ライティングへ刷新',
  ],
  en: [
    'v12.1.0 (Fin Black-Line Fix + 3-Cycle Lighting & Wetsuit Pattern Evolution): Removed rigid dark side-rail bars that did not bend with applyFinFlexShader and refined ankle spring-strap clearance to completely eliminate erroneous black lines across fin blades; added soft wet-rubber caustic glint to fins',
    'Added 5 seamless 512x512 procedural wetsuit PBR patterns (Pro Panel, Ocean Camo, Manta Wave, Reef Topo, Carbon Hex) selectable in 5 languages; upgraded diver documentary lighting with Snell wrap fill, dual-lobe wet neoprene sheen, warm skin SSS, close-range hero clarity, and zero-GC depth-adaptive 3-point lighting',
  ],
  fr: [
    'v12.1.0 (Correction lignes noires palmes + 3 cycles éclairage & motifs) : Suppression des barres rigides sombres non déformables et ajustement des ressorts de talon pour éliminer les lignes noires sur les palmes ; reflets caustiques subtils sur la voilure',
    'Ajout de 5 motifs néoprène PBR 512x512 sans couture (Panneaux Pro, Camo Océan, Vague Manta, Topo Récif, Carbone Hex) sélectionnables en 5 langues ; éclairage plongeur documentaire amélioré (lumière Snell, reflet néoprène double lobe, SSS peau naturelle, clarté rapprochée et 3 points lumineux adaptatifs zéro-GC)',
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
