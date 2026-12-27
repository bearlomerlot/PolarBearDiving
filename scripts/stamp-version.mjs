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
  'v4.6.0 潛點收藏星號（⭐）與氣候／地形快速篩選列：一鍵篩選收藏、熱帶珊瑚、冷水／高山湖、沉船／峭壁潛點，並支援篩選池內隨機抽籤潛點',
  '收藏清單自動持久化於本機，並提供全 5 語系完整介面翻譯',
];

const changelogByLang = {
  'zh-TW': changelog,
  'zh-CN': [
    'v4.6.0 潜点收藏星号（⭐）与气候／地形快速筛选列：一键筛选收藏、热带珊瑚、冷水／高山湖、沉船／峭壁潜点，并支持筛选池内随机抽签潜点',
    '收藏清单自动持久化于本地，并提供全 5 语系完整界面翻译',
  ],
  ja: [
    'v4.6.0 ダイブポイントお気に入り登録（⭐）＆気候・地形クイックフィルター（熱帯サンゴ／寒冷・淡水湖／沈船・ドロップオフ）＋ランダム抽選機能を追加',
    'お気に入りリストはローカルに自動保存され、全5言語に完全対応',
  ],
  en: [
    'v4.6.0 Dive Site Favorites (⭐) & Quick Filter Pills: filter by Favorites, Tropical Reef, Cold/Lake, or Wreck/Wall, plus one-tap Random Dive Site picker',
    'Favorites persist locally with complete 5-language UI localization',
  ],
  fr: [
    'v4.6.0 Favoris de sites (⭐) et filtres rapides : filtrez par Favoris, Récif Tropical, Froid/Lac ou Épave/Tombant, plus sélection aléatoire en un clic',
    'Les favoris sont enregistrés localement avec traduction complète en 5 langues',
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
