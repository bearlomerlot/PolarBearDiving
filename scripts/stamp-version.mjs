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
  '第三人稱視角修正頭前腳後、頭部吐氣、手電筒更亮更廣、水面不反光與垂直浮姿',
  '新增 Blender 5.3 沙地小螃蟹/海參/海膽/海馬/貝殼、12m 可穿越海蝕洞與沖繩青之洞窟',
  '新增 44m 珊瑚貨船沈船、澎湖人工魚礁、峭壁海扇與寒帶巨藻海帶林，移除四面牆圍感',
  '新增強制耳壓平衡警告、體溫過冷／中暑警告、NDL 時間顯示與教練一鍵懸浮／漫遊自動巡航',
  '新增水中百科全書(150種)、世界潛水地圖(40國)、裝備商店新品、Email日誌、管理員後台與軟體內一鍵更新',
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
