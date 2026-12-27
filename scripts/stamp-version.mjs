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
  'v3.0.0 跨平台大改版：正式導入 Capacitor iOS 專案（含相機／陀螺儀／GPS／相簿權限與 macOS GitHub Actions .ipa 自動建置）與 Android 雙平台支援',
  '全面深化 5 語系（繁中／簡中／日／英／法）小介面翻譯：完成潛水員 BCD 充排氣、乾衣胸口充氣／左手洩壓、Trim 恢復、水推檔位、PADI 技巧與救援潛水面板全語系在地化',
  '升級 i18n 自動化雙重偵錯腳本（check-i18n.mjs），強制驗證 EN/FR 零殘留中文與 HUD／觸控元件零硬編碼中文',
];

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
    },
    null,
    2
  ),
  'utf8'
);

console.log('[stamp-version] Stamped buildId:', buildId);
