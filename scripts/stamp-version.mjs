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
  '將「結束潛水」按鈕移出橫向捲動容器，在手機直式（390×844）頂部右側真正固定常駐，實測無需任何捲動即可一鍵點擊',
  '雙重偵錯驗證與 Web／Android APK／iOS 同步建置',
];

const changelogByLang = {
  'zh-TW': changelog,
  'zh-CN': [
    '将「结束潜水」按钮移出横向滚动容器，在手机竖屏（390×844）顶部右侧真正固定常驻，实测无需任何滚动即可一键点击',
    '双重调试验证与 Web／Android APK／iOS 同步构建',
  ],
  ja: [
    '「終了」ボタンを横スクロール領域の外に配置し、スマホ縦画面（390×844）右上に完全固定（スクロール不要）',
    '二重デバッグおよびWeb・Android APK・iOS同期ビルド完了',
  ],
  en: [
    'Moved End Dive button outside the horizontal scroller so it stays genuinely pinned on the right edge in mobile portrait (390×844)',
    'Completed double-debug checks and synced Web, Android APK & iOS builds',
  ],
  fr: [
    'Bouton Fin de Plongée déplacé hors du conteneur défilant pour rester toujours fixe à droite en mode portrait (390×844)',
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
