export type UnitSystem = 'metric' | 'imperial';

const UNIT_STORAGE_KEY = 'polarbeardiving_unit_system_v1';

export function loadUnitSystem(): UnitSystem {
  try {
    const v = localStorage.getItem(UNIT_STORAGE_KEY);
    return v === 'imperial' ? 'imperial' : 'metric';
  } catch {
    return 'metric';
  }
}

export function saveUnitSystem(u: UnitSystem): void {
  try {
    localStorage.setItem(UNIT_STORAGE_KEY, u);
  } catch {
    // ignore storage errors
  }
}

export function formatDepth(depthM: number, unit: UnitSystem): string {
  if (unit === 'imperial') {
    return `${Math.round(depthM * 3.28084)}ft`;
  }
  return `${depthM.toFixed(1)}m`;
}

export function formatTemp(tempC: number, unit: UnitSystem): string {
  if (unit === 'imperial') {
    return `${Math.round(tempC * 1.8 + 32)}°F`;
  }
  return `${Math.round(tempC)}°C`;
}

export function formatPressureShort(bar: number, unit: UnitSystem): string {
  if (unit === 'imperial') {
    return `${Math.round(bar * 14.5038)}`;
  }
  return `${Math.round(bar)}`;
}

export function formatPressureFull(bar: number, unit: UnitSystem): string {
  if (unit === 'imperial') {
    return `${Math.round(bar * 14.5038)} psi`;
  }
  return `${Math.round(bar)} bar`;
}

export function formatAscentRate(mPerMin: number, unit: UnitSystem): string {
  if (unit === 'imperial') {
    return `${Math.round(mPerMin * 3.28084)}f/m`;
  }
  return `${Math.round(mPerMin)}m/m`;
}
