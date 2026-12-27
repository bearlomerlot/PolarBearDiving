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
  'v5.5.0 隔夜自動進化總體檢完結版：擴充環境物理引擎（溫躍層降溫、暴風雨／夜潛照度衰減與海流方位）自動化單元測試，並更新桌面快捷鍵提示列',
  '完成自 v4.0.0 至 v5.5.0 連續 16 輪零報錯自動化編譯、測試、GitHub Pages 與 Android APK 發佈',
];

const changelogByLang = {
  'zh-TW': changelog,
  'zh-CN': [
    'v5.5.0 隔夜自动进化总体验收版：扩充环境物理引擎（温跃层降温、暴风雨／夜潜照度衰减与海流方位）自动化单元测试，并更新桌面快捷键提示栏',
    '完成自 v4.0.0 至 v5.5.0 连续 16 轮零报错自动化编译、测试、GitHub Pages 与 Android APK 发布',
  ],
  ja: [
    'v5.5.0 夜間自動進化・最終総点検版：環境物理エンジン（サーモクライン水温低下・荒天／夜間照度減衰・方位ラベル）の自動テストを拡充し、PCショートカット案内を更新',
    'v4.0.0〜v5.5.0 の連続16ラウンドをエラーゼロでWeb・GitHub Pages・Android APKへ完全デプロイ',
  ],
  en: [
    'v5.5.0 Overnight Evolution Final Polish: expanded automated unit tests to cover environmentEngine (thermocline cooling, storm/night lighting, compass bearings) and updated desktop hotkey hint strip',
    'Completed 16 consecutive zero-error Web, GitHub Pages, and Android APK releases from v4.0.0 through v5.5.0',
  ],
  fr: [
    'v5.5.0 Finition Finale Évolution Nocturne : tests unitaires étendus à environmentEngine (thermocline, éclairage tempête/nuit, caps) et barre de raccourcis bureau mise à jour',
    '16 versions consécutives sans erreur de v4.0.0 à v5.5.0 déployées sur Web, GitHub Pages et APK Android',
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
