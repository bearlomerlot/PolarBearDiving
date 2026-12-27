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
  'v4.8.0 互動式 PADI 高氧 Nitrox / MOD / Best-Mix / EAD 氣體規劃計算機：支援 21%–40% 氧氣濃度與 PO2 1.4/1.6 切換，即時計算最大操作深度、最佳混氣、等效空氣深度與預估可用氣時',
  '當所選潛點深度超過混氣 MOD 時自動顯示安全警告，全 5 語系完整支援',
];

const changelogByLang = {
  'zh-TW': changelog,
  'zh-CN': [
    'v4.8.0 交互式 PADI 高氧 Nitrox / MOD / Best-Mix / EAD 气体规划计算器：支持 21%–40% 氧气浓度与 PO2 1.4/1.6 切换，实时计算最大操作深度、最佳混气、等效空气深度与预估可用气时',
    '当所选潜点深度超过混气 MOD 时自动显示安全警告，全 5 语系完整支持',
  ],
  ja: [
    'v4.8.0 対話式 PADI ナイトロックス MOD / ベストミックス / EAD 計算機を追加：FO₂ 21%–40% と PO₂ 1.4/1.6 切替で最大運用水深・推奨混気・等価空気水深・推定残圧時間を即座に算出',
    '予定水深が MOD を超える場合は自動で警告表示、全5言語対応',
  ],
  en: [
    'v4.8.0 Interactive PADI Nitrox / MOD / Best-Mix / EAD Gas Planner: live FO₂ (21–40%) & PO₂ (1.4/1.6) calculator for Max Operating Depth, Best Mix, Equivalent Air Depth, and estimated tank runtime',
    'Automatically alerts when planned site depth exceeds MOD across all 5 languages',
  ],
  fr: [
    'v4.8.0 Calculateur Nitrox PADI (MOD / Best-Mix / EAD) interactif : FO₂ 21–40 % et PO₂ 1,4/1,6 avec calcul instantané de la MOD, du mélange optimal, de l’EAD et de l’autonomie estimée',
    'Alerte automatique si la profondeur prévue dépasse la MOD dans les 5 langues',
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
