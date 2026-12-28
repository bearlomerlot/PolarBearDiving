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
  'v6.9.0 擬真男女潛水員進化 Round 12 壓軸最終版（完整 GUE/DIR 裝備與 3 種專業水下踢法）：新增右胸 D 環陽極鋁合金備用潛水電筒、左腰夜光類比殘壓錶（SPG）錶盤，完成歷經 12 輪 Cycles 視覺檢驗進化的 12 款寫實男女潛水員模型',
  '三大 GUE/PADI 水下推進生物力學齊備：GUE 4 階段蛙踢（含轉向不對稱腳法、33% 流線滑行與蛙鞋尖端微氣泡渦流）、全新 GUE 倒退踢水（Scuba Back-Kick，按後退鍵時自動勾腳前推平穩遠離珊瑚礁）與髖關節相位延遲自由踢',
];

const changelogByLang = {
  'zh-TW': changelog,
  'zh-CN': [
    'v6.9.0 拟真男女潜水员进化 Round 12 压轴最终版（完整 GUE/DIR 装备与 3 种专业水下踢法）：新增右胸 D 环阳极铝合金备用潜水电筒、左腰夜光类比残压表（SPG）表盘，完成历经 12 轮 Cycles 视觉检验进化的 12 款写实男女潜水员模型',
    '三大 GUE/PADI 水下推进生物力学齐备：GUE 4 阶段蛙踢（含转向不对称脚法、33% 流线滑行与蛙鞋尖端微气泡涡流）、全新 GUE 倒退踢水（Scuba Back-Kick，按后退键时自动勾脚前推平稳远离珊瑚礁）与髋关节相位延迟自由踢',
  ],
  ja: [
    'v6.9.0 リアル男女ダイバー進化 Round 12 集大成（完全GUE/DIR装備＆3種プロ推進技術）：右胸Dリングの予備ダイブライト＆夜光SPG残圧計ダイヤルを追加し、12ラウンドのCycles品質検証を経た男女12モデルが完成',
    'GUE 4段階フロッグキック（旋回非対称脚法＆フィン先端マイクロ気泡）、新実装のGUEバックキック（後退時に足首を背屈させてサンゴを傷つけず後進）、フラッターキックを完全統合',
  ],
  en: [
    'v6.9.0 Photorealistic Male & Female Divers Round 12 Master Finale (Complete GUE/DIR Kit & 3 Pro Scuba Kicks): added chest D-ring anodized backup dive torch & luminous analog SPG dial, crowning 12 Cycles-verified iterative rounds across all 12 male & female diver models',
    'Complete 3-technique GUE/PADI propulsion engine: 4-phase Frog Kick (with asymmetric Modified Frog-Turn, 33% glide & fin-tip micro-bubbles), new GUE Scuba Back-Kick (dorsiflexed forward-scoop reverse propulsion), and hip-driven Flutter Kick',
  ],
  fr: [
    'v6.9.0 Plongeurs Homme/Femme Round 12 Finale (équipement GUE/DIR complet & 3 palmages pro) : lampe torche de secours sur anneau D thoracique et manomètre SPG lumineux, couronnant 12 cycles d’affinage visuel sur les 12 modèles homme/femme',
    'Trois techniques biomécaniques intégrées : palmage grenouille GUE en 4 phases (virage asymétrique & micro-bulles), nouveau Back-Kick GUE en marche arrière et battement libre',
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
