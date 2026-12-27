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
  'v5.3.0 安全停留潛水電腦視覺升級：新增 0–10m 綠區目標深度走廊游標條與 3 分鐘倒數進度條，並與公制／英制單位（m/bar ↔ ft/psi）及明信片匯出完全同步',
  '通過全套自動化物理、單位換算與 5 語系回歸測試',
];

const changelogByLang = {
  'zh-TW': changelog,
  'zh-CN': [
    'v5.3.0 安全停留潜水电脑视觉升级：新增 0–10m 绿区目标深度走廊游标条与 3 分钟倒数进度条，并与公制／英制单位（m/bar ↔ ft/psi）及明信片导出完全同步',
    '通过全套自动化物理、单位换算与 5 语系回归测试',
  ],
  ja: [
    'v5.3.0 安全停止ダイブコンピュータ強化：0〜10mグリーンゾーン深度バー＆3分カウントダウン進捗バーを追加し、メートル法／ヤード・ポンド法とポストカード出力を完全同期',
    '全自動物理・単位・5言語回帰テスト合格',
  ],
  en: [
    'v5.3.0 Safety Stop Dive Computer Upgrade: added visual 0–10m green-zone depth corridor marker and 3-minute countdown progress bar, fully synced with Metric/Imperial units and Dive Postcard export',
    'Verified against full automated physics, unit, and 5-language i18n test suite',
  ],
  fr: [
    'v5.3.0 Ordinateur de Palier de Sécurité amélioré : barre visuelle de zone verte 4–6m, jauge de progression 3 min et synchronisation complète Métrique/Impérial y compris sur la carte postale',
    'Validé par la suite complète de tests physiques et i18n en 5 langues',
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
