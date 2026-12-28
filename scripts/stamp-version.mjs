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
  'v10.1.0（第 3/20 輪進化）：潛水員裝備骨骼精修（DIN 氣瓶閥門與一級頭、貼身左肩波紋充排氣管與 LPI 接頭、快卸配重腰帶扣與腰側配重袋；新增上浮抬頭看氣泡與踢水前傾微調動作）',
  '校準第三視角 1.75m 潛水員與全海域生物真實比例（修正 4.75m 過度放大灰礁鯊、豆丁海馬、海蛞蝓、雀鯛與魚群尺寸並補齊雙髻鯊／皺唇鯊／法國神仙／沙蟹 3D 模型路由）；新增「潛水側拍精華 Reel」自動側錄（最高 6 幕）並支援「存檔精華合輯並離開」或「不存檔直接離開」',
];

const changelogByLang = {
  'zh-TW': changelog,
  'zh-CN': [
    'v10.1.0（第 3/20 轮进化）：潜水员装备骨骼精修（DIN 气瓶阀门与一级头、贴身左肩波纹充排气管与 LPI 接头、快卸配重腰带扣与腰侧配重袋；新增上浮抬头看气泡与踢水前倾微调动作）',
    '校准第三视角 1.75m 潜水员与全海域生物真实比例（修正 4.75m 过度放大灰礁鲨、豆丁海马、海蛞蝓、雀鲷与鱼群尺寸并补齐双髻鲨／皱唇鲨／法国神仙／沙蟹 3D 模型路由）；新增「潜水侧拍精华 Reel」自动侧录（最高 6 幕）并支持「存档精华合集并离开」或「不存档直接离开」',
  ],
  ja: [
    'v10.1.0（3/20回目）：ダイバー装備のボーン固定精修（DINバルブ＆ファーストステージ、左肩コルゲートインフレータホース、ウェイトベルトバックル＆トリムポケット；浮上時の泡見上げ＆キック前傾動作）',
    '3人称ダイバー(1.75m)と全海洋生物のスケールを実寸に再調整（サメ・ウミガメ・ウミウシ・魚群のサイズ補正とGLBルーティング改善）；ダイブ中の自動ハイライト側撮リール（最大6カット）と「保存して終了／保存せず直接終了」を追加',
  ],
  en: [
    'v10.1.0 (Update 3/20): Bone-parented diver gear refinement (DIN tank valve & 1st-stage turret, snug left-shoulder corrugated LPI hose, stainless quick-release buckle & hip trim pockets; ascent bubble-watch tilt & kick shoulder tuck)',
    'Calibrated 3rd-person 1.75m diver vs marine life real-world scales (fixed oversized sharks, reef fish, nudibranchs & schools + routed hammerhead, houndshark, french angelfish & sand crab GLBs); added auto Dive Highlight Reel (up to 6 side-captures, 1280×860 collage export) with explicit Save & Exit vs Exit Directly choices',
  ],
  fr: [
    'v10.1.0 (MàJ 3/20) : Raffinement équipements plongeur ancrés (robinetterie DIN & 1er étage, flexible LPI annelé épaule gauche, boucle de ceinture inox & poches à lest ; regard vers les bulles en remontée)',
    'Calibration des tailles réelles faune vs plongeur 1,75m (requins, poissons, nudibranches, bancs + modèles 3D routés) ; ajout du Reel automatique des moments forts (6 captures, planche JPG) avec choix Enregistrer et Quitter / Quitter directement',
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
