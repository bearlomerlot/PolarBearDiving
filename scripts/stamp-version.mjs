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
  '新增專屬「北極熊潛水」App 圖示（Android 桌面圖示 & 網頁 PWA 圖示）',
  '畫質步驟 1：開啟 MSAA 硬體抗鋸齒、Alpha-to-Coverage 與最高 2.0x 解析度',
  '畫質步驟 2：全貼圖開啟 Mipmap 與各向異性過濾（最高 16x），消除遠景閃爍鋸齒',
  '畫質步驟 4：PBR 與珊瑚／魚群貼圖升級至 512px，並啟用 2048px 柔和接觸陰影',
  '畫質步驟 5：新增輕量螢幕空間 FXAA 反鋸齒後處理通道，全面柔化邊緣鋸齒',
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
