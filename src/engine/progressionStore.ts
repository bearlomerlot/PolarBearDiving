import { CylinderType, SuitType } from '../types/dive';

const PROGRESSION_KEY = 'polarbear_progression_v1';
const GHOST_REPLAY_KEY = 'polarbear_ghost_replay_v1';

export type CameraLensType = 'standard' | 'macro' | 'wide' | 'dual-strobe';

export interface PlayerProgression {
  diveCoins: number;
  unlockedLenses: CameraLensType[];
  equippedLens: CameraLensType;
  unlockedGear?: string[];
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
  { id: 'tropical', label: '🏝️ 休閒熱帶裝', suitId: 'wetsuit-3mm', cylinderId: 'al80', ballastKg: 5.5 },
  { id: 'drift', label: '🦈 強流深潛裝', suitId: 'wetsuit-5mm', cylinderId: 'steel-hp100', ballastKg: 7.0 },
  { id: 'cold', label: '🧊 寒帶乾衣裝', suitId: 'drysuit', cylinderId: 'steel-hp100', ballastKg: 10.5 },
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
  { id: 'dive-computer-oled', name: 'OLED 彩色潛水電腦錶', category: '電腦錶', cost: 450, desc: '即時 NDL 運算、組織氮氣條與三色安全警示', icon: '⌚' },
  { id: 'carbon-fins', name: '高階碳纖維長蛙鞋', category: '蛙鞋', cost: 520, desc: '提升踢水推進效率，減少大腿疲勞', icon: '🦶' },
  { id: 'titanium-knife', name: '鈦合金防鏽潛水刀', category: '安全工具', cost: 280, desc: '輕量抗海水腐蝕，割除纏繞魚網必備', icon: '🔪' },
  { id: 'pro-dsmb', name: '高能見度 1.8m 象拔浮力帶', category: '安全裝備', cost: 220, desc: '反光條設計，遠距海面船隻一目了然', icon: '🟠' },
  { id: 'reef-hook', name: '不鏽鋼雙頭流鉤', category: '強流裝備', cost: 260, desc: '神子元／藍角強流地形定點觀鯊必備', icon: '🪝' },
  { id: 'wrist-compass', name: '夜光充油指北針', category: '導航', cost: 190, desc: '高傾角穩定磁針，水下精準回航不迷路', icon: '🧭' },
  { id: 'dry-gloves', name: '5mm 凱夫拉防寒手套', category: '保暖', cost: 240, desc: '寒帶與沉船潛水保護雙手保暖防刮', icon: '🧤' },
  { id: 'backup-torch', name: '1500 流明高演色備用電筒', category: '照明', cost: 380, desc: '青洞與夜潛洞穴探索還原真實珊瑚色彩', icon: '🔦' },
];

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
