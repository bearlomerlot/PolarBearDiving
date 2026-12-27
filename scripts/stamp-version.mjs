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
  'v5.0.0 里程碑旗艦版：新增潛水中即時水下攝影相簿燈箱（免結束潛水即可隨時檢視高畫質作品、單張下載或刪除）與潛水羅盤即時返航方位＋距離導航',
  '整合 v4.0–v4.9 全部 10 輪進化：fBM 零髒點渲染、Web+Android AR 實景疊加、Trim 姿態與 Boids 魚群互動、花園鰻／小丑魚共生、純淨攝影 HUD、深度剖面海圖、水下聲學、日誌分析、高氧計算機與夜潛藍眼淚／暴風雨漣漪',
];

const changelogByLang = {
  'zh-TW': changelog,
  'zh-CN': [
    'v5.0.0 里程碑旗舰版：新增潜水中实时水下摄影相册灯箱（免结束潜水即可随时查看高画质作品、单张下载或删除）与潜水罗盘实时返航方位＋距离导航',
    '整合 v4.0–v4.9 全部 10 轮进化：fBM 零脏点渲染、Web+Android AR 实景叠加、Trim 姿态与 Boids 鱼群互动、花园鳗／小丑鱼共生、纯净摄影 HUD、深度剖面海图、水下声学、日志分析、高氧计算器与夜潜蓝眼泪／暴风雨涟漪',
  ],
  ja: [
    'v5.0.0 マイルストーン版：潜水中にそのまま閲覧・保存・削除できる水中フォトギャラリー＆コンパス帰還方位・距離ナビゲーションを搭載',
    'v4.0〜v4.9 の全進化（fBM高精細描画・ARカメラ重ね表示・Boids魚群＆チンアナゴ／クマノミ・クリーン撮影HUD・深度プロフィール海図・水中音響・ログ統計・ナイトロックス計算機・夜光虫＆荒天波紋）を完全統合',
  ],
  en: [
    'v5.0.0 Milestone Release: In-Dive Underwater Photo Gallery Lightbox (preview, download, or delete shots mid-dive) + Live Return-to-Boat/Shore Bearing & Distance Compass Navigation',
    'Unifies all v4.0–v4.9 upgrades: speckle-free fBM rendering, Web+Android AR overlay, Diver Trim & Boids/Garden Eel/Clownfish interactions, Clean-Photo HUD, Depth Profile Chart, Hydrophone Acoustics, Logbook Analytics, Nitrox Planner & Bioluminescence/Storm Rain Ripples',
  ],
  fr: [
    'v5.0.0 Version Majeure : Galerie Photo Sous-Marine en direct pendant la plongée (aperçu, téléchargement, suppression) + Compas de retour avec cap et distance',
    'Réunit toutes les avancées v4.0–v4.9 : rendu fBM sans artefacts, AR Web+Android, Trim & Boids, mode Photo Épuré, profil de profondeur, acoustique spatiale, carnet statistique, calculateur Nitrox et bioluminescence/tempête',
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
