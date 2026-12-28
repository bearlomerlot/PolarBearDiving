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
  'v6.8.0 擬真男女潛水員進化 Round 11（Scubapro Jet-Fin 傾角水動力導流槽、硫化橡膠靴底、運動員腿部肌理＆WebGL 超清材質同步）：升級蛙鞋底面傾角導流槽與雙導流肋、立體防滑橡膠潛水靴底與股四頭肌／腓腸肌線條，並通過寒帶頭套男潛水員與金髮女潛水員多樣性 Cycles 視覺檢驗',
  'Three.js 遊戲內 PBR 材質同步（diverModelLoader.ts）：將遊戲內即時渲染的面鏡透明度同步下修至超清低鐵水準（opacity 0.12），並鎖定防寒衣 0.82 霧面質感與濕潤膚質 0.38 微光',
];

const changelogByLang = {
  'zh-TW': changelog,
  'zh-CN': [
    'v6.8.0 拟真男女潜水员进化 Round 11（Scubapro Jet-Fin 倾角水动力导流槽、硫化橡胶靴底、运动员腿部肌理＆WebGL 超清材质同步）：升级蛙鞋底面倾角导流槽与双导流肋、立体防滑橡胶潜水靴底与股四头肌／腓肠肌线条，并通过寒带头套男潜水员与金发女潜水员多样性 Cycles 视觉检验',
    'Three.js 游戏内 PBR 材质同步（diverModelLoader.ts）：将游戏内实时渲染的面镜透明度同步下修至超清低铁水准（opacity 0.12），并锁定防寒衣 0.82 雾面质感与湿润肤质 0.38 微光',
  ],
  ja: [
    'v6.8.0 リアル男女ダイバー進化 Round 11（ジェットフィン傾斜ベント＆推進リブ、加硫ゴムブーツソール、12種多様性検証＆WebGL PBR同期）：フロッグキック時に映えるフィン裏面構造と筋肉ラインを精緻化し、フード付き男性・ブロンド女性モデルをCycles検証',
    'diverModelLoader.tsのWebGLリアルタイム材質を同期：低鉄マスク透過率（opacity 0.12）、マットネオプレン（0.82）、濡れ肌艶（0.38）を実機反映',
  ],
  en: [
    'v6.8.0 Photorealistic Male & Female Divers Round 11 (Angled Jet-Fin Hydro-Vents, Twin Thrust Ribs, Vulcanized Bootie Sole, Athletic Leg Sculpt & 12-Variant Diversity QA): upgraded fin underside louvers & bootie tread visible during Frog Kick, refined quad/calf anatomy, and verified cold-water hooded male & blonde female variants in Cycles',
    'WebGL/Three.js PBR Clarity Sync (diverModelLoader.ts): synced in-game MaskGlassMat to ultra-clear low-iron opacity (0.12), matte Yamamoto neoprene roughness (0.82), and wet skin sheen (0.38)',
  ],
  fr: [
    'v6.8.0 Plongeurs Homme/Femme Round 11 (évents inclinés Jet-Fin, nervures de poussée, semelle caoutchouc & validation 12 variantes) : dessous de palme détaillé visible en palmage grenouille, galbe athlétique des jambes et contrôle Cycles des variantes cagoule eau froide et femme blonde',
    'Synchronisation PBR WebGL (diverModelLoader.ts) : verre de masque ultra-clair (opacité 0,12), néoprène mat (0,82) et peau humide (0,38) en temps réel',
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
