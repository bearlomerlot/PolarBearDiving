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
  'Blender 5.3 全新 bmesh 解剖學雕刻 12 款真人比例潛水員（連續流線身形、雙鏡片面鏡與頭帶、二級頭與高壓/中壓軟管、背飛式 BCD 與充排氣蛇管、腕式潛水電腦錶、護膝與導流蛙鞋）',
  '修正第三人稱視角：潛水員恆定維持於畫面正中心，手電筒改由潛水員身體下方往前照射（不再照亮身體上方與背部）',
  '重整潛水介面版面：將所有警告／耳壓／溫度／發現提示移至畫面正中央，並重新調整左上角工具列與直橫式按鈕間距，完全不遮擋 HUD 數據',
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
