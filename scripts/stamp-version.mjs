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
  'v5.2.0 工程品質與物理回歸測試套件（npm test）：新增自動化水下物理、公英制單位換算、潛水日誌統計與 CSV/JSON 匯出單元測試，並擴充全 5 語系 i18n 關鍵字稽核覆蓋率',
  '確保每次版本迭代皆通過 100% 型別、物理不變量與多語系完整性驗證',
];

const changelogByLang = {
  'zh-TW': changelog,
  'zh-CN': [
    'v5.2.0 工程质量与物理回归测试套件（npm test）：新增自动化水下物理、公英制单位换算、潜水日志统计与 CSV/JSON 导出单元测试，并扩充全 5 语系 i18n 关键字稽核覆盖率',
    '确保每次版本迭代皆通过 100% 类型、物理不变量与多语系完整性验证',
  ],
  ja: [
    'v5.2.0 自動物理＆QA回帰テストスイート（npm test）：浮力物理・単位変換・ダイブログ統計＆CSV/JSON出力の単体テストと5言語i18n監査を拡充',
    '全リリースで型・物理不変条件・多言語整合性を100%自動検証',
  ],
  en: [
    'v5.2.0 Automated Physics & QA Regression Test Suite (npm test): added unit tests for buoyancy physics invariants, metric/imperial conversions, logbook analytics, and CSV/JSON exports, plus expanded 5-language i18n audits',
    'Guarantees 100% type safety, physics accuracy, and translation parity on every build',
  ],
  fr: [
    'v5.2.0 Suite de Tests Automatisés Physique & QA (npm test) : tests unitaires de flottabilité, conversions métrique/impérial, statistiques du carnet et exports CSV/JSON + audit i18n 5 langues élargi',
    'Garantit la fiabilité physique et linguistique à chaque version',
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
