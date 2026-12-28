import { ENCYCLOPEDIA_ENTRIES } from '../data/encyclopediaData';

const CAPTURE_STORAGE_KEY = 'polarbear_species_captures_v1';

// Explicit species-level equivalents where scientific name in marineLife.ts differs from TW/JP encyclopedia
const EXPLICIT_ENCY_SCI_FALLBACK: Record<string, string> = {
  'pygmy-seahorse': 'Hippocampus denise',
  'sand-crab': 'Calappa calappa',
};

export interface SpeciesCaptureQuery {
  id?: string;
  commonName: string;
  scientificName: string;
}

export function matchSpeciesToEncyclopediaId(species: SpeciesCaptureQuery): string | null {
  const sciLower = (species.scientificName || '').trim().toLowerCase();
  if (sciLower) {
    const exactSci = ENCYCLOPEDIA_ENTRIES.find(
      (e) => e.scientificName.trim().toLowerCase() === sciLower
    );
    if (exactSci) return exactSci.id;
  }

  if (species.id && EXPLICIT_ENCY_SCI_FALLBACK[species.id]) {
    const mappedSci = EXPLICIT_ENCY_SCI_FALLBACK[species.id].toLowerCase();
    const mapped = ENCYCLOPEDIA_ENTRIES.find(
      (e) => e.scientificName.trim().toLowerCase() === mappedSci
    );
    if (mapped) return mapped.id;
  }

  const rawCommon = (species.commonName || '').trim();
  const zhHead = rawCommon.split(/[(/（·]/)[0].trim();
  const enMatch = rawCommon.match(/\(([^)·]+)\)/);
  const enName = enMatch ? enMatch[1].trim().toLowerCase() : '';

  if (zhHead) {
    const exactZh = ENCYCLOPEDIA_ENTRIES.find((e) => {
      const eHead = e.nameZh.split(/[(/（]/)[0].trim();
      return eHead === zhHead || e.nameZh === zhHead;
    });
    if (exactZh) return exactZh.id;
  }

  if (enName) {
    const exactEn = ENCYCLOPEDIA_ENTRIES.find(
      (e) => e.nameEn.trim().toLowerCase() === enName
    );
    if (exactEn) return exactEn.id;
  }

  return null;
}

export function loadSpeciesCaptures(): Record<string, number> {
  try {
    const raw = localStorage.getItem(CAPTURE_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    const out: Record<string, number> = {};
    for (const [k, v] of Object.entries(parsed as Record<string, unknown>)) {
      if (typeof v === 'number' && Number.isFinite(v) && v > 0) {
        out[k] = Math.floor(v);
      }
    }
    return out;
  } catch {
    return {};
  }
}

export function saveSpeciesCaptures(captures: Record<string, number>): void {
  try {
    localStorage.setItem(CAPTURE_STORAGE_KEY, JSON.stringify(captures));
  } catch {
    // ignore storage quota errors
  }
}

export function recordSpeciesCapture(species: SpeciesCaptureQuery): {
  entryId: string | null;
  count: number;
} {
  const entryId = matchSpeciesToEncyclopediaId(species);
  if (!entryId) return { entryId: null, count: 0 };
  const captures = loadSpeciesCaptures();
  const nextCount = (captures[entryId] ?? 0) + 1;
  captures[entryId] = nextCount;
  saveSpeciesCaptures(captures);
  return { entryId, count: nextCount };
}

export function getCapturedStats(captures: Record<string, number>): {
  uniqueCount: number;
  totalPhotos: number;
} {
  let uniqueCount = 0;
  let totalPhotos = 0;
  for (const val of Object.values(captures)) {
    if (val > 0) {
      uniqueCount += 1;
      totalPhotos += val;
    }
  }
  return { uniqueCount, totalPhotos };
}
