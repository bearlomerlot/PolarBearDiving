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
  '將「🎓 技巧」升級為互動式「PADI 水下實技情境測驗（PadiSkillModal）」：包含面鏡排水、沒氣備用二級頭、潛伴失散與耳壓擠壓 4 大情境與 5 語系解說',
  '雙重偵錯驗證與 Web／Android APK／iOS 同步建置',
];

const changelogByLang = {
  'zh-TW': changelog,
  'zh-CN': [
    '将「🎓 技巧」升级为交互式「PADI 水下实技情境测验（PadiSkillModal）」：包含面镜排水、没气备用二级头、潜伴失散与耳压挤压 4 大情境与 5 语系解说',
    '双重调试验证与 Web／Android APK／iOS 同步构建',
  ],
  ja: [
    '「🎓 スキル」を対話型「PADI 水中スキルクイズ（PadiSkillModal）」へ進化：マスククリア・エア切れ・バディ逸脱・耳圧の4シナリオ（5言語対応）',
    '二重デバッグおよびWeb・Android APK・iOS同期ビルド完了',
  ],
  en: [
    'Upgraded "🎓 Skills" into an interactive 5-language PADI Underwater Skill Quiz (Mask Clear, Out-of-Air Octopus, Lost Buddy, Ear Squeeze)',
    'Completed double-debug checks and synced Web, Android APK & iOS builds',
  ],
  fr: [
    'Transformation de « 🎓 Tests » en quiz interactif PADI en 5 langues (Vidage de masque, Panne d’air, Perte de binôme, Oreilles)',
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
