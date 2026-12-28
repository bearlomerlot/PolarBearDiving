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
  'v6.6.0 擬真男女潛水員進化 Round 9（一體成型 3P 追尾骨盆曲線、水下濕潤膚質微光、髮絲法線凹凸＆女性側分髮線）：移除獨立臀球接縫全面改為一體成型平滑骨盆防寒衣，搭配雙端收尖流線側條紋、女性防纏繞面鏡後帶套、無穿模貼身備用二級頭管路與蛙鞋側條金屬反光飾條',
  '3P 蛙踢水動力微氣泡渦流（DiveSceneCanvas.tsx）：在蛙踢推水相（Power Sweep）時，從左右蛙鞋尖端實時釋放細膩水動力微氣泡尾跡，大幅提升水下推進臨場感',
];

const changelogByLang = {
  'zh-TW': changelog,
  'zh-CN': [
    'v6.6.0 拟真男女潜水员进化 Round 9（一体成型 3P 追尾骨盆曲线、水下湿润肤质微光、发丝法线凹凸＆女性侧分发线）：移除独立臀球接缝全面改为一体成型平滑骨盆防寒衣，搭配双端收尖流线侧条纹、女性防缠绕面镜后带套、无穿模贴身备用二级头管路与蛙鞋侧条金属反光饰条',
    '3P 蛙踢水动力微气泡涡流（DiveSceneCanvas.tsx）：在蛙踢推水相（Power Sweep）时，从左右蛙鞋尖端实时释放细腻水动力微气泡尾迹，大幅提升水下推进临场感',
  ],
  ja: [
    'v6.6.0 リアル男女ダイバー進化 Round 9（一体成型3P背面シルエット、濡れ肌艶＆髪バンプ・女性サイドパート）：独立ヒップ接ぎ目を廃した一体型ウェットスーツ、両端テーパーライン、女性用マスクスラップストラップ、体幹フィットオクトパス配管＆フィンサイド反射トリムを実装',
    '3Pフロッグキック水流マイクロ気泡：推水フェーズ時に左右フィン先端から繊細な水流マイクロ気泡トレイルが発生する演出を追加',
  ],
  en: [
    'v6.6.0 Photorealistic Male & Female Divers Round 9 (Seamless 3P Rear Pelvis Loft, Wet-Skin Sheen, Hair-Strand Bump & Female Side-Parting): eliminated separate glute seams with a unified athletic torso-to-pelvis wetsuit, tapered racing stripes, female neoprene slap-strap, zero-clipping tucked octopus hose & metallic fin-rail trim',
    '3P Frog-Kick Hydrodynamic Fin-Tip Micro-Bubbles (DiveSceneCanvas.tsx): subtle micro-vortex shimmer bubbles now trail off the left and right fin blades during Phase 2 Power Sweep',
  ],
  fr: [
    'v6.6.0 Plongeurs Homme/Femme Round 9 (silhouette arrière 3P sans couture, peau humide, relief capillaire & raie féminine) : bassin intégré sans jointure, bandes effilées, couvre-sangle néoprène féminin, tuyau octopus profilé et liserés métalliques sur les palmes',
    'Micro-bulles hydrodynamiques en bout de palme (DiveSceneCanvas.tsx) lors de la phase de poussée du palmage grenouille en vue 3P',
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
