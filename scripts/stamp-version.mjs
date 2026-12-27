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
  'v4.9.0 暴風雨天候水下真實物理視覺：淺水仰視海面時呈現 14 組動態擴散雨滴漣漪環、微弱遠方雷電天光脈動，並強化海底砂石浪湧幅度',
  '晴天／陰天自動零額外渲染消耗，完整相容 Web 與 Android APK',
];

const changelogByLang = {
  'zh-TW': changelog,
  'zh-CN': [
    'v4.9.0 暴风雨天候水下真实物理视觉：浅水仰视海面时呈现 14 组动态扩散雨滴涟漪环、微弱远方雷电天光脉动，并强化海底砂石浪涌幅度',
    '晴天／阴天自动零额外渲染消耗，完整兼容 Web 与 Android APK',
  ],
  ja: [
    'v4.9.0 荒天・嵐モードの水中演出を強化：浅場から水面を見上げると雨粒の波紋リングが広がり、遠雷の微かな天光パルスと強い底層うねりを再現',
    '晴天・曇天時は描画負荷ゼロで自動非表示、Web・Android APK 両対応',
  ],
  en: [
    'v4.9.0 Stormy Weather Underwater Visuals: expanding surface raindrop ripple rings visible when looking up in shallow water (<15m), subtle distant lightning sky pulses, and stronger seabed surge',
    'Zero rendering overhead in calm weather across Web and Android APK',
  ],
  fr: [
    'v4.9.0 Effets Sous-Marins de Tempête : ondulations de gouttes de pluie en surface visibles par en dessous (<15m), éclairs lointains subtils et houle de fond renforcée',
    'Aucun surcoût par temps calme sur Web et APK Android',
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
