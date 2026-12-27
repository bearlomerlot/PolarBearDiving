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
  '潛水電腦錶簡報新增即時淨浮力（kg）、即時耗氣率 SAC（L/min）與壓力等級（PG）教學數據',
  '版本更新紀錄視窗正式支援 5 語系自動切換（changelogByLang）',
  '持續進行雙重偵錯、iOS/Android 同步與網頁版自動化測試',
];

const changelogByLang = {
  'zh-TW': changelog,
  'zh-CN': [
    '潜水电脑表简报新增实时净浮力（kg）、实时耗气率 SAC（L/min）与压力等级（PG）教学数据',
    '版本更新记录窗口正式支持 5 语系自动切换（changelogByLang）',
    '持续进行双重调试、iOS/Android 同步与网页版自动化测试',
  ],
  ja: [
    'ダイブコンピュータ概要にリアルタイム中性浮力(kg)・SAC(L/min)・圧力グループ(PG)を追加',
    'アップデート更新履歴モーダルの5言語自動切り替え（changelogByLang）に対応',
    '二重デバッグ・iOS/Android同期・Web版自動テストを継続実施',
  ],
  en: [
    'Added live Net Buoyancy (kg), SAC rate (L/min), and Pressure Group (PG) to the Dive Computer briefing popover',
    'Added 5-language localized release notes (changelogByLang) in the Update Checker modal',
    'Completed double-debug i18n/QA checks and synced Web, Android APK & iOS Capacitor builds',
  ],
  fr: [
    'Ajout de la flottabilité nette (kg), du taux SAC (L/min) et du groupe de pression (PG) dans le briefing',
    'Prise en charge des notes de version multilingues (5 langues) dans la fenêtre de mise à jour',
    'Double vérification i18n/QA et synchronisation des builds Web, Android APK et iOS Capacitor',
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
