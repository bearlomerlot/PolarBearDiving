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
  '新增全遊戲 5 語系水中即時通知引擎（toastI18n.ts），涵蓋 DSMB 施放、碰觸海龜、珊瑚碰撞、耳壓平衡、手勢與救援提示',
  '擴充 check-i18n.mjs 自動檢查至 SafetyStopComputer.tsx，確保 5 大水下 UI 元件零硬編碼中文',
  '雙重偵錯驗證與 Web／Android APK／iOS 同步建置',
];

const changelogByLang = {
  'zh-TW': changelog,
  'zh-CN': [
    '新增全游戏 5 语系水中实时通知引擎（toastI18n.ts），涵盖 DSMB 施放、碰触海龟、珊瑚碰撞、耳压平衡、手势与救援提示',
    '扩充 check-i18n.mjs 自动检查至 SafetyStopComputer.tsx，确保 5 大水下 UI 组件零硬编码中文',
    '双重调试验证与 Web／Android APK／iOS 同步构建',
  ],
  ja: [
    '水中リアルタイム通知エンジン（toastI18n.ts）を5言語に完全対応（DSMB・ウミガメ・サンゴ接触・耳抜き・ハンドシグナル・レスキュー）',
    'check-i18n.mjs の検証対象を SafetyStopComputer.tsx まで拡張',
    '二重デバッグおよびWeb・Android APK・iOS同期ビルド完了',
  ],
  en: [
    'Added 5-language in-dive toast engine (toastI18n.ts) covering DSMB deploy, turtle/reef penalties, equalization, hand signals & rescue alerts',
    'Expanded check-i18n.mjs to enforce zero hardcoded Chinese in SafetyStopComputer.tsx',
    'Completed double-debug checks and synced Web, Android APK & iOS builds',
  ],
  fr: [
    'Ajout du moteur de notifications sous-marines en 5 langues (toastI18n.ts) : DSMB, tortues/récifs, équilibrage, signes et sauvetage',
    'Extension de check-i18n.mjs à SafetyStopComputer.tsx',
    'Double vérification i18n/QA et builds Web, Android APK et iOS synchronisés',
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
