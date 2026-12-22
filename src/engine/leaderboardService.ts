import { LeaderboardEntry } from '../types/dive';

const GAS_URL_STORAGE_KEY = 'pelagic360_gas_leaderboard_url';

/**
 * Optional pre-baked Google Apps Script Web App URL.
 * Paste your deployed `https://script.google.com/macros/s/.../exec` URL here
 * before running `npm.cmd run build:mobile` if distributing standalone HTML files offline.
 */
export const DEFAULT_GAS_URL = '';

interface GoogleScriptRun {
  withSuccessHandler: (cb: (res: LeaderboardEntry[]) => void) => GoogleScriptRun;
  withFailureHandler: (cb: () => void) => GoogleScriptRun;
  getLeaderboard: () => void;
  submitScore: (entry: LeaderboardEntry) => void;
}

function getGoogleScriptRun(): GoogleScriptRun | null {
  if (typeof window === 'undefined') return null;
  const g = (window as unknown as { google?: { script?: { run?: GoogleScriptRun } } }).google;
  return g?.script?.run ?? null;
}

export function getSavedGasUrl(): string {
  try {
    return localStorage.getItem(GAS_URL_STORAGE_KEY) || DEFAULT_GAS_URL;
  } catch {
    return DEFAULT_GAS_URL;
  }
}

export function saveGasUrl(url: string): void {
  try {
    localStorage.setItem(GAS_URL_STORAGE_KEY, url.trim());
  } catch {
    // ignore storage quota errors
  }
}

export async function fetchSharedLeaderboard(gasUrl: string): Promise<LeaderboardEntry[] | null> {
  const gsRun = getGoogleScriptRun();
  if (gsRun) {
    return new Promise((resolve) => {
      gsRun
        .withSuccessHandler((entries) => resolve(Array.isArray(entries) ? entries : null))
        .withFailureHandler(() => resolve(null))
        .getLeaderboard();
    });
  }

  const clean = gasUrl.trim();
  if (!clean) return null;
  try {
    const sep = clean.includes('?') ? '&' : '?';
    const res = await fetch(`${clean}${sep}action=leaderboard`, { method: 'GET', cache: 'no-store' });
    if (!res.ok) return null;
    const data = (await res.json()) as { ok?: boolean; entries?: LeaderboardEntry[] };
    return data && Array.isArray(data.entries) ? data.entries : null;
  } catch {
    return null;
  }
}

export async function submitScoreToGas(
  gasUrl: string,
  entry: LeaderboardEntry
): Promise<LeaderboardEntry[] | null> {
  const gsRun = getGoogleScriptRun();
  if (gsRun) {
    return new Promise((resolve) => {
      gsRun
        .withSuccessHandler((entries) => resolve(Array.isArray(entries) ? entries : null))
        .withFailureHandler(() => resolve(null))
        .submitScore(entry);
    });
  }

  const clean = gasUrl.trim();
  if (!clean) return null;
  try {
    // text/plain avoids CORS preflight issues with Google Apps Script Web Apps
    const res = await fetch(clean, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(entry),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { ok?: boolean; entries?: LeaderboardEntry[] };
    return data && Array.isArray(data.entries) ? data.entries : null;
  } catch {
    return null;
  }
}
