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
  'v12.7.0（AAA 級寫實潛水員全面重塑 — Blender 5.3 v13c）：依據參考圖重新打造全部 12 款男女潛水員模型，內嵌 8 張程序化 PBR／儀表貼圖（雙色消光防寒衣與車縫線、1000D Cordura 尼龍編織、舊化拉絲鋁合金 AL80 氣瓶、類毛孔膚質、濕髮紋理、0–300 bar 類比 SPG 錶盤、OLED 電腦錶介面與指北針玫瑰）',
  '升級寫實立體分層濕髮與女性馬尾（清晰越過氣瓶閥門不穿模）、低容積切角雙鏡片面鏡與三角形鼻袋、包覆式 Cordura BCD 背心＋扁平織帶與快拆扣、真實 22 環波紋 LPI 充氣管（紅灰按鍵）、胸前黃色備用二級頭與備用電筒、左腰 SPG、左腕雙錶組、右大腿綁帶工具袋、左小腿潛水刀、黑色潛水手套、三段式護膝與分流導溝蛙鞋；同步移除 DiveSceneCanvas 內 375 行重複粗製 Three.js 配件方塊並直接綁定 GLB 節點',
];

const changelogByLang = {
  'zh-TW': changelog,
  'zh-CN': [
    'v12.7.0（AAA 级写实潜水员全面重塑 — Blender 5.3 v13c）：依据参考图重新打造全部 12 款男女潜水员模型，内嵌 8 张程序化 PBR／仪表贴图（双色消光防寒衣与车缝线、1000D Cordura 尼龙编织、旧化拉丝铝合金 AL80 气瓶、类毛孔肤质、湿发纹理、0–300 bar 模拟 SPG 表盘、OLED 电脑表界面与指南针玫瑰）',
    '升级写实立体分层湿发与女性马尾（清晰越过气瓶阀门不穿模）、低容积切角双镜片面镜与三角形鼻袋、包覆式 Cordura BCD 背心＋扁平织带与快拆扣、真实 22 环波纹 LPI 充气管（红灰按键）、胸前黄色备用二级头与备用手电、左腰 SPG、左腕双表组、右大腿绑带工具袋、左小腿潜水刀、黑色潜水手套、三段式护膝与分流导沟脚蹼；同步移除 DiveSceneCanvas 内 375 行重复粗制 Three.js 配件方块并直接绑定 GLB 节点',
  ],
  ja: [
    'v12.7.0（AAAリアルダイバー全面刷新 — Blender 5.3 v13c）：参照画像に基づき全12種の男女ダイバーモデルを再構築。8種のPBR／計器テクスチャ（2トーン消光ウェットスーツ＆ステッチ、1000D Corduraナイロン、エイジングAL80アルミタンク、肌・濡れ髪バンプ、0–300 bar SPG文字盤、OLEDコンピューター、コンパスローズ）を内蔵',
    '立体レイヤー濡れ髪＆バルブを避けて美しく流れる女性ポニーテール、ローボリューム角型2眼マスク＆三角ノーズポケット、密着型Cordura BCDベスト＆フラットハーネス、22山蛇腹インフレーターホース（赤灰ボタン）、右胸オクトパス＆バックアップライト、左腰SPG、左腕デュアル計器、右太ももホルスター、左ふくらはぎナイフ、黒ダイビンググローブ、3分割ニーパッド、チャネルフィンを搭載。重複していた375行のThree.js簡易パーツを削除しGLBノードへ直結',
  ],
  en: [
    'v12.7.0 (AAA Photorealistic Diver Overhaul — Blender 5.3 v13c): Rebuilt all 12 male & female diver GLBs from reference turnarounds with 8 embedded procedural PBR/dial textures (two-tone matte neoprene with flatlock seams, 1000D Cordura weave, weathered brushed AL80 aluminum tank, pore-textured skin, wet hair bump, 0–300 bar analog SPG dial, digital dive computer LCD, and compass rose)',
    'Added layered sculpted wet hair locks & valve-clearing female ponytails, angular low-volume dual-lens mask with sculpted triangular nose pocket, contoured Cordura BCD vest with flat webbing & quick-release buckles, real 22-ridge corrugated LPI hose, tucked right-chest yellow octopus & backup torch, flush left-hip SPG, left-wrist dual Computer+Compass stack, right-thigh strapped holster, left-calf dive knife, black neoprene gloves, 3-segment Kevlar knee pads, and split-channel vented fins. Removed 375 lines of duplicate crude Three.js gear primitives and bound live telemetry directly to sculpted Blender GLB nodes',
  ],
  fr: [
    'v12.7.0 (Refonte Plongeur AAA Photorealiste — Blender 5.3 v13c) : Reconstruction des 12 modèles hommes & femmes selon les vues de référence avec 8 textures PBR/cadrans intégrées (néoprène mat bicolore à coutures plates, Cordura 1000D, bloc alu AL80 brossé vieilli, peau texturée, cheveux mouillés, manomètre SPG 0–300 bar, ordinateur OLED et compas)',
    'Mèches de cheveux mouillés superposées & queue-de-cheval féminine dégageant la robinetterie, masque bi-verre angulaire bas volume, gilet Cordura profilé avec sangles plates et boucles rapides, tuyau annelé 22 crans (boutons rouge/gris), octopus jaune et lampe de secours à droite, SPG hanche gauche, double instrument poignet gauche, holster cuisse droite, couteau mollet gauche, gants néoprène noirs, genouillères 3 segments et palmes ventilées. Suppression de 375 lignes de primitives Three.js redondantes',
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
