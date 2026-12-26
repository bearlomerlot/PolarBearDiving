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
  '水中生物百科全書升級：移除台日限制，150 種生物全面配置專屬水下生態插畫',
  '世界潛水地圖升級高質感精細世界輪廓與海溝等深線，首頁改版為高質感雜誌風格並顯示全模擬器總潛水支數',
  'Blender 5.3 新增 12 款不同身型／男女／乾濕衣潛水員，調慢潛伴游速，支援防寒衣與蛙鞋即時換色',
  '新增乾衣「左手洩壓／胸口充氣」與積氣提醒、標準模式「恢復 Trim 姿勢」按鈕，並重新校準自動配重',
  '裝備商店擴充至 58 種實戰功能裝備；新增船潛／岸潛／浮力帶視覺動畫；APK 支援全自動下載安裝重啟',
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
