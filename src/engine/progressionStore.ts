import { CylinderType, SuitType } from '../types/dive';

const PROGRESSION_KEY = 'polarbear_progression_v1';
const GHOST_REPLAY_KEY = 'polarbear_ghost_replay_v1';

export type CameraLensType = 'standard' | 'macro' | 'wide' | 'dual-strobe';

export interface PlayerProgression {
  diveCoins: number;
  unlockedLenses: CameraLensType[];
  equippedLens: CameraLensType;
  unlockedGear?: string[];
  equippedGear?: string[];
  wetsuitColorHex: string;
  finColorHex: string;
  bestDepthM: number;
  bestScore: number;
  bestSacLMin: number | null;
  examsPassed: string[];
  trashCollectedTotal: number;
}

export interface LoadoutPreset {
  id: string;
  label: string;
  suitId: SuitType;
  cylinderId: CylinderType;
  ballastKg: number;
}

export const LOADOUT_PRESETS: LoadoutPreset[] = [
  { id: 'tropical', label: '🏝️ 休閒熱帶裝', suitId: 'wetsuit-3mm', cylinderId: 'al80', ballastKg: 3.0 },
  { id: 'drift', label: '🦈 強流深潛裝', suitId: 'wetsuit-5mm', cylinderId: 'steel-hp100', ballastKg: 5.0 },
  { id: 'cold', label: '🧊 寒帶乾衣裝', suitId: 'drysuit', cylinderId: 'steel-hp100', ballastKg: 7.0 },
];

export const LENS_CATALOG: {
  id: CameraLensType;
  name: string;
  cost: number;
  bonusDesc: string;
}[] = [
  { id: 'standard', name: '標準水中鏡頭', cost: 0, bonusDesc: '均衡對焦與標準得分' },
  { id: 'macro', name: '微距鏡 (+50% 稀有小生物)', cost: 250, bonusDesc: '近距海蛞蝓/小丑魚 +50% 分' },
  { id: 'wide', name: '廣角鏡 (+40% 大物/魚群)', cost: 400, bonusDesc: '鯊魚/海龜/魚球距離容許更廣' },
  { id: 'dual-strobe', name: '雙外接閃燈 (抗濁水)', cost: 600, bonusDesc: '低能見度無需開手電筒也能補光' },
];

export interface GearShopProduct {
  id: string;
  name: string;
  category: string;
  cost: number;
  desc: string;
  icon: string;
}

export const GEAR_SHOP_CATALOG: GearShopProduct[] = [
  // 1. 電腦錶 (8)
  { id: 'dive-computer-oled', name: 'OLED 彩色潛水電腦錶', category: '電腦錶', cost: 450, desc: 'NDL 時間裕度 +15% 與高對比水下讀數', icon: '⌚' },
  { id: 'dive-computer-ai', name: '無線氣壓整合電腦錶', category: '電腦錶', cost: 680, desc: '即時殘壓連動估算，耗氣節省 5%', icon: '⌚' },
  { id: 'dive-computer-tec', name: '三氣體技術潛水電腦錶', category: '電腦錶', cost: 820, desc: 'Bühlmann 進階減壓演算，NDL +20%', icon: '⌚' },
  { id: 'wrist-timer-pro', name: '300m 機械深潛計時錶', category: '電腦錶', cost: 340, desc: '經典旋轉錶圈備援計時', icon: '⏱️' },
  { id: 'hud-mask-display', name: 'HUD 抬頭顯示潛水電腦', category: '電腦錶', cost: 950, desc: '面鏡邊緣投影深度與安全提醒', icon: '🥽' },
  { id: 'digital-depth-gauge', name: '電子深度計 (Bottom Timer)', category: '電腦錶', cost: 210, desc: '精準顯示上升速率與平均深度', icon: '📟' },
  { id: 'nitrox-analyzer', name: '隨身氧氣濃度分析儀', category: '電腦錶', cost: 290, desc: '高氧潛水氣瓶檢驗標準裝備', icon: '🧪' },
  { id: 'compass-pod-console', name: '雙錶組殘壓指北針總成', category: '電腦錶', cost: 260, desc: '清楚判讀殘壓與水下方位', icon: '🧭' },

  // 2. 蛙鞋 (9)
  { id: 'carbon-fins', name: '高階碳纖維長蛙鞋', category: '蛙鞋', cost: 520, desc: '提升推進效率，游速 +15%', icon: '🦶' },
  { id: 'jet-fins-rubber', name: '經典橡膠噴射蛙鞋 (Jet Fin)', category: '蛙鞋', cost: 380, desc: '強流蛙踢穩定性極佳，省氣 +6%', icon: '🦶' },
  { id: 'split-fins-pro', name: '雙翼分岔省力蛙鞋', category: '蛙鞋', cost: 410, desc: '自由式踢腿輕鬆省力，游速 +10%', icon: '🦶' },
  { id: 'spring-strap-fins', name: '不鏽鋼彈簧帶技術蛙鞋', category: '蛙鞋', cost: 330, desc: '穿脫迅速且踢水回饋精準', icon: '🦶' },
  { id: 'travel-light-fins', name: '輕量化旅行短蛙鞋', category: '蛙鞋', cost: 220, desc: '靈活轉向，適合珊瑚礁拍攝', icon: '🦶' },
  { id: 'freedive-blade-fins', name: '玻纖流線長蹼面蛙鞋', category: '蛙鞋', cost: 460, desc: '長距離巡航推進力 +14%', icon: '🦶' },
  { id: 'rk3-hd-fins', name: '高密度負浮力硬蛙鞋', category: '蛙鞋', cost: 390, desc: '乾衣潛水壓腳神器，維持水平 Trim', icon: '🦶' },
  { id: 'neon-coral-fins', name: '高能見度珊瑚粉蛙鞋', category: '蛙鞋', cost: 250, desc: '潛伴遠距一眼辨識你的踢水軌跡', icon: '🦶' },
  { id: 'titanium-fin-springs', name: '鈦合金蛙鞋彈簧後跟帶', category: '蛙鞋', cost: 160, desc: '抗海蝕不斷裂，微調服貼度', icon: '🦶' },

  // 3. 防寒衣/乾衣 (9)
  { id: 'thermal-vest-2mm', name: '2mm 鈦塗層保暖背心', category: '防寒衣/乾衣', cost: 240, desc: '水溫下限容忍度延伸 3°C', icon: '🦺' },
  { id: 'hooded-vest-5mm', name: '5mm 連帽防寒頭套背心', category: '防寒衣/乾衣', cost: 320, desc: '減少頭部散熱，保暖度提升 4°C', icon: '🧥' },
  { id: 'dry-gloves', name: '5mm 凱夫拉防寒手套', category: '防寒衣/乾衣', cost: 240, desc: '寒帶與沉船潛水保暖防刮 (+3°C)', icon: '🧤' },
  { id: 'drysuit-undergarment', name: '400g 抓絨乾衣內襯保暖衣', category: '防寒衣/乾衣', cost: 540, desc: '極地冰水潛水必備，耐寒 +6°C', icon: '🧥' },
  { id: 'titanium-rashguard', name: 'UPF50+ 防曬長袖水母衣', category: '防寒衣/乾衣', cost: 180, desc: '熱帶穿脫防寒衣潤滑且防海葵螫傷', icon: '👕' },
  { id: 'neoprene-boots-5mm', name: '5mm 硬底防滑潛水套鞋', category: '防寒衣/乾衣', cost: 200, desc: '岸潛踩礁石穩固防滑', icon: '🥾' },
  { id: 'drysuit-neck-seal', name: '矽膠快拆乾衣頸封', category: '防寒衣/乾衣', cost: 270, desc: '密封性佳、穿戴舒適不勒脖', icon: '⭕' },
  { id: 'heated-undervest', name: '電池式碳纖加熱保暖背心', category: '防寒衣/乾衣', cost: 760, desc: '冰海深潛主動發熱維持核心體溫', icon: '🔥' },
  { id: 'camo-wetsuit-skin', name: '迷彩狩獵彈性防寒皮', category: '防寒衣/乾衣', cost: 430, desc: '貼近自然礁石色調，較不易驚擾魚群', icon: '🤿' },

  // 4. 照明/攝影 (10)
  { id: 'backup-torch', name: '1500 流明高演色備用電筒', category: '照明/攝影', cost: 380, desc: '手電筒續航與電力效率 +30%', icon: '🔦' },
  { id: 'canister-light', name: '洞穴潛水腰掛式主燈組', category: '照明/攝影', cost: 720, desc: '手電筒電量消耗減少 40%', icon: '💡' },
  { id: 'video-light-5000', name: '5000 流明 CRI96 攝影補光燈', category: '照明/攝影', cost: 640, desc: '拍照得分 +15%，還原真實鮮豔色彩', icon: '📸' },
  { id: 'uv-fluoro-light', name: 'UV 藍紫螢光夜潛手電筒', category: '照明/攝影', cost: 490, desc: '激發珊瑚蟲與海葵夢幻生物螢光', icon: '🟣' },
  { id: 'camera-tray-arms', name: '碳纖維雙臂水下攝影燈架', category: '照明/攝影', cost: 360, desc: '穩定手持水下構圖與防手震', icon: '📷' },
  { id: 'red-clip-filter', name: '55mm 快拆物理濾紅鏡片', category: '照明/攝影', cost: 230, desc: '中層水自動補足紅色波長', icon: '🔴' },
  { id: 'macro-diopter-10', name: '+10 微距放大濕式鏡片', category: '照明/攝影', cost: 420, desc: '海蛞蝓與豆丁海馬拍攝分數額外 +20%', icon: '🔬' },
  { id: 'dome-port-6in', name: '6 吋半圓球廣角防水罩', category: '照明/攝影', cost: 580, desc: '消除水下折射畸變，大物攝影加分', icon: '🌐' },
  { id: 'beacon-strobe-mini', name: '夜潛氣瓶閃光定位信號燈', category: '照明/攝影', cost: 170, desc: '讓潛伴在黑暗中隨時掌握你的位置', icon: '🚨' },
  { id: 'anti-fog-gel', name: '長效面鏡防霧凝膠', category: '照明/攝影', cost: 90, desc: '全程保持面鏡清晰視野', icon: '💧' },

  // 5. 安全/導航 (10)
  { id: 'pro-dsmb', name: '高能見度 1.8m 象拔浮力帶', category: '安全/導航', cost: 220, desc: '安全停留與水面標記得分加成', icon: '🟠' },
  { id: 'finger-spool-30m', name: '30m 鋁合金手指輪線軸', category: '安全/導航', cost: 190, desc: '施放浮力帶與洞穴導引必備', icon: '🧵' },
  { id: 'reef-hook', name: '不鏽鋼雙頭流鉤', category: '安全/導航', cost: 260, desc: '強流地形穩固停泊，得分 +10%', icon: '🪝' },
  { id: 'titanium-knife', name: '鈦合金防鏽潛水刀', category: '安全/導航', cost: 280, desc: '清除纏繞漁網與海洋垃圾額外加分', icon: '🔪' },
  { id: 'wrist-compass', name: '夜光充油指北針', category: '安全/導航', cost: 190, desc: '精準水下導航，輕鬆游回下水點', icon: '🧭' },
  { id: 'tank-shaker', name: '磁吸式水下鋁合金叮叮棒', category: '安全/導航', cost: 150, desc: '發現大物時立即搖響通知潛伴', icon: '🔔' },
  { id: 'slate-pencil', name: '夜光水下書寫手寫板', category: '安全/導航', cost: 130, desc: '水下溝通魚種名稱與殘壓數據', icon: '📝' },
  { id: 'surface-whistle', name: '高分貝水面求救哨＋氣笛', category: '安全/導航', cost: 180, desc: '出水後在海浪中呼叫潛水船', icon: '📢' },
  { id: 'cave-line-arrows', name: '洞穴潛水螢光方向箭頭標記', category: '安全/導航', cost: 210, desc: '青洞與海蝕洞進出導引安全指標', icon: '➡️' },
  { id: 'rescue-pocket-mask', name: '救援潛水單向閥急救面罩', category: '安全/導航', cost: 250, desc: '救援潛水模式水面人工呼吸專業配備', icon: '🩺' },

  // 6. 呼吸/配重 (10)
  { id: 'balanced-reg-pro', name: '冷水平衡式鈦合金調節器', category: '呼吸/配重', cost: 690, desc: '呼吸阻力極低，耗氣率降低 8%', icon: '💨' },
  { id: 'long-hose-2m', name: '2.1m 技術潛水長喉二級頭', category: '呼吸/配重', cost: 340, desc: '共生氣源共用標準長喉配置', icon: '➰' },
  { id: 'swivel-regulator', name: '360° 萬向旋轉二級頭轉接頭', category: '呼吸/配重', cost: 195, desc: '轉頭觀景不拉扯咬嘴', icon: '🔄' },
  { id: 'custom-mouthpiece', name: '熱塑型客製齒模咬嘴', category: '呼吸/配重', cost: 140, desc: '長時間潛水下顎不酸痛', icon: '😬' },
  { id: 'backplate-wing-ss', name: '不鏽鋼背板與環形側掛氣囊', category: '呼吸/配重', cost: 750, desc: '極致水平 Trim 姿態與減少水中阻力', icon: '🎒' },
  { id: 'trim-weight-pockets', name: '氣瓶綁帶 1kg 微調配重袋', category: '呼吸/配重', cost: 180, desc: '調整重心平衡，維持完美水平配平', icon: '⚖️' },
  { id: 'soft-mesh-weights', name: '鉛砂軟式配重袋 (防刮傷)', category: '呼吸/配重', cost: 200, desc: '貼合腰線不壓迫髖骨', icon: '🪨' },
  { id: 'double-ender-bolt', name: '不鏽鋼雙頭鉤一組 (4入)', category: '呼吸/配重', cost: 120, desc: '固定殘壓錶、備用燈與相機不垂墜', icon: '🔗' },
  { id: 'tank-banger-band', name: '矽膠氣瓶固定防滑束帶', category: '呼吸/配重', cost: 110, desc: '防止氣瓶滑動影響 Trim 重心', icon: '🎗️' },
  { id: 'dpv-quick-tow', name: '水推車快拆拖曳牽引繩組', category: '呼吸/配重', cost: 280, desc: '搭配水推進器省力巡航必備', icon: '🚤' },
];

export interface EquippedGearBonuses {
  speedMult: number;
  sacMult: number;
  ndlMult: number;
  batteryDrainMult: number;
  coldResistC: number;
  scoreMult: number;
}

export function computeGearBonuses(prog?: PlayerProgression): EquippedGearBonuses {
  const eq = new Set(prog?.equippedGear || prog?.unlockedGear || []);
  let speedMult = 1.0;
  let sacMult = 1.0;
  let ndlMult = 1.0;
  let batteryDrainMult = 1.0;
  let coldResistC = 0;
  let scoreMult = 1.0;

  if (eq.has('carbon-fins')) speedMult += 0.15;
  if (eq.has('freedive-blade-fins')) speedMult += 0.14;
  if (eq.has('split-fins-pro')) speedMult += 0.1;
  if (eq.has('balanced-reg-pro')) sacMult -= 0.08;
  if (eq.has('jet-fins-rubber')) sacMult -= 0.06;
  if (eq.has('dive-computer-ai')) sacMult -= 0.05;
  if (eq.has('dive-computer-oled')) ndlMult += 0.15;
  if (eq.has('dive-computer-tec')) ndlMult += 0.2;
  if (eq.has('canister-light')) batteryDrainMult *= 0.6;
  if (eq.has('backup-torch')) batteryDrainMult *= 0.7;
  if (eq.has('thermal-vest-2mm')) coldResistC += 3;
  if (eq.has('hooded-vest-5mm')) coldResistC += 4;
  if (eq.has('dry-gloves')) coldResistC += 3;
  if (eq.has('drysuit-undergarment')) coldResistC += 6;
  if (eq.has('heated-undervest')) coldResistC += 7;
  if (eq.has('video-light-5000')) scoreMult += 0.15;
  if (eq.has('macro-diopter-10')) scoreMult += 0.12;
  if (eq.has('reef-hook')) scoreMult += 0.1;

  return {
    speedMult,
    sacMult: Math.max(0.7, sacMult),
    ndlMult,
    batteryDrainMult: Math.max(0.4, batteryDrainMult),
    coldResistC,
    scoreMult,
  };
}

export function loadProgression(): PlayerProgression {
  try {
    const raw = localStorage.getItem(PROGRESSION_KEY);
    if (raw) {
      return {
        diveCoins: 300,
        unlockedLenses: ['standard'],
        equippedLens: 'standard',
        wetsuitColorHex: '#0f172a',
        finColorHex: '#facc15',
        bestDepthM: 0,
        bestScore: 0,
        bestSacLMin: null,
        examsPassed: [],
        trashCollectedTotal: 0,
        ...JSON.parse(raw),
      };
    }
  } catch {
    // ignore
  }
  return {
    diveCoins: 300,
    unlockedLenses: ['standard'],
    equippedLens: 'standard',
    wetsuitColorHex: '#0f172a',
    finColorHex: '#facc15',
    bestDepthM: 0,
    bestScore: 0,
    bestSacLMin: null,
    examsPassed: [],
    trashCollectedTotal: 0,
  };
}

export function saveProgression(next: PlayerProgression): void {
  try {
    localStorage.setItem(PROGRESSION_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
}

export interface GhostKeyframe {
  t: number;
  x: number;
  y: number;
  z: number;
  yaw: number;
}

export function saveGhostReplay(frames: GhostKeyframe[]): void {
  try {
    if (frames.length > 5) {
      localStorage.setItem(GHOST_REPLAY_KEY, JSON.stringify(frames.slice(0, 240)));
    }
  } catch {
    // ignore
  }
}

export function loadGhostReplay(): GhostKeyframe[] {
  try {
    const raw = localStorage.getItem(GHOST_REPLAY_KEY);
    return raw ? (JSON.parse(raw) as GhostKeyframe[]) : [];
  } catch {
    return [];
  }
}
