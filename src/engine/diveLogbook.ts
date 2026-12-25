export interface DiveLogEntry {
  id: string;
  diveNumber: number;
  date: string;
  timeIn?: string;
  timeOut?: string;
  siteName: string;
  entryMethod?: string;
  maxDepthM: number;
  avgDepthM?: number;
  durationSec: number;
  avgSacLMin: number;
  startBar?: number;
  remainingBar: number;
  ballastKg?: number;
  suitName?: string;
  waterTempC?: number;
  visibilityM?: number;
  currentSpeedMs?: number;
  buddyName?: string;
  notes?: string;
  score: number;
  missionsCompleted: number;
  photoCount: number;
}

const LOGBOOK_KEY = 'polarbeardiving_logbook_v1';

export function loadDiveLogbook(): DiveLogEntry[] {
  try {
    const raw = localStorage.getItem(LOGBOOK_KEY);
    return raw ? (JSON.parse(raw) as DiveLogEntry[]) : [];
  } catch {
    return [];
  }
}

export function appendDiveLogEntry(entry: Omit<DiveLogEntry, 'id' | 'diveNumber'>): DiveLogEntry[] {
  const existing = loadDiveLogbook();
  const nextNumber = existing.length > 0 ? existing[0].diveNumber + 1 : 1;
  const full: DiveLogEntry = {
    ...entry,
    id: `log-${Date.now()}`,
    diveNumber: nextNumber,
  };
  const updated = [full, ...existing].slice(0, 30);
  try {
    localStorage.setItem(LOGBOOK_KEY, JSON.stringify(updated));
  } catch {
    // ignore storage quota errors
  }
  return updated;
}
