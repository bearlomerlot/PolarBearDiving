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
  'v6.4.0 擬真男女潛水員進化 Round 7（流線型氣瓶背飛比例、服貼矽膠面鏡裙邊與兩節自然微彎手指）：將 AL80 氣瓶與流線型 Donut Wing 內收 3cm 呈現專業 DIR 水平配重體態，新增立體服貼霧黑矽膠面鏡裙邊、流線鏡帶扣具與自然微彎手指關節',
  '正面特寫視覺驗證：雙眼與瞳孔清晰透出低鐵面鏡鏡片，搭配更修長優雅的男女身形比例與 12 款多樣化潛水員模型',
];

const changelogByLang = {
  'zh-TW': changelog,
  'zh-CN': [
    'v6.4.0 拟真男女潜水员进化 Round 7（流线型气瓶背飞比例、服贴硅胶面镜裙边与两节自然微弯手指）：将 AL80 气瓶与流线型 Donut Wing 内收 3cm 呈现专业 DIR 水平配重体态，新增立体服贴雾黑硅胶面镜裙边、流线镜带扣具与自然微弯手指关节',
    '正面特写视觉验证：双眼与瞳孔清晰透出低铁面镜镜片，搭配更修长优雅的男女身形比例与 12 款多样化潜水员模型',
  ],
  ja: [
    'v6.4.0 リアル男女ダイバー進化 Round 7（流線型タンク＆ウイング比率、フィットシリコンスカート、2関節カーブ指）：AL80タンクとドーナツウイングを3cm密着させDIRトリムを強化、額・頬に密着するマットブラックシリコンスカートと自然な指関節を実装',
    '正面ポートレート品質検証済み：クリア低鉄ガラス越しに両目と瞳孔が自然に視認でき、男女12バリエーションのプロポーションを刷新',
  ],
  en: [
    'v6.4.0 Photorealistic Male & Female Divers Round 7 (Streamlined Tank/Wing Trim, Contoured Silicone Mask Skirt & 2-Segment Curved Fingers): tucked AL80 cylinder & flat-profile Donut Wing 3cm closer to the backplate for authentic DIR trim, plus flush matte-black silicone mask skirt, ergonomic temple buckles & natural curved fingers',
    'Front-3/4 Cycles visual QA verified: clear eyes looking straight through dual-lens mask glass across all 12 male & female diver variants',
  ],
  fr: [
    'v6.4.0 Plongeurs Homme/Femme Round 7 (trim profilé bloc/wing, jupe silicone ergonomique & doigts courbés à 2 phalanges) : bloc AL80 et donut wing rapprochés de 3 cm pour une silhouette DIR authentique, jupe noire mate ajustée au visage et mains naturelles',
    'Validation visuelle Cycles de face : regard net à travers le verre clair sur les 12 variantes homme/femme',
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
