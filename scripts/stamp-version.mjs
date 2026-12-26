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
  '修復軟體內一鍵下載更新 APK 問題（補齊 FileProvider external-files-path、支援 302 跨網域跳轉、即時 MB 下載進度條與權限引導）',
  '體驗升級：耳壓緊繃震動音效(E1)、潛水電腦錶語音警報(E3)、潛伴四種水下手勢互動(E4)、離線快取就緒提示(E5)',
  '效能與畫質升級：遠景距離剔除(P1)、Web Worker 魚群軌道運算(P2)、影子隔幀節流(P5)、魚體 SSS 透光(V2)、雙波紋 Snell 視窗(V3)與加強流光(V1/V4)',
  '玩法升級：沈船文物尋寶(F1)、滿月/小潮月相生態(F2)、PADI 實技測驗(F3)、海洋垃圾環保任務鏈(F4)與攝影懸賞目標(F5)',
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
