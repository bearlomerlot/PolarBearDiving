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
  'v6.7.0 擬真男女潛水員進化 Round 10（5mm Yamamoto 霧面防寒衣、氣瓶不鏽鋼快扣、左側 D 環象拔 SMB＆蛙踢 85° 關節壓力測試驗證）：全面調校防寒衣為真實霧面編織潛水布（消除塑膠反光）、新增領口／袖口高級彩色平縫飾邊、氣瓶雙不鏽鋼快扣與安全橘色捲收式 SMB 象拔浮力袋',
  '實拍蛙踢 85° 蓄力推水關節壓力測試（Cycles Visual QA）：驗證髖、膝、踝與蛙鞋在大角度蛙踢外展與勾腳時 100% 密合無破洞與夾角斷裂',
];

const changelogByLang = {
  'zh-TW': changelog,
  'zh-CN': [
    'v6.7.0 拟真男女潜水员进化 Round 10（5mm Yamamoto 雾面防寒衣、气瓶不锈钢快扣、左侧 D 环象拔 SMB＆蛙踢 85° 关节压力测试验证）：全面调校防寒衣为真实雾面编织潜水布（消除塑料反光）、新增领口／袖口高级彩色平缝饰边、气瓶双不锈钢快扣与安全橘色卷收式 SMB 象拔浮力袋',
    '实拍蛙踢 85° 蓄力推水关节压力测试（Cycles Visual QA）：验证髋、膝、踝与蛙鞋在大角度蛙踢外展与勾脚时 100% 密合无破洞与夹角断裂',
  ],
  ja: [
    'v6.7.0 リアル男女ダイバー進化 Round 10（5mm山本マットネオプレン、ステンレスカムバックル、左DリングSMB＆フロッグキック85°関節検証）：プラスチック光沢を抑えた本格マット織柄ウェットスーツ、襟・袖口トリム、タンクカムバックル＆安全オレンジSMBを実装',
    'Cycles 85°フロッグキック関節ストレステスト検証済み：股関節・膝・足首・フィンが最大屈曲時も破綻なく滑らかに連動',
  ],
  en: [
    'v6.7.0 Photorealistic Male & Female Divers Round 10 (Authentic Matte 5mm Yamamoto Neoprene, Stainless Cam-Band Buckles, Clipped Safety-Orange SMB & 85° Frog-Kick Joint QA): eliminated glossy vinyl thigh glare with authentic matte woven neoprene, added tailored collar/cuff flatlock trim rings, stainless cylinder cam buckles & left-hip rolled SMB',
    'Verified 85° articulated Frog-Kick Power Catch stress-test render in Cycles: zero joint pinching or mesh separation across hip, knee, ankle & fin blade',
  ],
  fr: [
    'v6.7.0 Plongeurs Homme/Femme Round 10 (néoprène mat Yamamoto 5 mm, boucles inox de bouteille, parachute SMB orange & validation articulation grenouille 85°) : texture néoprène mate authentique, finitions col/poignets, boucles cam-band et SMB roulé à la hanche',
    'Test de flexion grenouille à 85° validé sous Cycles : continuité parfaite hanches, genoux, chevilles et palmes',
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
