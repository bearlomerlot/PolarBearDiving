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
  '潛水員模型 20 項全面升級：解剖學放樣身材、半透明面鏡與真實雙眼眉毛、濕髮邊緣、防寒衣皺摺與對比色片、發光腕式電腦錶、不鏽鋼 D-Ring、殘壓/備用二級頭管、不鏽鋼彈簧帶蛙鞋、呼吸胸腔擴張、手電筒 IK、精準調節器吐氣口與遠距 LOD',
  '新增「日本・本栖湖高山淡水潛水（海拔 900m）」潛點與 Blender 3D 火山熔岩／沉木地形，實作高山氣壓換算 NDL 與淡水低浮力物理',
  '匯入多項 UX 與安全邏輯升級：MOD/CNS% 計算、岸潛 1.4m 水面下潛、強流耗氣加成、施放浮力帶平穩檢查、夜潛護眼紅光 HUD、上方滑動漸層提示、潛水簡報小抄與相機 AR 海洋預覽',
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
