import { CylinderType, SuitType } from '../types/dive';

const PROGRESSION_KEY = 'polarbear_progression_v1';
const GHOST_REPLAY_KEY = 'polarbear_ghost_replay_v1';

export type CameraLensType = 'standard' | 'macro' | 'wide' | 'dual-strobe';

export interface PlayerProgression {
  diveCoins: number;
  unlockedLenses: CameraLensType[];
  equippedLens: CameraLensType;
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
  { id: 'tropical', label: '🏝️ 墾丁休閒熱帶裝', suitId: 'wetsuit-3mm', cylinderId: 'al80', ballastKg: 5.5 },
  { id: 'drift', label: '🦈 神子元強流深潛裝', suitId: 'wetsuit-5mm', cylinderId: 'steel-hp100', ballastKg: 7.0 },
  { id: 'cold', label: '🧊 寒帶乾衣重裝', suitId: 'drysuit', cylinderId: 'steel-hp100', ballastKg: 10.5 },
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
