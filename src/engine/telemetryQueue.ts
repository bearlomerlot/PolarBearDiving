import { LeaderboardEntry } from '../types/dive';

const TELEMETRY_KEY = 'polarbear_telemetry_v1';
const OFFLINE_QUEUE_KEY = 'polarbear_offline_scores_v1';

export interface DiveTelemetryStats {
  totalDives: number;
  totalMinutes: number;
  reefCollisions: number;
  safetyStopsCompleted: number;
  webglContextLosses: number;
  lastError?: string;
}

export function loadTelemetryStats(): DiveTelemetryStats {
  try {
    const raw = localStorage.getItem(TELEMETRY_KEY);
    if (raw) return JSON.parse(raw) as DiveTelemetryStats;
  } catch {
    // ignore
  }
  return {
    totalDives: 0,
    totalMinutes: 0,
    reefCollisions: 0,
    safetyStopsCompleted: 0,
    webglContextLosses: 0,
  };
}

export function recordTelemetryEvent(
  patch: Partial<DiveTelemetryStats>,
  increment = true
): void {
  try {
    const prev = loadTelemetryStats();
    const next: DiveTelemetryStats = {
      totalDives: prev.totalDives + (increment ? patch.totalDives ?? 0 : 0),
      totalMinutes: prev.totalMinutes + (increment ? patch.totalMinutes ?? 0 : 0),
      reefCollisions: prev.reefCollisions + (increment ? patch.reefCollisions ?? 0 : 0),
      safetyStopsCompleted:
        prev.safetyStopsCompleted + (increment ? patch.safetyStopsCompleted ?? 0 : 0),
      webglContextLosses:
        prev.webglContextLosses + (increment ? patch.webglContextLosses ?? 0 : 0),
      lastError: patch.lastError ?? prev.lastError,
    };
    localStorage.setItem(TELEMETRY_KEY, JSON.stringify(next));
  } catch {
    // ignore storage quota
  }
}

export function queueOfflineLeaderboardEntry(entry: LeaderboardEntry): void {
  try {
    const raw = localStorage.getItem(OFFLINE_QUEUE_KEY);
    const list: LeaderboardEntry[] = raw ? JSON.parse(raw) : [];
    list.push(entry);
    localStorage.setItem(OFFLINE_QUEUE_KEY, JSON.stringify(list.slice(-20)));
  } catch {
    // ignore
  }
}

export function drainOfflineLeaderboardQueue(): LeaderboardEntry[] {
  try {
    const raw = localStorage.getItem(OFFLINE_QUEUE_KEY);
    if (!raw) return [];
    localStorage.removeItem(OFFLINE_QUEUE_KEY);
    return JSON.parse(raw) as LeaderboardEntry[];
  } catch {
    return [];
  }
}
