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
  'v4.5.0 潛水日誌終身統計儀表板：自動彙總總支數、累積水下時間、最深紀錄、平均耗氣 SAC 效率評級與作品數，並新增一鍵 JSON 完整備份匯出',
  '修復潛水日誌多語系照片單位標示，確保 5 語系全程一致零錯漏',
];

const changelogByLang = {
  'zh-TW': changelog,
  'zh-CN': [
    'v4.5.0 潜水日志终身统计仪表板：自动汇总总支数、累积水下时间、最深记录、平均耗气 SAC 效率评级与作品数，并新增一键 JSON 完整备份导出',
    '修复潜水日志多语系照片单位标示，确保 5 语系全程一致零错漏',
  ],
  ja: [
    'v4.5.0 累計ダイビング統計ダッシュボードを追加：総本数・累計潜水時間・最大水深・平均SAC効率評価・写真枚数を自動集計＆ワンタップJSONバックアップ出力',
    'ダイブログ写真枚数単位の多言語表示を修正し、全5言語の表記を完全統一',
  ],
  en: [
    'v4.5.0 Dive Logbook Lifetime Analytics Dashboard: summarizes total dives, bottom time, deepest depth, average SAC efficiency tier, and total photos, plus one-tap JSON backup export',
    'Fixed photo count unit localization in Dive Logbook entries across all 5 languages',
  ],
  fr: [
    'v4.5.0 Tableau de bord statistique du carnet de plongée : total des plongées, temps fond, profondeur max, efficacité SAC moyenne, photos et sauvegarde JSON en un clic',
    'Correction de l’unité du compteur photo dans le carnet de plongée pour les 5 langues',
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
