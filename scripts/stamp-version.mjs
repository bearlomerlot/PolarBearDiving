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
  '擴充「PADI 水下實技情境測驗」至 8 大完整關卡（新增高氧 EAN32 MOD、5m 安全停留、CESA 有控制緊急上升、水平 Trim 與蛙踢生態保護）',
  '雙重偵錯驗證與手機直式（390×844）UI 實機測試，確保無按鈕重疊與 5 語系零死角',
];

const changelogByLang = {
  'zh-TW': changelog,
  'zh-CN': [
    '扩充「PADI 水下实技情境测验」至 8 大完整关卡（新增高氧 EAN32 MOD、5m 安全停留、CESA 有控制紧急上升、水平 Trim 与蛙踢生态保护）',
    '双重调试验证与手机竖屏（390×844）UI 实机测试，确保无按钮重叠与 5 语系零死角',
  ],
  ja: [
    '「PADI 水中スキルクイズ」を8シナリオへ拡充（EAN32 MOD・5m安全停止・CESA・水平トリム＆フロッグキック）',
    '二重デバッグおよびスマホ縦画面（390×844）UI実機テストを実施',
  ],
  en: [
    'Expanded PADI Underwater Skill Quiz to 8 scenarios (added EAN32 MOD, 5m Safety Stop, CESA, and Trim/Frog-Kick reef protection)',
    'Verified double-debug checks and mobile portrait (390×844) layout across Web, Android APK & iOS',
  ],
  fr: [
    'Extension du quiz PADI à 8 scénarios (EAN32 MOD, Palier 5m, CESA et Trim/Frog Kick)',
    'Double vérification et test sur écran mobile portrait (390×844) pour Web, Android APK et iOS',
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
