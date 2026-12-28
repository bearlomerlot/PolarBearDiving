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
  'v11.8.0（20/20 輪潛水員擬真終極里程碑圓滿完成！）：完成第 11/20–20/20 輪細節——防寒衣雙針鎖縫車線 PBR 紋理與背拉鍊領封、Glideskin 手腕封口／調節器排氣口鬍鬚與 360° 旋轉接頭、可隨 BCD 氣量即時膨脹的環形氣囊 (Donut Wing) 與氣瓶底靴／水檢頸環、316L 不鏽鋼背板脊椎與雙蝶翼螺絲、蛙鞋側翼導流肋條',
  '乾衣充排氣閥／腰掛主燈電池罐／流鉤／手寫板與商店裝備即時連動；開啟潛水員肩背動態水波焦散與面鏡高透折射玻璃；新增 LPI 充排氣伸手動作、捏鼻耳壓平衡手勢 (Valsalva)、AI 潛伴即時手勢回覆、LPI 排氣口精準氣泡流與隨深度色溫漸層的電影級三點光影',
];

const changelogByLang = {
  'zh-TW': changelog,
  'zh-CN': [
    'v11.8.0（20/20 轮潜水员拟真终极里程碑圆满完成！）：完成第 11/20–20/20 轮细节——防寒衣双针锁缝车线 PBR 纹理与背拉链领封、Glideskin 手腕封口／调节器排气口胡须与 360° 旋转接头、可随 BCD 气量实时膨胀的环形气囊 (Donut Wing) 与气瓶底靴／水检颈环、316L 不锈钢背板脊椎与双蝶翼螺丝、脚蹼侧翼导流肋条',
    '干衣充排气阀／腰挂主灯电池罐／流钩／手写板与商店装备实时联动；开启潜水员肩背动态水波焦散与面镜高透折射玻璃；新增 LPI 充排气伸手动作、捏鼻耳压平衡手势 (Valsalva)、AI 潜伴即时手势回复、LPI 排气口精准气泡流与随深度色温渐变的电影级三点光影',
  ],
  ja: [
    'v11.8.0（全20回ダイバーリアリズム進化・完結マイルストーン！）：11/20〜20/20回目——ネオプレン双針ステッチPBR＆バックジップ、リストシール＆レギュ排気T字／360°スイベル、浮力連動ドーナツウイング＆タンクブーツ、316Lステンレスバックプレート、フィンサイドレールリブを実装',
    'ドライスーツバルブ／キャニスター電池／リーフフック／スレートの実装備同期、肩背の水中コースティクス投影、高透明マスクガラス、LPI操作腕動作＆耳抜き（バルサルバ）仕草、AIバディのシグナル応答、深度適応シネマティック3点ライティングを追加',
  ],
  en: [
    'v11.8.0 (20/20 Diver Photorealism Grand Finale!): Completed Rounds 11/20–20/20 — flatlock-stitched neoprene PBR, back-zip spine flap & neck seal, glideskin wrist seals, regulator exhaust whiskers & 360° swivel, live-inflating donut wing bladder, tank boot & hydro collar, 316L stainless backplate, and hydrodynamic fin side-rail ribs',
    'Synced drysuit valves & equipped shop gear (canister light, reef hook, forearm slate); enabled live caustic ripples on diver shoulders & crisp mask optics; added LPI inflator reach & Valsalva equalization gestures, responsive AI buddy signal replies, exact LPI vent bubbles, and depth-adaptive 3-point lighting',
  ],
  fr: [
    'v11.8.0 (Finale 20/20 Réalisme Plongeur !) : MàJ 11/20–20/20 — néoprène PBR à coutures plates, rabat zip dorsal et collerette, manchons poignet glideskin, moustaches d’échappement détendeur et raccord 360°, aile donut gonflable en direct, culot de bloc, plaque inox 316L et rails de palmes',
    'Synchronisation combinaison étanche et équipement boutique (canister, crochet de récif, ardoise) ; caustiques dynamiques sur les épaules, verre de masque haute clarté, gestes LPI & équilibrage Valsalva, réponses visuelles du binôme IA, bulles de purge LPI précises et éclairage adaptatif selon la profondeur',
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
