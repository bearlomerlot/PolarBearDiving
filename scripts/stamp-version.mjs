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
  '徹底修復潛水員膝蓋與腳踝破圖問題：將大腿與小腿重疊延伸進球形膝關節、腳套重疊延伸至小腿，並移除潛伴踝關節反向旋轉與動畫衝突，同時為所有潛伴套用氯丁橡膠法線細節與蛙鞋彈性彎曲',
  '解鎖上方控制欄右側橫向拖曳捲動：為直式／橫式螢幕上的數據列與功能按鈕列加上獨立橫向捲動與 touch-action: pan-x，並再上移底部警示區避免遮擋 BCD 與蛙踢按鈕',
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
