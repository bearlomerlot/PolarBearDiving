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

export interface LogbookLifetimeStats {
  totalDives: number;
  totalBottomMinutes: number;
  deepestDepthM: number;
  avgSacLMin: number;
  totalPhotos: number;
  bestScore: number;
  sacTier: 'pro' | 'optimal' | 'relax';
}

export function computeLogbookStats(entries: DiveLogEntry[]): LogbookLifetimeStats {
  if (entries.length === 0) {
    return {
      totalDives: 0,
      totalBottomMinutes: 0,
      deepestDepthM: 0,
      avgSacLMin: 0,
      totalPhotos: 0,
      bestScore: 0,
      sacTier: 'optimal',
    };
  }
  const totalSec = entries.reduce((sum, e) => sum + Math.max(0, e.durationSec || 0), 0);
  const deepestDepthM = Math.max(...entries.map((e) => e.maxDepthM || 0));
  const avgSacLMin =
    entries.reduce((sum, e) => sum + (e.avgSacLMin || 16), 0) / entries.length;
  const totalPhotos = entries.reduce((sum, e) => sum + (e.photoCount || 0), 0);
  const bestScore = Math.max(...entries.map((e) => e.score || 0));
  const sacTier: LogbookLifetimeStats['sacTier'] =
    avgSacLMin <= 14.5 ? 'pro' : avgSacLMin <= 20.5 ? 'optimal' : 'relax';
  return {
    totalDives: entries.length,
    totalBottomMinutes: Math.round(totalSec / 60),
    deepestDepthM,
    avgSacLMin,
    totalPhotos,
    bestScore,
    sacTier,
  };
}

export function exportDiveLogJson(entries: DiveLogEntry[]): string {
  return JSON.stringify(
    {
      app: 'PolarBearDiving',
      exportedAt: new Date().toISOString(),
      stats: computeLogbookStats(entries),
      entries,
    },
    null,
    2
  );
}
