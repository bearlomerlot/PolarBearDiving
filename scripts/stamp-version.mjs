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
  'v3.1.0 全面完成「5 米安全停留電腦錶（SafetyStopComputer）」與浮力帶施放（DSMB）5 語系徹底在地化',
  '涵蓋深度引導、DSMB 橘/黃/不使用切換、2秒動畫進度、照片儲存確認與戰報圖卡匯出',
  '雙重偵錯驗證與 Web／Android APK／iOS 同步建置',
];

const changelogByLang = {
  'zh-TW': changelog,
  'zh-CN': [
    'v3.1.0 全面完成「5 米安全停留电脑表（SafetyStopComputer）」与浮力袋施放（DSMB）5 语系彻底本地化',
    '涵盖深度引导、DSMB 橙/黄/不使用切换、2秒动画进度、照片保存确认与战报图卡导出',
    '双重调试验证与 Web／Android APK／iOS 同步构建',
  ],
  ja: [
    'v3.1.0 安全停止ダイブコンピュータ（SafetyStopComputer）とDSMBフロート展開UIを5言語に完全対応',
    '水深ガイド、DSMB選択・展開アニメ、写真保存確認、戦績カード生成まで全て多言語化',
    '二重デバッグおよびWeb・Android APK・iOS同期ビルド完了',
  ],
  en: [
    'v3.1.0: Fully localized the 5m Safety Stop Dive Computer & DSMB deployment UI across all 5 languages',
    'Covers depth guidance, Orange/Yellow/None DSMB toggles, deployment animation, photo save prompt & summary card export',
    'Completed double-debug checks and synced Web, Android APK & iOS builds',
  ],
  fr: [
    'v3.1.0 : Traduction complète de l’ordinateur de palier 5m et du déploiement DSMB en 5 langues',
    'Inclut le guidage de profondeur, le choix du parachute, l’animation, la sauvegarde photo et la carte bilan',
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
