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
  'v6.5.0 擬真男女潛水員進化 Round 8（超清雙片低鐵光學面鏡、流線型 Apeks/Scubapro 二級頭、防寒衣織紋凹凸＆GUE 轉向不對稱蛙踢）：全面替換為完全內嵌雙片超清低鐵鏡片與眼神光瞳孔，升級鍍鉻外圈與弧形排氣閥二級頭、霧面絲絨濕髮質感、Neoprene 織紋法線凹凸、右手潛水指北針與男性小腿潛水刀',
  '蛙踢生物力學再進化（diverAnimationEngine.ts）：實作 GUE 改良蛙踢轉向不對稱腳法（轉彎時外側腳加大推水、內側腳內收軸轉），搭配脊椎自然壓彎側傾、頭部水平補償與女性馬尾推水衝量飄動',
];

const changelogByLang = {
  'zh-TW': changelog,
  'zh-CN': [
    'v6.5.0 拟真男女潜水员进化 Round 8（超清双片低铁光学面镜、流线型 Apeks/Scubapro 二级头、防寒衣织纹凹凸＆GUE 转向不对称蛙踢）：全面替换为完全内嵌双片超清低铁镜片与眼神光瞳孔，升级镀铬外圈与弧形排气阀二级头、雾面丝绒湿发质感、Neoprene 织纹法线凹凸、右手潜水指北针与男性小腿潜水刀',
    '蛙踢生物力学再进化（diverAnimationEngine.ts）：实作 GUE 改良蛙踢转向不对称脚法（转弯时外侧脚加大推水、内侧脚内收轴转），搭配脊椎自然压弯侧倾、头部水平补偿与女性马尾推水冲量飘动',
  ],
  ja: [
    'v6.5.0 リアル男女ダイバー進化 Round 8（超クリア二眼低鉄マスク、流線型レギュレーター、ネオプレン織柄バンプ＆GUE旋回フロッグキック）：瞳キャッチライトが鮮明に見える二眼低鉄レンズ、クロームベゼル＆曲線排気ティー、右手コンパス・男性ふくらはぎダイブナイフを実装',
    'バイオメカニクス刷新：旋回時に外足が大きく蹴り内足が軸となるGUE改良フロッグターン、体幹バンク＆頭部水平補正、ポニーテール推力スウェイを追加',
  ],
  en: [
    'v6.5.0 Photorealistic Male & Female Divers Round 8 (Twin-Pane Low-Iron Mask Glass, Ergonomic Swept Exhaust Regulator, Neoprene Bump Relief & GUE Frog-Turn Physics): flush twin-pane optical lenses revealing expressive eyes with corneal catchlights, chrome-bezel 2nd-stage regulator with curved exhaust tee, woven neoprene bump shading, right-wrist compass & male inner-calf dive knife',
    'Upgraded Frog Kick biomechanics (diverAnimationEngine.ts): asymmetric GUE modified frog-turn footwork (wider outside sweep, tucked inside pivot), subtle torso banking into turns, horizon head counter-leveling & power-stroke ponytail flow',
  ],
  fr: [
    'v6.5.0 Plongeurs Homme/Femme Round 8 (verre double clair, détendeur profilé, relief néoprène & virage grenouille GUE) : lentilles encastrées ultra-claires avec éclat cornéen, détendeur à collerette chrome et déflecteur courbé, boussole au poignet droit et couteau de plongée',
    'Biomécanique de palmage améliorée : battement asymétrique GUE en virage, inclinaison fluide du buste et stabilisation de la tête',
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
