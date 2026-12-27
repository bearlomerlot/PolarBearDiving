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
  '首頁新增「PADI 下水前潛伴檢查 (BWRAF)」互動式五步驟核對列，完成 BCD／配重／快卸扣／氣源／最後檢查即贈 +30 分起手獎勵',
  '強化 i18n 自動化檢查腳本（check-i18n.mjs），全面納入 PhotoMiniGameModal 與 RescueTrainingPanel 零硬編碼中文驗證',
  '雙重偵錯驗證與 Web／Android APK／iOS 同步建置',
];

const changelogByLang = {
  'zh-TW': changelog,
  'zh-CN': [
    '首页新增「PADI 下水前潜伴检查 (BWRAF)」交互式五步骤核对栏，完成 BCD／配重／快卸扣／气源／最后检查即赠 +30 分起手奖励',
    '强化 i18n 自动化检查脚本（check-i18n.mjs），全面纳入 PhotoMiniGameModal 与 RescueTrainingPanel 零硬编码中文验证',
    '双重调试验证与 Web／Android APK／iOS 同步构建',
  ],
  ja: [
    'ホーム画面に「PADI プレダイブセーフティチェック (BWRAF)」インタラクティブ5項目を追加（完了で+30点ボーナス）',
    'i18n自動検証（check-i18n.mjs）を強化し、フォト画面・レスキュー画面のハードコード中国語ゼロを検証',
    '二重デバッグおよびWeb・Android APK・iOS同期ビルド完了',
  ],
  en: [
    'Added interactive PADI Pre-Dive Buddy Check (BWRAF) 5-step checklist bar on setup screen (+30 pts starting bonus)',
    'Expanded automated i18n checks (check-i18n.mjs) to enforce zero hardcoded Chinese in PhotoMiniGameModal & RescueTrainingPanel',
    'Completed double-debug checks and synced Web, Android APK & iOS builds',
  ],
  fr: [
    'Ajout de la checklist interactive PADI BWRAF (5 étapes) avant plongée (+30 pts bonus)',
    'Extension de check-i18n.mjs à PhotoMiniGameModal et RescueTrainingPanel (zéro texte chinois codé en dur)',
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
