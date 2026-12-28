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
  'v12.6.0（5 輪連續循環進化：乾衣連動 BCD＋較重配重＋全魚種朝向修正＋真實海圖剖面＋百科實拍圖鑑＋潛水員細節升級）：乾衣模式胸口充氣與左手洩壓同步連動 BCD 充排氣與氣量表；乾衣浮力與建議配重依真實三層布＋400g 保暖內衣校正（約 10–12 kg），寒帶乾衣預設改為 11.0 kg',
  '完成 10 款海洋生物 GLB 骨骼軸向與游動方向稽核，修正神仙魚／獅子魚 180° 倒游、蝶魚／鬼蝠魟／雙髻鯊／灰礁鯊 90° 橫游及群游魚群轉向；世界潛水地圖導入帛琉藍角、西巴丹、貝里斯大藍洞、紅海拉斯穆罕默德、馬爾地夫鬼蝠魟清潔站、達爾文柱、安潔莉塔天然井、沖繩青洞、四王群島、史費拉裂縫、楚克與台灣知名潛點真實海床剖面；水中百科串接 127 張實拍維基物種代表圖（含離線備援）；強化乾衣乳膠頸／腕封口、Si-Tech 胸口充氣與肩部排氣閥動畫及面鏡鍍膜反光',
];

const changelogByLang = {
  'zh-TW': changelog,
  'zh-CN': [
    'v12.6.0（5 轮连续循环进化：干衣联动 BCD＋较重配重＋全鱼种朝向修复＋真实海图剖面＋百科实拍图鉴＋潜水员细节升级）：干衣模式胸口充气与左手泄压同步联动 BCD 充排气与气量表；干衣浮力与建议配重依真实三层布＋400g 保暖内衣校正（约 10–12 kg），寒带干衣预设改为 11.0 kg',
    '完成 10 款海洋生物 GLB 骨骼轴向与游动方向稽核，修复神仙鱼／狮子鱼 180° 倒游、蝶鱼／鬼蝠鲼／双髻鲨／灰礁鲨 90° 横游及群游鱼群转向；世界潜水地图导入帕劳蓝角、诗巴丹、伯利兹大蓝洞、红海拉斯穆罕默德、马尔代夫鬼蝠鲼清洁站、达尔文柱、安洁莉塔天然井、冲绳青洞、四王群岛、史费拉裂缝、楚克与台湾知名潜点真实海床剖面；水中百科串接 127 张实拍维基物种代表图（含离线备援）；强化干衣乳胶颈／腕封口、Si-Tech 胸口充气与肩部排气阀动画及面镜镀膜反光',
  ],
  ja: [
    'v12.6.0（5サイクル連続進化：ドライスーツBCD連動・適正ウェイト増量・全魚種遊泳方向修正・実データ海底断面・実写図鑑127種・ダイバー造形強化）：ドライスーツの胸部給気／左腕排気をBCDエア量およびゲージと完全連動。ドライスーツ浮力・推奨ウェイトを現実の400gインナー仕様（約10〜12kg）へ適正化し寒冷地プリセットを11.0kgに更新',
    '全10種の海洋生物GLBボーン軸監査を実施し、エンゼル／ミノカサゴの逆泳、チョウチョウウオ／マンタ／ハンマーヘッド／リーフシャークの横泳、群泳魚の旋回向きを修正。パラオ・ブルーコーナー、シパダン、グレートブルーホール、ラスモハメド、マンタポイント、ダーウィン柱、セノーテ・アンヘリータ、沖縄青の洞窟、ラジャアンパット、シルフラ、チューク等の実測海底プロファイルを反映。図鑑へ127種の検証済み実写写真（オフラインフォールバック付き）とドライスーツのラテックスシール・バルブ操作アニメ・マスク反射を実装',
  ],
  en: [
    'v12.6.0 (5-Cycle Evolution: Drysuit-BCD Coupling + Heavier Ballast + All-Species Head Alignment + Real Bathymetry + 127 Real Encyclopedia Photos + Diver Detail Upgrade): Drysuit chest inflate and arm dump now couple directly into BCD air volume/gauge without double-counting lift; realistic trilaminate+400g fleece drysuit buoyancy & recommended ballast (~10–12 kg), cold preset updated to 11.0 kg',
    'Audited all 10 marine GLB skeletons & vertices via GLTF scene-graph transforms: fixed 180° backwards swimming on angelfish/lionfish, 90° sideways swimming on butterflyfish/manta/hammerhead/reef shark, plus schooling loop & passing school velocity yaw. Added curated real dive-site bathymetry profiles (Palau Blue Corner, Sipadan, Great Blue Hole, Ras Mohammed, Manta Point, Darwin Pillars, Cenote Angelita, Okinawa Blue Cave, Cape Kri, Silfra, Chuuk, Taiwan). Wired 127 verified Wikipedia species lead photos with offline fallback, drysuit latex neck/wrist seals, animated Si-Tech chest/shoulder valves, wetsuit shoulder piping, and iridescent mask-lens optics',
  ],
  fr: [
    'v12.6.0 (Évolution 5 cycles : Couplage étanche-BCD + Lest réaliste + Orientation poissons + Bathymétrie réelle + 127 photos encyclopédie + Détails plongeur) : Le gonflage torse et la purge bras en combinaison étanche pilotent désormais aussi le volume/jauge du gilet BCD ; flottabilité et lest étanche calibrés (~10–12 kg), préréglage eau froide passé à 11,0 kg',
    'Audit complet des axes de 10 GLB marins : correction des nages inversées (poisson-ange/rascasse volante) et latérales (papillon/manta/marteau/requin de récif) ainsi que du lacet des bancs de poissons. Profils bathymétriques réels (Palau Blue Corner, Sipadan, Great Blue Hole, Ras Mohammed, Manta Point, Darwin, Cenote Angelita, Grotte Bleue Okinawa, Cape Kri, Silfra, Chuuk, Taïwan). 127 photos d’espèces vérifiées avec repli hors ligne, manchons latex, valves thoracique/épaule animées et reflets iridescents du masque',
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
