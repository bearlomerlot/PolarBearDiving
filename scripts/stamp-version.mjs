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
  'Blender 5.3 重新雕刻 12 款高擬真潛水員模型（含解剖身形、面鏡、調節器、BCD、氣瓶與蛙鞋細節），修正第三人稱視角前後方向',
  '重新規劃岸潛／船潛與跨步式／背滾式入水差異說明卡片（支援全五語系）',
  '完成 50 項真實潛水物理、3D 生態光影與操作介面深度除錯優化（含海面浮潛呼吸、高氧 CNS PO2 警報、殘壓窒息保護、乾衣擠壓、餘氮跨日記憶、日誌搜尋匯出 CSV、潛水商店自動配戴、每日登入獎勵與隨機救援座標等）',
  '清理 GitHub v2.3.0 以下舊版標籤與發行版本，維持簡潔發布紀錄',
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
