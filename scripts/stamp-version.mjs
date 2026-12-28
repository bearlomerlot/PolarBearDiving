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
  'v10.8.0（第 5/20–10/20 輪進化里程碑）：全面補齊潛水員真實裝備細節——雙氣瓶束帶與不鏽鋼扣具／3 組 D 型環、不鏽鋼蛙鞋彈簧後跟帶與防滑套鞋領口、右肩排氣拉繩紅球／後腰捲收式橘色象拔＋鋁合金線輪／右手腕指北針、克夫勒護膝／左小腿鈦合金割線刀鞘／低容積面鏡框鼻袋；第三人稱潛水員支援即時手勢動作（OK／殘壓／上下／警戒）並動態連動 SPG 殘壓錶發光色彩（藍→黃→紅脈衝）與 OLED 電腦錶夜潛亮度',
  '完成全 App 5 語系深度在地化（第 12 項完成）：新增 worldMapI18n.ts 覆蓋全部 51 國與 207+ 潛點之名稱／季節／海域／特色翻譯，新增 shopGearI18n.ts 翻譯全部商店裝備與動態能力標籤，補齊全部 19 個內建 3D 潛點之日／英／法／簡中翻譯與殘留系統提示',
];

const changelogByLang = {
  'zh-TW': changelog,
  'zh-CN': [
    'v10.8.0（第 5/20–10/20 轮进化里程碑）：全面补齐潜水员真实装备细节——双气瓶束带与不锈钢扣具／3 组 D 型环、不锈钢脚蹼弹簧后跟带与套鞋领口、右肩排气拉绳红球／后腰卷收式橘色象拔＋铝合金线轮／右手腕指北针、凯夫拉护膝／左小腿钛合金割线刀鞘／低容积面镜框鼻袋；第三人称潜水员支持即时手势动作（OK／残压／上下／警戒）并动态联动 SPG 残压表发光色彩（蓝→黄→红脉冲）与 OLED 电脑表夜潜亮度',
    '完成全 App 5 语系深度本地化（第 12 项完成）：新增 worldMapI18n.ts 覆盖全部 51 国与 207+ 潜点之名称／季节／海域／特色翻译，新增 shopGearI18n.ts 翻译全部商店装备与动态能力标签，补齐全部 19 个内置 3D 潜点之日／英／法／简中翻译与残留系统提示',
  ],
  ja: [
    'v10.8.0（5/20〜10/20回目マイルストーン）：ダイバー装備を徹底精修——タンクカムバンド＆Dリング、ステンレス製フィンスプリング＆ブーツカフ、右肩ダンプコード／腰部ロールDSMB＆スプール／右手首コンパス、ケブラー膝パッド／ふくらはぎラインカッター／低容積マスクフレーム。3人称ダイバーがハンドシグナル（OK・残圧・浮上/潜降・注目）にリアルタイム連動し、SPG残圧計発光色（青→黄→赤点滅）とOLED輝度が変化',
    '全アプリ5言語ローカライズ完了（項目12）：51ヶ国・207+ポイント対応の worldMapI18n.ts、全ショップ機材＆能力バッジ対応の shopGearI18n.ts、全内蔵3Dポイントの日英仏簡中翻訳および通知メッセージを刷新',
  ],
  en: [
    'v10.8.0 (Updates 5/20–10/20 Milestone): Full bone-parented diver kit upgrade — twin tank cam-bands, stainless buckles & 3 D-rings, steel fin spring straps & bootie cuffs, BCD pull-dump cord, rolled orange DSMB + finger spool, right-wrist compass, Kevlar knee pads, inner-calf titanium line-cutter, low-volume mask frame & nose pocket; interactive 3P hand-signal gestures + live SPG emissive color (cyan→amber→pulsing red) & OLED brightness',
    'Completed full 5-language localization sweep (Item 12): added worldMapI18n.ts for all 51 countries & 207+ dive sites, shopGearI18n.ts for every gear shop item & stat badge, complete EN/FR/JA/zh-CN translations for all built-in 3D dive sites, and localized remaining app/APK update toasts',
  ],
  fr: [
    'v10.8.0 (Jalon MàJ 5/20–10/20) : Équipement plongeur anatomique complet — sangles de bouteille, boucles inox & 3 anneaux D, ressorts de palmes & bottillons, purge rapide BCD, parachute DSMB enroulé + spool, compas poignet, genouillères Kevlar, coupe-fil titane, cadre de masque ; gestes de signes 3P interactifs + éclairage mano SPG en direct (cyan→ambre→rouge pulsant) et OLED',
    'Localisation complète en 5 langues terminée (point 12) : worldMapI18n.ts pour les 51 pays et 207+ sites, shopGearI18n.ts pour toute la boutique et les badges de stats, traductions complètes des sites 3D intégrés et alertes de mise à jour APK',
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
