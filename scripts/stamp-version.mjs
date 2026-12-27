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
  '修正入水出生深度自動計算：確保潛水員入水時至少距離海床 2.4 米，避免剛下水就誤撞礁石扣分',
  '新增「PADI 證照深度上限超限警示」：下潛超過證照最大深度（DSD 12m／OW 18m／AOW 30m／高氧 33m／深潛 40m）即時跳出 5 語系安全提示',
  '雙重偵錯驗證與 Web／Android APK／iOS 同步建置',
];

const changelogByLang = {
  'zh-TW': changelog,
  'zh-CN': [
    '修正入水出生深度自动计算：确保潜水员入水时至少距离海床 2.4 米，避免刚下水就误撞礁石扣分',
    '新增「PADI 证照深度上限超限警示」：下潜超过证照最大深度（DSD 12m／OW 18m／AOW 30m／高氧 33m／深潜 40m）即时弹出 5 语系安全提示',
    '双重调试验证与 Web／Android APK／iOS 同步构建',
  ],
  ja: [
    'エントリー水深の自動クリアランス調整：海底から2.4m以上の安全距離を確保し開始直後の接触ペナルティを防止',
    'PADIライセンス最大水深超過アラートを追加（5言語対応）',
    '二重デバッグおよびWeb・Android APK・iOS同期ビルド完了',
  ],
  en: [
    'Added safe seabed spawn clearance (≥2.4m above seabed) so divers never spawn inside coral/rocks on entry',
    'Added 5-language PADI Certification Max Depth Limit warning toast when descending past cert limits',
    'Completed double-debug checks and synced Web, Android APK & iOS builds',
  ],
  fr: [
    'Calcul automatique de la hauteur d’apparition (≥2.4m au-dessus du fond) pour éviter les collisions dès l’entrée',
    'Ajout de l’alerte multilingue de dépassement de profondeur maximale PADI',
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
