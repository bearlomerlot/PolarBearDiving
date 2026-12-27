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
  'v4.1.0 遊戲內 Web + Android AR 實景海洋疊加：透明 WebGL 3D 珊瑚礁與魚群直接疊加於後鏡頭畫面，並支援陀螺儀 360° 無縫即時切換',
  '無 HTTPS/無相機權限環境自動優雅退回 3D 海底穹頂，零報錯、全 5 語系完整翻譯',
];

const changelogByLang = {
  'zh-TW': changelog,
  'zh-CN': [
    'v4.1.0 游戏内 Web + Android AR 实景海洋叠加：透明 WebGL 3D 珊瑚礁与鱼群直接叠加于后镜头画面，并支持陀螺仪 360° 无缝即时切换',
    '无 HTTPS/无相机权限环境自动优雅退回 3D 海底穹顶，零报错、全 5 语系完整翻译',
  ],
  ja: [
    'v4.1.0 ゲーム内 Web + Android AR カメラ重ね表示：透過 WebGL で 3D サンゴ礁・魚群を実写カメラ映像に合成し、ジャイロ 360° を即時切替',
    'HTTPS 未対応やカメラ権限拒否時は 3D 水中ドームへ自動フォールバック（エラーなし・5言語対応）',
  ],
  en: [
    'v4.1.0 In-Game Web + Android AR Camera Overlay: composites transparent 3D reefs & fish schools over live rear camera feed with instant zero-reload 360° Gyroscope toggle',
    'Gracefully falls back to 3D Ocean Dome when HTTPS/camera permissions are unavailable, with full 5-language i18n',
  ],
  fr: [
    'v4.1.0 Superposition Caméra AR Web + Android en jeu : récifs et bancs 3D transparents sur flux caméra arrière avec gyroscope 360° instantané',
    'Repli automatique vers le dôme sous-marin 3D si la caméra ou HTTPS est indisponible, avec traduction complète en 5 langues',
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
