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
  'v5.6.0 地形破圖與介面大掃除：修復陡峭山壁／斜坡背面破圖（DoubleSide）並將吐氣泡泡升級為圓潤光澤球體；移除無實質用途的 AR 功能與一鍵將 HUD 按鈕列變灰（Pro View）功能',
  '以 UI 工程師視角重整首頁：將潛水幣與裝備商店整併為單一入口，分層為 4 大核心探索卡片與精簡次要工具列',
];

const changelogByLang = {
  'zh-TW': changelog,
  'zh-CN': [
    'v5.6.0 地形破图与界面大扫除：修复陡峭山壁／斜坡背面破图（DoubleSide）并将吐气泡泡升级为圆润光泽球体；移除无实质用途的 AR 功能与一键将 HUD 按钮栏变灰（Pro View）功能',
    '以 UI 工程师视角重整首页：将潜水币与装备商店合并为单一入口，分层为 4 大核心探索卡片与精简次要工具栏',
  ],
  ja: [
    'v5.6.0 地形背面欠け修正＆UI刷新：急斜面・崖背面のポリゴン抜けを修正し気泡を滑らかな球体へ改善。不要なAR機能とHUD半透明化ボタンを削除',
    'UI設計を再構築：ダイブコインとショップを1つに統合し、ホーム画面を4大主要ボタン＋補助バーへ整理',
  ],
  en: [
    'v5.6.0 Steep-Wall Backface Fix & UI Overhaul: eliminated cliff/slope backface holes with DoubleSide terrain materials, upgraded exhale bubbles to glossy spheres, and removed gimmicky AR & HUD dim (Pro View) toggle',
    'Redesigned Home Screen hierarchy: merged Dive Coins + Gear Shop into one unified button inside a clean 4-action primary grid + compact secondary utility bar',
  ],
  fr: [
    'v5.6.0 Correction des parois & refonte UI : suppression des trous sur les falaises (DoubleSide), bulles lisses brillantes, retrait de l’AR inutile et du mode HUD grisé',
    'Accueil repensé : fusion des pièces et de la boutique en un bouton unifié avec une grille claire à 4 actions principales',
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
