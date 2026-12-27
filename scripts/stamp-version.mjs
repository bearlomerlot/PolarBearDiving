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
  'v4.4.0 水下聲學與空間水聽器升級：新增珊瑚礁槍蝦細微劈啪環境音、深度自適應調節器排氣共鳴、遠洋巨物（鬼蝠魟／鯊魚／海龜）近身立體水流聲與深海鯨鳴',
  '全面在地化 5 語系潛水電腦語音警報（耳壓平衡、高氧分壓 PO2、免減壓極限 NDL、上升過快）',
];

const changelogByLang = {
  'zh-TW': changelog,
  'zh-CN': [
    'v4.4.0 水下声学与空间水听器升级：新增珊瑚礁枪虾细微劈啪环境音、深度自适应调节器排气共鸣、远洋巨物（鬼蝠鲼／鲨鱼／海龟）近身立体水流声与深海鲸鸣',
    '全面本地化 5 语系潜水电脑语音警报（耳压平衡、高氧分压 PO2、免减压极限 NDL、上升过快）',
  ],
  ja: [
    'v4.4.0 水中音響＆立体ハイドロフォン強化：サンゴ礁のテッポウエビ環境音、水深連動レギュレーター排気音、マンタ・サメ・ウミガメ近接時の立体水流音＆遠方クジラ鳴き声を追加',
    'ダイブコンピュータ音声アラート（耳抜き・PO2・NDL・浮上速度超過）を全5言語で完全ローカライズ',
  ],
  en: [
    'v4.4.0 Underwater Acoustics & Spatial Hydrophone: reef snapping-shrimp ambience, depth-adaptive regulator exhale resonance, stereo pelagic close-pass hydrodynamic whoosh (Manta/Shark/Turtle), and distant whale calls',
    'Localized all Dive Computer voice alerts (Equalization, High PO2, NDL, Fast Ascent) across all 5 languages',
  ],
  fr: [
    'v4.4.0 Acoustique Sous-Marine & Hydrophone Spatial : crépitements récifaux, expiration détendeur adaptée à la profondeur, souffle hydrodynamique stéréo des grands pélagiques et chant de baleine lointain',
    'Alertes vocales de l’ordinateur de plongée entièrement traduites en 5 langues (équilibrage, PO2, LND, remontée rapide)',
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
