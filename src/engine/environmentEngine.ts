import { DiveSite, MarineSpecies, OceanBasin, SpawnedSpeciesInstance, WeatherType } from '../types/dive';
import { MARINE_SPECIES } from '../data/marineLife';

/**
 * Infers the biogeographic ocean basin for any built-in or chart-generated dive site
 * using freshwater flag, regional keywords, latitude, and longitude.
 */
export function inferSiteOceanBasin(site: DiveSite): OceanBasin {
  if (site.isFreshwater) return 'freshwater';
  const txt = `${site.id} ${site.name} ${site.region}`.toLowerCase();
  if (/red sea|egypt|sudan|jordan|aqaba|sinai|ras-mohammed|dahab/.test(txt)) return 'red-sea';
  if (/iceland|silfra|norway|arctic|farne|scapa|narvik|saltstraumen|lofoten/.test(txt)) {
    return 'north-atlantic-arctic';
  }
  if (/monterey|california|guadalupe|gal[aá]pagos|cocos|malpelo|socorro|baja|vancouver|canada/.test(txt)) {
    return 'eastern-pacific';
  }
  if (/caribbean|bahamas|belize|bonaire|cayman|cuba|honduras|roatan|utila|florida|cozumel|brazil|azores|madeira|canary|mediterranean|italy|malta|croatia|greece|cyprus|france|spain|portugal|turkey/.test(txt)) {
    return 'atlantic-caribbean';
  }
  const absLat = Math.abs(site.latitude);
  const lng = site.longitude ?? 121;
  if (absLat >= 54) return 'north-atlantic-arctic';
  if (lng >= 32 && lng <= 44 && site.latitude >= 12 && site.latitude <= 30) return 'red-sea';
  if (lng >= -130 && lng <= -75 && site.latitude >= -5 && site.latitude <= 52 && !/cozumel|belize|roatan|cuba|cayman|bahamas|florida/.test(txt)) {
    return 'eastern-pacific';
  }
  if (lng > -95 && lng < 36) return 'atlantic-caribbean';
  return 'indo-pacific';
}

/**
 * Computes underwater ambient light (0.02..1.0) and whether it's a night dive,
 * based on dive time (HH:MM), weather, and depth attenuation.
 */
export function computeLightingState(
  site: DiveSite,
  depthM: number,
  diveTime: string,
  weather: WeatherType
): { ambientLight: number; isNightDive: boolean; solarFactor: number } {
  const [hhStr, mmStr] = diveTime.split(':');
  const hour = (Number(hhStr) || 10) + (Number(mmStr) || 0) / 60;

  // Solar elevation curve: sunrise ~06:00, solar noon 12:30, sunset ~18:30
  let solarFactor = 0;
  if (hour >= 5.5 && hour <= 19.0) {
    const normalized = (hour - 5.5) / (19.0 - 5.5); // 0..1
    solarFactor = Math.sin(normalized * Math.PI);
  }
  const isNightDive = solarFactor < 0.12;

  const weatherMultiplier: Record<WeatherType, number> = {
    sunny: 1.0,
    cloudy: 0.72,
    overcast: 0.48,
    stormy: 0.28,
  };

  const attenuation = 1 / Math.max(8, site.visibilityM * 0.85);
  const depthFactor = Math.exp(-depthM * attenuation);
  const raw = solarFactor * weatherMultiplier[weather] * depthFactor;

  return {
    ambientLight: Math.max(isNightDive ? 0.02 : 0.08, Math.min(1.0, raw)),
    isNightDive,
    solarFactor,
  };
}

/**
 * Legacy helper kept for compatibility.
 */
export function computeAmbientLight(site: DiveSite, depthM: number): number {
  const attenuation = 1 / Math.max(8, site.visibilityM * 0.85);
  const raw = Math.exp(-depthM * attenuation);
  return Math.max(0.08, Math.min(1.0, raw));
}

export const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

/**
 * Computes seasonal water temperature at a given depth (°C),
 * accounting for hemisphere (latitude), month, and thermocline drop.
 */
export function computeWaterTemperatureC(
  site: DiveSite,
  month: number,
  depthM: number
): number {
  // Peak summer: July (month 7) in Northern Hemisphere, January (month 1) in Southern
  const peakMonth = site.latitude >= 0 ? 7 : 1;
  const angle = ((month - peakMonth) / 12) * Math.PI * 2;
  const seasonalFactor = (Math.cos(angle) + 1) / 2; // 1 = peak summer, 0 = peak winter

  const surfaceTemp =
    site.winterSurfaceTempC +
    (site.summerSurfaceTempC - site.winterSurfaceTempC) * seasonalFactor;

  // Gradual cooling with depth + smooth sigmoid thermocline transition
  const linearCooling = depthM * 0.06;
  const thermoclineTransition =
    1 / (1 + Math.exp(-(depthM - site.thermoclineDepthM) * 0.45));
  const thermoclineCooling = site.thermoclineDropC * thermoclineTransition;

  return Math.round((surfaceTemp - linearCooling - thermoclineCooling) * 10) / 10;
}

/**
 * Computes seasonal current speed (m/s) with mild seasonal modulation.
 */
/**
 * Computes seasonal current speed (m/s) with Kenting Kuroshio & monsoon modulation:
 * Winter NE monsoon (Nov-Feb) & Summer SW monsoon (Jun-Aug) strengthen currents.
 */
export function computeCurrentSpeedMs(site: DiveSite, month: number): number {
  const isMonsoonPeak = month >= 11 || month <= 2 || (month >= 6 && month <= 8);
  const monsoonBoost = isMonsoonPeak ? 1.18 : 0.92;
  const seasonalMod = monsoonBoost + 0.12 * Math.sin(((month - 3) / 12) * Math.PI * 2);
  return Math.round(site.baseCurrentSpeedMs * seasonalMod * 100) / 100;
}

/**
 * Filters and spawns 5x marine life instances across the expanded 3x dive map,
 * with 2x+ higher encounter probability for large pelagic animals (turtles, mantas, sharks).
 */
export function generateSiteMarineLife(
  site: DiveSite,
  month: number
): SpawnedSpeciesInstance[] {
  const midTemp = computeWaterTemperatureC(site, month, site.maxDepthM * 0.4);
  const basin = inferSiteOceanBasin(site);
  const absLat = Math.abs(site.latitude);

  const eligible: MarineSpecies[] = MARINE_SPECIES.filter((sp) => {
    // Strict freshwater vs saltwater separation (zero reef fish in alpine lakes!)
    if (site.isFreshwater) return Boolean(sp.isFreshwater);
    if (sp.isFreshwater) return false;

    const topoMatch = sp.topographies.includes(site.topography);
    const monthMatch = sp.activeMonths.includes(month);
    const tempMatch =
      midTemp >= sp.tempRangeC[0] - 2 && midTemp <= sp.tempRangeC[1] + 2;
    const latMatch = sp.latRange
      ? absLat >= sp.latRange[0] - 4 && absLat <= sp.latRange[1] + 4
      : true;
    const basinMatch = sp.oceanBasins ? sp.oceanBasins.includes(basin) : true;
    const coldBlock =
      (site.climate === 'subpolar' || midTemp < 16) && sp.tempRangeC[0] >= 20;
    return topoMatch && monthMatch && tempMatch && latMatch && basinMatch && !coldBlock;
  });

  // Biome-accurate fallbacks: NEVER spawn tropical coral-reef fish in cold fjords or freshwater lakes!
  const freshwaterFallback = MARINE_SPECIES.filter((sp) => sp.isFreshwater);
  const coldFallback = MARINE_SPECIES.filter(
    (sp) =>
      !sp.isFreshwater &&
      (sp.topographies.includes('cold-fjord') || sp.topographies.includes('kelp-forest')) &&
      sp.tempRangeC[0] <= 15
  );
  const basinFallback = MARINE_SPECIES.filter(
    (sp) =>
      !sp.isFreshwater &&
      (!sp.oceanBasins || sp.oceanBasins.includes(basin)) &&
      midTemp >= sp.tempRangeC[0] - 4 &&
      midTemp <= sp.tempRangeC[1] + 4
  );
  const basePool =
    eligible.length >= 2
      ? eligible
      : site.isFreshwater
        ? freshwaterFallback
        : site.climate === 'subpolar' || midTemp < 16
          ? coldFallback
          : basinFallback.length >= 2
            ? basinFallback
            : MARINE_SPECIES.filter((sp) => !sp.isFreshwater && sp.tempRangeC[0] >= 18).slice(0, 6);
  const rarePelagicIds = new Set([
    'green-sea-turtle',
    'reef-manta',
    'gray-reef-shark',
    'giant-pacific-octopus',
    'scalloped-hammerhead',
  ]);
  const isMantaStation = site.id === 'maldives-manta-point';
  const isHammerheadSite =
    site.id === 'mikomoto-hammerheads' || site.id === 'palau-blue-corner' || site.id === 'yonaguni-monument';
  const isSharkSite =
    site.id === 'mikomoto-hammerheads' || site.id === 'tateyama-shark-scramble';

  // Realistic ecological density: abundant reef fish schools, but rare/occasional rays & turtles
  const expandedPool: MarineSpecies[] = [];
  const repeats = 9;
  for (let r = 0; r < repeats; r++) {
    basePool.forEach((sp) => {
      if (!rarePelagicIds.has(sp.id)) {
        expandedPool.push(sp);
      }
    });
  }

  // Add realistic, occasional large marine life encounters
  basePool.forEach((sp) => {
    if (sp.id === 'reef-manta') {
      const count = isMantaStation ? (Math.random() < 0.6 ? 2 : 1) : Math.random() < 0.42 ? 1 : 0;
      for (let i = 0; i < count; i++) expandedPool.push(sp);
    } else if (sp.id === 'green-sea-turtle') {
      const count = Math.random() < 0.45 ? 2 : 1;
      for (let i = 0; i < count; i++) expandedPool.push(sp);
    } else if (sp.id === 'gray-reef-shark') {
      const count = isSharkSite ? 5 : Math.random() < 0.5 ? 2 : 1;
      for (let i = 0; i < count; i++) expandedPool.push(sp);
    } else if (sp.id === 'scalloped-hammerhead') {
      const count = isHammerheadSite ? 4 : Math.random() < 0.35 ? 1 : 0;
      for (let i = 0; i < count; i++) expandedPool.push(sp);
    } else if (sp.id === 'giant-pacific-octopus') {
      const count = Math.random() < 0.5 ? 2 : 1;
      for (let i = 0; i < count; i++) expandedPool.push(sp);
    }
  });

  return expandedPool.map((species, idx) => {
    const angle = (idx / expandedPool.length) * Math.PI * 2 + (idx % 5) * 0.35;
    const isLarge = rarePelagicIds.has(species.id);
    const radius = isLarge
      ? 6.5 + (idx % 6) * 5.0
      : species.behavior === 'crevice'
        ? 8.0 + (idx % 7) * 5.2
        : 9.0 + (idx % 8) * 6.0;
    const minD = Math.max(3, species.depthRangeM[0]);
    const maxD = Math.min(site.maxDepthM - 2, species.depthRangeM[1]);
    const spawnDepth = minD + ((idx * 0.37) % 1) * Math.max(2, maxD - minD);

    return {
      instanceId: `${site.id}-${species.id}-${idx}`,
      species,
      position: [
        Math.cos(angle) * radius,
        -spawnDepth,
        Math.sin(angle) * radius - 6,
      ],
      discovered: false,
      illuminated: false,
    };
  });
}

export function formatDirectionLabel(deg: number): string {
  const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  const idx = Math.round((((deg % 360) + 360) % 360) / 45) % 8;
  return dirs[idx];
}
