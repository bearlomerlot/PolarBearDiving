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

const SESSION_NITRO_KEY = 'polarbear_session_nitrogen_v1';

export function loadPersistedNitrogen<T>(fallback: T): T {
  try {
    const raw = localStorage.getItem(SESSION_NITRO_KEY);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export function savePersistedNitrogen<T>(data: T): void {
  try {
    localStorage.setItem(SESSION_NITRO_KEY, JSON.stringify(data));
  } catch {
    // ignore
  }
}

export function exportDiveLogCsv(entries: DiveLogEntry[]): string {
  const header = 'Dive#,Date,Site,Entry,MaxDepth(m),Duration(s),SAC(L/min),RemainingBar,Temp(C),Score\n';
  const rows = entries.map((e) =>
    [
      e.diveNumber,
      e.date,
      `"${(e.siteName || '').replace(/"/g, '""')}"`,
      e.entryMethod || 'boat',
      e.maxDepthM.toFixed(1),
      Math.round(e.durationSec),
      e.avgSacLMin.toFixed(1),
      Math.round(e.remainingBar),
      (e.waterTempC ?? 25).toFixed(1),
      e.score,
    ].join(',')
  );
  return header + rows.join('\n');
}
