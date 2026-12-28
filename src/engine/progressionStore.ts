import { CylinderType, SuitType } from '../types/dive';

const PROGRESSION_KEY = 'polarbear_progression_v1';
const GHOST_REPLAY_KEY = 'polarbear_ghost_replay_v1';

export type CameraLensType = 'standard' | 'macro' | 'wide' | 'dual-strobe';

export type WetsuitPatternId = 'pro-panel' | 'ocean-camo' | 'manta-wave' | 'reef-topo' | 'carbon-hex';

export interface PlayerProgression {
  diveCoins: number;
  unlockedLenses: CameraLensType[];
  equippedLens: CameraLensType;
  unlockedGear?: string[];
  equippedGear?: string[];
  wetsuitColorHex: string;
  wetsuitPattern?: WetsuitPatternId;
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
  { id: 'cold', label: '🧊 寒帶乾衣裝', suitId: 'drysuit', cylinderId: 'steel-hp100', ballastKg: 11.0 },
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

export interface GearStatDelta {
  speedPct?: number;          // +swim speed %
  turnRatePct?: number;       // +turning agility %
  trimStabilityPct?: number;  // +horizontal trim stability / damping %
  sacReducePct?: number;      // -SAC air consumption %
  ndlPct?: number;            // +NDL no-deco limit %
  batterySavePct?: number;    // -flashlight battery drain %
  coldResistC?: number;       // +cold water tolerance (°C)
  scorePct?: number;          // +photo / dive score %
  maskFogResistPct?: number;  // -mask fog buildup rate %
  currentResistPct?: number;  // -current drift / push %
  fishStealthPct?: number;    // +fish approach calmness %
  trashBonusPct?: number;     // +marine trash cleanup bonus %
  instantDefog?: boolean;     // 1-tap instant mask defogging
}

export interface GearShopProduct {
  id: string;
  name: string;
  category: string;
  cost: number;
  desc: string;
  icon: string;
  statBadge: string;
  effects: GearStatDelta;
}

export const GEAR_SHOP_CATALOG: GearShopProduct[] = [
  // 1. 電腦錶 (8)
  { id: 'dive-computer-oled', name: 'OLED 彩色潛水電腦錶', category: '電腦錶', cost: 450, desc: 'NDL 時間裕度 +15% 與高對比水下讀數', icon: '⌚', statBadge: 'NDL +15% · 得分 +4%', effects: { ndlPct: 15, scorePct: 4 } },
  { id: 'dive-computer-ai', name: '無線氣壓整合電腦錶', category: '電腦錶', cost: 680, desc: '即時殘壓連動估算，耗氣節省 5%', icon: '⌚', statBadge: '省氣 +5% · NDL +6%', effects: { sacReducePct: 5, ndlPct: 6 } },
  { id: 'dive-computer-tec', name: '三氣體技術潛水電腦錶', category: '電腦錶', cost: 820, desc: 'Bühlmann 進階減壓演算，NDL +20%', icon: '⌚', statBadge: 'NDL +20% · Trim +5%', effects: { ndlPct: 20, trimStabilityPct: 5 } },
  { id: 'wrist-timer-pro', name: '300m 機械深潛計時錶', category: '電腦錶', cost: 340, desc: '經典旋轉錶圈備援計時', icon: '⏱️', statBadge: 'NDL +5% · 轉向 +4%', effects: { ndlPct: 5, turnRatePct: 4 } },
  { id: 'hud-mask-display', name: 'HUD 抬頭顯示潛水電腦', category: '電腦錶', cost: 950, desc: '面鏡邊緣投影深度與安全提醒', icon: '🥽', statBadge: '防霧 +20% · NDL +12% · Trim +8%', effects: { maskFogResistPct: 20, ndlPct: 12, trimStabilityPct: 8 } },
  { id: 'digital-depth-gauge', name: '電子深度計 (Bottom Timer)', category: '電腦錶', cost: 210, desc: '精準顯示上升速率與平均深度', icon: '📟', statBadge: 'Trim +8% · NDL +4%', effects: { trimStabilityPct: 8, ndlPct: 4 } },
  { id: 'nitrox-analyzer', name: '隨身氧氣濃度分析儀', category: '電腦錶', cost: 290, desc: '高氧潛水氣瓶檢驗標準裝備', icon: '🧪', statBadge: 'NDL +8% · 省氣 +3%', effects: { ndlPct: 8, sacReducePct: 3 } },
  { id: 'compass-pod-console', name: '雙錶組殘壓指北針總成', category: '電腦錶', cost: 260, desc: '清楚判讀殘壓與水下方位', icon: '🧭', statBadge: '抗流 +6% · Trim +5%', effects: { currentResistPct: 6, trimStabilityPct: 5 } },

  // 2. 蛙鞋 (9)
  { id: 'carbon-fins', name: '高階碳纖維長蛙鞋', category: '蛙鞋', cost: 520, desc: '提升推進效率，游速 +15%', icon: '🦶', statBadge: '游速 +15% · 轉向 +6%', effects: { speedPct: 15, turnRatePct: 6 } },
  { id: 'jet-fins-rubber', name: '經典橡膠噴射蛙鞋 (Jet Fin)', category: '蛙鞋', cost: 380, desc: '強流蛙踢穩定性極佳，省氣 +6%', icon: '🦶', statBadge: '省氣 +6% · 抗流 +12% · Trim +10%', effects: { sacReducePct: 6, currentResistPct: 12, trimStabilityPct: 10 } },
  { id: 'split-fins-pro', name: '雙翼分岔省力蛙鞋', category: '蛙鞋', cost: 410, desc: '自由式踢腿輕鬆省力，游速 +10%', icon: '🦶', statBadge: '游速 +10% · 省氣 +4%', effects: { speedPct: 10, sacReducePct: 4 } },
  { id: 'spring-strap-fins', name: '不鏽鋼彈簧帶技術蛙鞋', category: '蛙鞋', cost: 330, desc: '穿脫迅速且踢水回饋精準', icon: '🦶', statBadge: '游速 +6% · 轉向 +8%', effects: { speedPct: 6, turnRatePct: 8 } },
  { id: 'travel-light-fins', name: '輕量化旅行短蛙鞋', category: '蛙鞋', cost: 220, desc: '靈活轉向，適合珊瑚礁拍攝', icon: '🦶', statBadge: '轉向 +16% · 魚群親近 +6%', effects: { turnRatePct: 16, fishStealthPct: 6 } },
  { id: 'freedive-blade-fins', name: '玻纖流線長蹼面蛙鞋', category: '蛙鞋', cost: 460, desc: '長距離巡航推進力 +14%', icon: '🦶', statBadge: '游速 +14% · 省氣 +3%', effects: { speedPct: 14, sacReducePct: 3 } },
  { id: 'rk3-hd-fins', name: '高密度負浮力硬蛙鞋', category: '蛙鞋', cost: 390, desc: '乾衣潛水壓腳神器，維持水平 Trim', icon: '🦶', statBadge: 'Trim +18% · 抗流 +8%', effects: { trimStabilityPct: 18, currentResistPct: 8 } },
  { id: 'neon-coral-fins', name: '高能見度珊瑚粉蛙鞋', category: '蛙鞋', cost: 250, desc: '潛伴遠距一眼辨識你的踢水軌跡', icon: '🦶', statBadge: '游速 +4% · 得分 +6%', effects: { speedPct: 4, scorePct: 6 } },
  { id: 'titanium-fin-springs', name: '鈦合金蛙鞋彈簧後跟帶', category: '蛙鞋', cost: 160, desc: '抗海蝕不斷裂，微調服貼度', icon: '🦶', statBadge: '轉向 +6% · 游速 +3%', effects: { turnRatePct: 6, speedPct: 3 } },

  // 3. 防寒衣/乾衣 (9)
  { id: 'thermal-vest-2mm', name: '2mm 鈦塗層保暖背心', category: '防寒衣/乾衣', cost: 240, desc: '水溫下限容忍度延伸 3°C', icon: '🦺', statBadge: '耐寒 +3°C · 省氣 +2%', effects: { coldResistC: 3, sacReducePct: 2 } },
  { id: 'hooded-vest-5mm', name: '5mm 連帽防寒頭套背心', category: '防寒衣/乾衣', cost: 320, desc: '減少頭部散熱，保暖度提升 4°C', icon: '🧥', statBadge: '耐寒 +4°C · 省氣 +3%', effects: { coldResistC: 4, sacReducePct: 3 } },
  { id: 'dry-gloves', name: '5mm 凱夫拉防寒手套', category: '防寒衣/乾衣', cost: 240, desc: '寒帶與沉船潛水保暖防刮 (+3°C)', icon: '🧤', statBadge: '耐寒 +3°C · 撿垃圾 +15%', effects: { coldResistC: 3, trashBonusPct: 15 } },
  { id: 'drysuit-undergarment', name: '400g 抓絨乾衣內襯保暖衣', category: '防寒衣/乾衣', cost: 540, desc: '極地冰水潛水必備，耐寒 +6°C', icon: '🧥', statBadge: '耐寒 +6°C · 省氣 +4%', effects: { coldResistC: 6, sacReducePct: 4 } },
  { id: 'titanium-rashguard', name: 'UPF50+ 防曬長袖水母衣', category: '防寒衣/乾衣', cost: 180, desc: '熱帶穿脫防寒衣潤滑且防海葵螫傷', icon: '👕', statBadge: '游速 +4% · 耐寒 +1°C', effects: { speedPct: 4, coldResistC: 1 } },
  { id: 'neoprene-boots-5mm', name: '5mm 硬底防滑潛水套鞋', category: '防寒衣/乾衣', cost: 200, desc: '岸潛踩礁石穩固防滑', icon: '🥾', statBadge: 'Trim +6% · 耐寒 +2°C', effects: { trimStabilityPct: 6, coldResistC: 2 } },
  { id: 'drysuit-neck-seal', name: '矽膠快拆乾衣頸封', category: '防寒衣/乾衣', cost: 270, desc: '密封性佳、穿戴舒適不勒脖', icon: '⭕', statBadge: '耐寒 +2°C · 省氣 +4%', effects: { coldResistC: 2, sacReducePct: 4 } },
  { id: 'heated-undervest', name: '電池式碳纖加熱保暖背心', category: '防寒衣/乾衣', cost: 760, desc: '冰海深潛主動發熱維持核心體溫', icon: '🔥', statBadge: '耐寒 +7°C · 省氣 +5%', effects: { coldResistC: 7, sacReducePct: 5 } },
  { id: 'camo-wetsuit-skin', name: '迷彩狩獵彈性防寒皮', category: '防寒衣/乾衣', cost: 430, desc: '貼近自然礁石色調，較不易驚擾魚群', icon: '🤿', statBadge: '魚群親近 +25% · 游速 +3%', effects: { fishStealthPct: 25, speedPct: 3 } },

  // 4. 照明/攝影 (10)
  { id: 'backup-torch', name: '1500 流明高演色備用電筒', category: '照明/攝影', cost: 380, desc: '手電筒續航與電力效率 +30%', icon: '🔦', statBadge: '省電 +30% · 得分 +5%', effects: { batterySavePct: 30, scorePct: 5 } },
  { id: 'canister-light', name: '洞穴潛水腰掛式主燈組', category: '照明/攝影', cost: 720, desc: '手電筒電量消耗減少 40%', icon: '💡', statBadge: '省電 +40% · 得分 +8%', effects: { batterySavePct: 40, scorePct: 8 } },
  { id: 'video-light-5000', name: '5000 流明 CRI96 攝影補光燈', category: '照明/攝影', cost: 640, desc: '拍照得分 +15%，還原真實鮮豔色彩', icon: '📸', statBadge: '得分 +15% · 省電 +10%', effects: { scorePct: 15, batterySavePct: 10 } },
  { id: 'uv-fluoro-light', name: 'UV 藍紫螢光夜潛手電筒', category: '照明/攝影', cost: 490, desc: '激發珊瑚蟲與海葵夢幻生物螢光', icon: '🟣', statBadge: '得分 +12% · 魚群親近 +8%', effects: { scorePct: 12, fishStealthPct: 8 } },
  { id: 'camera-tray-arms', name: '碳纖維雙臂水下攝影燈架', category: '照明/攝影', cost: 360, desc: '穩定手持水下構圖與防手震', icon: '📷', statBadge: 'Trim +10% · 得分 +8%', effects: { trimStabilityPct: 10, scorePct: 8 } },
  { id: 'red-clip-filter', name: '55mm 快拆物理濾紅鏡片', category: '照明/攝影', cost: 230, desc: '中層水自動補足紅色波長', icon: '🔴', statBadge: '得分 +8%', effects: { scorePct: 8 } },
  { id: 'macro-diopter-10', name: '+10 微距放大濕式鏡片', category: '照明/攝影', cost: 420, desc: '海蛞蝓與豆丁海馬拍攝分數額外 +20%', icon: '🔬', statBadge: '得分 +12% · 魚群親近 +10%', effects: { scorePct: 12, fishStealthPct: 10 } },
  { id: 'dome-port-6in', name: '6 吋半圓球廣角防水罩', category: '照明/攝影', cost: 580, desc: '消除水下折射畸變，大物攝影加分', icon: '🌐', statBadge: '得分 +14% · 防霧 +10%', effects: { scorePct: 14, maskFogResistPct: 10 } },
  { id: 'beacon-strobe-mini', name: '夜潛氣瓶閃光定位信號燈', category: '照明/攝影', cost: 170, desc: '讓潛伴在黑暗中隨時掌握你的位置', icon: '🚨', statBadge: '省電 +10% · 得分 +4%', effects: { batterySavePct: 10, scorePct: 4 } },

  // 5. 面鏡/防霧 (4)
  { id: 'anti-fog-gel', name: '長效面鏡防霧凝膠', category: '面鏡/防霧', cost: 90, desc: '全程保持面鏡清晰視野，大幅延緩起霧', icon: '💧', statBadge: '防霧 +60% · 得分 +3%', effects: { maskFogResistPct: 60, scorePct: 3 } },
  { id: 'anti-fog-spray-pro', name: '奈米親水面鏡除霧噴霧', category: '面鏡/防霧', cost: 160, desc: '高效親水塗層，遇霧時支援一鍵快速除霧', icon: '🧴', statBadge: '防霧 +85% · 一鍵快速除霧', effects: { maskFogResistPct: 85, instantDefog: true } },
  { id: 'anti-fog-film-insert', name: '日本原裝永久防霧貼片', category: '面鏡/防霧', cost: 320, desc: '醫療級防霧光學膜，全程 100% 杜絕起霧', icon: '🛡️', statBadge: '防霧 +100% (全程不起霧) · 得分 +5%', effects: { maskFogResistPct: 100, scorePct: 5 } },
  { id: 'heated-anti-fog-mask', name: '主動加熱除霧低鐵面鏡', category: '面鏡/防霧', cost: 580, desc: '微電流控溫除霧玻璃，冰水深潛完全不起霧', icon: '🥽', statBadge: '防霧 +100% · 一鍵除霧 · 耐寒 +2°C · 得分 +8%', effects: { maskFogResistPct: 100, instantDefog: true, coldResistC: 2, scorePct: 8 } },

  // 5. 安全/導航 (10)
  { id: 'pro-dsmb', name: '高能見度 1.8m 象拔浮力帶', category: '安全/導航', cost: 220, desc: '安全停留與水面標記得分加成', icon: '🟠', statBadge: '得分 +8% · Trim +4%', effects: { scorePct: 8, trimStabilityPct: 4 } },
  { id: 'finger-spool-30m', name: '30m 鋁合金手指輪線軸', category: '安全/導航', cost: 190, desc: '施放浮力帶與洞穴導引必備', icon: '🧵', statBadge: '抗流 +6% · 得分 +5%', effects: { currentResistPct: 6, scorePct: 5 } },
  { id: 'reef-hook', name: '不鏽鋼雙頭流鉤', category: '安全/導航', cost: 260, desc: '強流地形穩固停泊，得分 +10%', icon: '🪝', statBadge: '抗流 +22% · 得分 +10%', effects: { currentResistPct: 22, scorePct: 10 } },
  { id: 'titanium-knife', name: '鈦合金防鏽潛水刀', category: '安全/導航', cost: 280, desc: '清除纏繞漁網與海洋垃圾額外加分', icon: '🔪', statBadge: '撿垃圾 +35% · 得分 +5%', effects: { trashBonusPct: 35, scorePct: 5 } },
  { id: 'wrist-compass', name: '夜光充油指北針', category: '安全/導航', cost: 190, desc: '精準水下導航，輕鬆游回下水點', icon: '🧭', statBadge: '轉向 +8% · 抗流 +5%', effects: { turnRatePct: 8, currentResistPct: 5 } },
  { id: 'tank-shaker', name: '磁吸式水下鋁合金叮叮棒', category: '安全/導航', cost: 150, desc: '發現大物時立即搖響通知潛伴', icon: '🔔', statBadge: '得分 +6% · 魚群親近 +5%', effects: { scorePct: 6, fishStealthPct: 5 } },
  { id: 'slate-pencil', name: '夜光水下書寫手寫板', category: '安全/導航', cost: 130, desc: '水下溝通魚種名稱與殘壓數據', icon: '📝', statBadge: '得分 +5% · NDL +3%', effects: { scorePct: 5, ndlPct: 3 } },
  { id: 'surface-whistle', name: '高分貝水面求救哨＋氣笛', category: '安全/導航', cost: 180, desc: '出水後在海浪中呼叫潛水船', icon: '📢', statBadge: '得分 +4% · 抗流 +4%', effects: { scorePct: 4, currentResistPct: 4 } },
  { id: 'cave-line-arrows', name: '洞穴潛水螢光方向箭頭標記', category: '安全/導航', cost: 210, desc: '青洞與海蝕洞進出導引安全指標', icon: '➡️', statBadge: 'NDL +5% · 轉向 +5%', effects: { ndlPct: 5, turnRatePct: 5 } },
  { id: 'rescue-pocket-mask', name: '救援潛水單向閥急救面罩', category: '安全/導航', cost: 250, desc: '救援潛水模式水面人工呼吸專業配備', icon: '🩺', statBadge: '得分 +8% · 防霧 +12%', effects: { scorePct: 8, maskFogResistPct: 12 } },

  // 6. 呼吸/配重 (10)
  { id: 'balanced-reg-pro', name: '冷水平衡式鈦合金調節器', category: '呼吸/配重', cost: 690, desc: '呼吸阻力極低，耗氣率降低 8%', icon: '💨', statBadge: '省氣 +8% · 耐寒 +2°C', effects: { sacReducePct: 8, coldResistC: 2 } },
  { id: 'long-hose-2m', name: '2.1m 技術潛水長喉二級頭', category: '呼吸/配重', cost: 340, desc: '共生氣源共用標準長喉配置', icon: '➰', statBadge: '省氣 +4% · Trim +6%', effects: { sacReducePct: 4, trimStabilityPct: 6 } },
  { id: 'swivel-regulator', name: '360° 萬向旋轉二級頭轉接頭', category: '呼吸/配重', cost: 195, desc: '轉頭觀景不拉扯咬嘴', icon: '🔄', statBadge: '轉向 +10% · 省氣 +3%', effects: { turnRatePct: 10, sacReducePct: 3 } },
  { id: 'custom-mouthpiece', name: '熱塑型客製齒模咬嘴', category: '呼吸/配重', cost: 140, desc: '長時間潛水下顎不酸痛', icon: '😬', statBadge: '省氣 +4% · 防霧 +10%', effects: { sacReducePct: 4, maskFogResistPct: 10 } },
  { id: 'backplate-wing-ss', name: '不鏽鋼背板與環形側掛氣囊', category: '呼吸/配重', cost: 750, desc: '極致水平 Trim 姿態與減少水中阻力', icon: '🎒', statBadge: 'Trim +28% · 游速 +6% · 抗流 +8%', effects: { trimStabilityPct: 28, speedPct: 6, currentResistPct: 8 } },
  { id: 'trim-weight-pockets', name: '氣瓶綁帶 1kg 微調配重袋', category: '呼吸/配重', cost: 180, desc: '調整重心平衡，維持完美水平配平', icon: '⚖️', statBadge: 'Trim +18%', effects: { trimStabilityPct: 18 } },
  { id: 'soft-mesh-weights', name: '鉛砂軟式配重袋 (防刮傷)', category: '呼吸/配重', cost: 200, desc: '貼合腰線不壓迫髖骨', icon: '🪨', statBadge: 'Trim +12% · 省氣 +3%', effects: { trimStabilityPct: 12, sacReducePct: 3 } },
  { id: 'double-ender-bolt', name: '不鏽鋼雙頭鉤一組 (4入)', category: '呼吸/配重', cost: 120, desc: '固定殘壓錶、備用燈與相機不垂墜', icon: '🔗', statBadge: '游速 +3% · Trim +8%', effects: { speedPct: 3, trimStabilityPct: 8 } },
  { id: 'tank-banger-band', name: '矽膠氣瓶固定防滑束帶', category: '呼吸/配重', cost: 110, desc: '防止氣瓶滑動影響 Trim 重心', icon: '🎗️', statBadge: 'Trim +10% · 抗流 +4%', effects: { trimStabilityPct: 10, currentResistPct: 4 } },
  { id: 'dpv-quick-tow', name: '水推車快拆拖曳牽引繩組', category: '呼吸/配重', cost: 280, desc: '搭配水推進器省力巡航必備', icon: '🚤', statBadge: '游速 +8% · 抗流 +10%', effects: { speedPct: 8, currentResistPct: 10 } },
];

export interface EquippedGearBonuses {
  speedMult: number;
  turnRateMult: number;
  trimStabilityMult: number;
  sacMult: number;
  ndlMult: number;
  batteryDrainMult: number;
  coldResistC: number;
  scoreMult: number;
  maskFogResistMult: number;
  currentResistMult: number;
  fishStealthMult: number;
  trashBonusMult: number;
  instantDefog: boolean;
}

export function computeGearBonuses(prog?: PlayerProgression): EquippedGearBonuses {
  const eq = new Set(prog?.equippedGear || prog?.unlockedGear || []);
  let speedPct = 0;
  let turnRatePct = 0;
  let trimStabilityPct = 0;
  let sacReducePct = 0;
  let ndlPct = 0;
  let batterySavePct = 0;
  let coldResistC = 0;
  let scorePct = 0;
  let maskFogResistPct = 0;
  let currentResistPct = 0;
  let fishStealthPct = 0;
  let trashBonusPct = 0;
  let instantDefog = false;

  for (const item of GEAR_SHOP_CATALOG) {
    if (!eq.has(item.id)) continue;
    const ef = item.effects;
    if (ef.speedPct) speedPct += ef.speedPct;
    if (ef.turnRatePct) turnRatePct += ef.turnRatePct;
    if (ef.trimStabilityPct) trimStabilityPct += ef.trimStabilityPct;
    if (ef.sacReducePct) sacReducePct += ef.sacReducePct;
    if (ef.ndlPct) ndlPct += ef.ndlPct;
    if (ef.batterySavePct) batterySavePct += ef.batterySavePct;
    if (ef.coldResistC) coldResistC += ef.coldResistC;
    if (ef.scorePct) scorePct += ef.scorePct;
    if (ef.maskFogResistPct) maskFogResistPct += ef.maskFogResistPct;
    if (ef.currentResistPct) currentResistPct += ef.currentResistPct;
    if (ef.fishStealthPct) fishStealthPct += ef.fishStealthPct;
    if (ef.trashBonusPct) trashBonusPct += ef.trashBonusPct;
    if (ef.instantDefog) instantDefog = true;
  }

  return {
    speedMult: Math.min(1.65, 1 + speedPct / 100),
    turnRateMult: Math.min(1.55, 1 + turnRatePct / 100),
    trimStabilityMult: Math.min(1.9, 1 + trimStabilityPct / 100),
    sacMult: Math.max(0.65, 1 - sacReducePct / 100),
    ndlMult: Math.min(1.6, 1 + ndlPct / 100),
    batteryDrainMult: Math.max(0.35, 1 - batterySavePct / 100),
    coldResistC: Math.min(16, coldResistC),
    scoreMult: Math.min(2.2, 1 + scorePct / 100),
    maskFogResistMult: Math.max(0, 1 - maskFogResistPct / 100),
    currentResistMult: Math.max(0.45, 1 - currentResistPct / 100),
    fishStealthMult: Math.max(0.45, 1 - fishStealthPct / 100),
    trashBonusMult: Math.min(2.0, 1 + trashBonusPct / 100),
    instantDefog,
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
        wetsuitPattern: 'pro-panel',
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
    wetsuitPattern: 'pro-panel',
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
