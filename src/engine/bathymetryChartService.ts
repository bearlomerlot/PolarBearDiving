import { ClimateZone, DiveSite, TopographyType } from '../types/dive';

export type ChartBaseLayer = 'esri-ocean' | 'esri-satellite';

export interface BathymetryProfile {
  lat: number;
  lng: number;
  estimatedMaxDepthM: number;
  minReefDepthM: number;
  slopeDegrees: number;
  visibilityM: number;
  currentSpeedMs: number;
  currentDirectionDeg: number;
  climate: ClimateZone;
  topography: TopographyType;
  summerTempC: number;
  winterTempC: number;
  thermoclineDepthM: number;
  thermoclineDropC: number;
  /** 12-point 2D cross-section depths (m) from shore/shallow edge to offshore drop-off */
  depthProfileM: number[];
  /** 5x5 relative elevation offsets (m) for 3D seabed heightmap sculpting */
  bathymetryGrid: number[];
}

export interface ParsedCoordInput {
  lat: number;
  lng: number;
  label?: string;
}

const SAVED_CHART_SITES_KEY = 'polarbear_chart_sites_v1';

/**
 * Verified CORS-friendly open nautical & ocean bathymetry tile layers.
 * Note: ArcGIS REST MapServer tiles use {z}/{y}/{x} order!
 */
export function getTileUrl(
  layer: 'esri-ocean' | 'esri-ocean-ref' | 'esri-satellite' | 'openseamap',
  z: number,
  x: number,
  y: number
): string {
  const maxTiles = Math.pow(2, z);
  const wx = ((x % maxTiles) + maxTiles) % maxTiles;
  const wy = Math.max(0, Math.min(maxTiles - 1, y));
  switch (layer) {
    case 'esri-ocean':
      return `https://server.arcgisonline.com/ArcGIS/rest/services/Ocean/World_Ocean_Base/MapServer/tile/${z}/${wy}/${wx}`;
    case 'esri-ocean-ref':
      return `https://server.arcgisonline.com/ArcGIS/rest/services/Ocean/World_Ocean_Reference/MapServer/tile/${z}/${wy}/${wx}`;
    case 'esri-satellite':
      return `https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/${z}/${wy}/${wx}`;
    case 'openseamap':
      return `https://tiles.openseamap.org/seamark/${z}/${wx}/${wy}.png`;
  }
}

export function latLngToWorldTile(lat: number, lng: number, zoom: number): { tx: number; ty: number } {
  const clampedLat = Math.max(-85.0511, Math.min(85.0511, lat));
  const n = Math.pow(2, zoom);
  const tx = ((lng + 180) / 360) * n;
  const latRad = (clampedLat * Math.PI) / 180;
  const ty = ((1 - Math.log(Math.tan(latRad) + 1 / Math.cos(latRad)) / Math.PI) / 2) * n;
  return { tx, ty };
}

export function worldTileToLatLng(tx: number, ty: number, zoom: number): { lat: number; lng: number } {
  const n = Math.pow(2, zoom);
  const lng = (((tx / n) * 360 - 180 + 540) % 360) - 180;
  const mercN = Math.PI - (2 * Math.PI * ty) / n;
  const lat = (180 / Math.PI) * Math.atan(0.5 * (Math.exp(mercN) - Math.exp(-mercN)));
  return {
    lat: Math.max(-85, Math.min(85, lat)),
    lng,
  };
}

/**
 * Parses Google Maps URLs (`@lat,lng,z`, `q=lat,lng`, `!3dlat!4dlng`, `/place/Name/@lat,lng`)
 * or plain decimal coordinate strings (`21.932, 120.745`).
 */
export function parseGoogleMapsCoordInput(rawInput: string): ParsedCoordInput | null {
  const text = rawInput.trim();
  if (!text) return null;

  let label: string | undefined;
  const placeMatch = text.match(/\/place\/([^/@]+)/i);
  if (placeMatch) {
    try {
      label = decodeURIComponent(placeMatch[1].replace(/\+/g, ' ')).trim();
    } catch {
      label = placeMatch[1].replace(/\+/g, ' ').trim();
    }
  }

  const patterns: RegExp[] = [
    /!3d(-?\d+(?:\.\d+)?)!4d(-?\d+(?:\.\d+)?)/,
    /@(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/,
    /[?&](?:q|ll|query|center)=(-?\d+(?:\.\d+)?)[,\s+]+(-?\d+(?:\.\d+)?)/i,
    /^\s*(-?\d+(?:\.\d+)?)\s*[,;\s]\s*(-?\d+(?:\.\d+)?)\s*$/,
  ];

  for (const re of patterns) {
    const m = text.match(re);
    if (m) {
      const lat = Number(m[1]);
      const lng = Number(m[2]);
      if (Number.isFinite(lat) && Number.isFinite(lng) && lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180) {
        return { lat: Math.round(lat * 10000) / 10000, lng: Math.round(lng * 10000) / 10000, label };
      }
    }
  }
  return null;
}

export function buildExternalChartLinks(lat: number, lng: number) {
  const la = lat.toFixed(5);
  const lo = lng.toFixed(5);
  return {
    googleMapsUrl: `https://www.google.com/maps/search/?api=1&query=${la},${lo}`,
    googleMapsTerrainUrl: `https://www.google.com/maps/@${la},${lo},14z/data=!3m1!1e3`,
    openSeaMapUrl: `https://map.openseamap.org/?zoom=12&lat=${la}&lon=${lo}&layers=BFTFFFFFFTF0FFFFFFFFFF`,
  };
}

function seededNoise(lat: number, lng: number, salt: number): number {
  const v = Math.sin(lat * 127.1 + lng * 311.7 + salt * 74.7) * 43758.5453;
  return v - Math.floor(v);
}

/**
 * Computes a deterministic, oceanographically plausible bathymetry profile & 5x5 elevation grid
 * for any ocean coordinate selected on the nautical chart or pasted from Google Maps.
 */
export function estimateBathymetryProfile(lat: number, lng: number): BathymetryProfile {
  const absLat = Math.abs(lat);
  const n1 = seededNoise(lat, lng, 1);
  const n2 = seededNoise(lat, lng, 2);
  const n3 = seededNoise(lat, lng, 3);
  const n4 = seededNoise(lat, lng, 4);

  const climate: ClimateZone =
    absLat < 22 ? 'tropical' : absLat < 33 ? 'subtropical' : absLat < 52 ? 'temperate' : 'subpolar';

  const topoPool: TopographyType[] =
    climate === 'subpolar'
      ? ['cold-fjord', 'kelp-forest', 'steep-wall']
      : climate === 'temperate'
        ? ['kelp-forest', 'steep-wall', 'shipwreck', 'coral-reef']
        : ['coral-reef', 'steep-wall', 'shipwreck', 'coral-reef'];
  const topography = topoPool[Math.floor(n1 * topoPool.length) % topoPool.length];

  const estimatedMaxDepthM = Math.round(
    topography === 'steep-wall'
      ? 28 + n2 * 12
      : topography === 'shipwreck'
        ? 24 + n2 * 14
        : 16 + n2 * 18
  );
  const minReefDepthM = Math.max(4, Math.round(estimatedMaxDepthM * (0.28 + n3 * 0.22)));
  const slopeDegrees = Math.round(
    topography === 'steep-wall' ? 38 + n3 * 28 : topography === 'cold-fjord' ? 28 + n4 * 22 : 8 + n2 * 18
  );

  const baseSummer =
    climate === 'tropical' ? 29.5 : climate === 'subtropical' ? 27.0 : climate === 'temperate' ? 20.5 : 10.5;
  const baseWinter =
    climate === 'tropical' ? 25.0 : climate === 'subtropical' ? 20.5 : climate === 'temperate' ? 12.5 : 3.5;
  const summerTempC = Math.round((baseSummer + (n3 - 0.5) * 2.2) * 10) / 10;
  const winterTempC = Math.round((baseWinter + (n4 - 0.5) * 2.0) * 10) / 10;

  const visibilityM = Math.round(
    climate === 'tropical' ? 22 + n4 * 16 : climate === 'subtropical' ? 18 + n3 * 14 : 12 + n2 * 12
  );
  const currentSpeedMs = Math.round((0.18 + n2 * 0.82) * 100) / 100;
  const currentDirectionDeg = Math.round(n3 * 360) % 360;
  const thermoclineDepthM = Math.round(Math.min(estimatedMaxDepthM - 4, 10 + n1 * 12));
  const thermoclineDropC = Math.round((1.8 + n2 * 2.6) * 10) / 10;

  // Build 12-point 2D seabed depth cross-section curve (meters below surface)
  const depthProfileM: number[] = [];
  for (let i = 0; i < 12; i++) {
    const t = i / 11;
    let d: number;
    if (topography === 'steep-wall') {
      const shelf = t < 0.35 ? minReefDepthM + t * 8 : minReefDepthM + 3 + (estimatedMaxDepthM - minReefDepthM - 3) * Math.pow((t - 0.35) / 0.65, 0.72);
      d = shelf + (seededNoise(lat, lng, 10 + i) - 0.5) * 2.4;
    } else if (topography === 'shipwreck') {
      const basin = minReefDepthM + (estimatedMaxDepthM - minReefDepthM) * Math.sin(t * Math.PI * 0.92);
      d = basin - (i === 6 ? 2.6 : 0) + (seededNoise(lat, lng, 10 + i) - 0.5) * 1.8;
    } else if (topography === 'cold-fjord') {
      const vCut = minReefDepthM + (estimatedMaxDepthM - minReefDepthM) * (1 - Math.abs(t - 0.5) * 1.65);
      d = vCut + (seededNoise(lat, lng, 10 + i) - 0.5) * 2.6;
    } else {
      const terraced = minReefDepthM + (estimatedMaxDepthM - minReefDepthM) * (t * 0.85 + 0.15 * Math.sin(t * Math.PI * 2));
      d = terraced + (seededNoise(lat, lng, 10 + i) - 0.5) * 1.9;
    }
    depthProfileM.push(Math.round(Math.max(2, Math.min(estimatedMaxDepthM, d)) * 10) / 10);
  }

  // Build 5x5 relative height offset grid (meters around 0) for real 3D seabed sculpting
  const bathymetryGrid: number[] = [];
  for (let gz = 0; gz < 5; gz++) {
    for (let gx = 0; gx < 5; gx++) {
      const u = gx / 4; // 0..1 West -> East
      const v = gz / 4; // 0..1 North -> South
      const noise = (seededNoise(lat + u * 0.1, lng + v * 0.1, 30 + gz * 5 + gx) - 0.5) * 3.4;
      let offset = 0;
      if (topography === 'steep-wall') {
        offset = Math.tanh((0.5 - u) * 3.2) * (estimatedMaxDepthM * 0.28) + noise * 0.7;
      } else if (topography === 'shipwreck') {
        const dist = Math.hypot(u - 0.5, v - 0.5);
        offset = (dist - 0.32) * 9.5 + noise * 0.5;
      } else if (topography === 'cold-fjord') {
        offset = (Math.abs(u - 0.5) - 0.25) * 14.0 + noise * 0.8;
      } else {
        offset = (v - 0.45) * 7.5 + Math.sin(u * Math.PI * 2) * 2.2 + noise * 0.6;
      }
      bathymetryGrid.push(Math.round(offset * 100) / 100);
    }
  }

  return {
    lat,
    lng,
    estimatedMaxDepthM,
    minReefDepthM,
    slopeDegrees,
    visibilityM,
    currentSpeedMs,
    currentDirectionDeg,
    climate,
    topography,
    summerTempC,
    winterTempC,
    thermoclineDepthM,
    thermoclineDropC,
    depthProfileM,
    bathymetryGrid,
  };
}

export interface BathymetrySiteOverrides {
  maxDepthM?: number;
  topography?: TopographyType;
  region?: string;
  description?: string;
}

export function generateBathymetryDiveSite(
  lat: number,
  lng: number,
  customLabel?: string,
  overrides?: BathymetrySiteOverrides
): DiveSite {
  const prof = estimateBathymetryProfile(lat, lng);
  const effectiveTopo: TopographyType = overrides?.topography ?? prof.topography;
  const effectiveMaxDepthM = Math.max(8, Math.round(overrides?.maxDepthM ?? prof.estimatedMaxDepthM));
  const latTag = `${Math.abs(lat).toFixed(3)}°${lat >= 0 ? 'N' : 'S'}`;
  const lngTag = `${Math.abs(lng).toFixed(3)}°${lng >= 0 ? 'E' : 'W'}`;
  const id = `chart-${lat.toFixed(3)}_${lng.toFixed(3)}`.replace(/[^a-zA-Z0-9_-]/g, '');

  const paletteByClimate: Record<ClimateZone, DiveSite['panorama']['palette']> = {
    tropical: {
      surface: '#67e8f9',
      midwater: '#0ea5e9',
      deep: '#0c4a6e',
      seabed: '#eadfc5',
      sunbeam: '#e0f2fe',
    },
    subtropical: {
      surface: '#38bdf8',
      midwater: '#0284c7',
      deep: '#082f49',
      seabed: '#d8cfb8',
      sunbeam: '#bae6fd',
    },
    temperate: {
      surface: '#5eead4',
      midwater: '#0f766e',
      deep: '#0b3b49',
      seabed: '#9ca38f',
      sunbeam: '#ccfbf1',
    },
    subpolar: {
      surface: '#93c5fd',
      midwater: '#1e3a8a',
      deep: '#0f172a',
      seabed: '#475569',
      sunbeam: '#dbeafe',
    },
  };

  const title = customLabel?.trim()
    ? `${customLabel.trim()} (${latTag}, ${lngTag})`
    : `Nautical Chart Spot (${latTag}, ${lngTag})`;

  return {
    id,
    name: title,
    region: overrides?.region
      ? `${overrides.region} (${latTag}, ${lngTag})`
      : `OpenSeaMap / Esri Bathymetry (${latTag}, ${lngTag})`,
    latitude: lat,
    longitude: lng,
    climate: prof.climate,
    topography: effectiveTopo,
    maxDepthM: effectiveMaxDepthM,
    bathymetryGrid: prof.bathymetryGrid,
    summerSurfaceTempC: prof.summerTempC,
    winterSurfaceTempC: prof.winterTempC,
    thermoclineDepthM: Math.min(effectiveMaxDepthM - 3, prof.thermoclineDepthM),
    thermoclineDropC: prof.thermoclineDropC,
    visibilityM: prof.visibilityM,
    baseCurrentSpeedMs: prof.currentSpeedMs,
    currentDirectionDeg: prof.currentDirectionDeg,
    description:
      overrides?.description ||
      `Real nautical-chart coordinates (${latTag}, ${lngTag}). Estimated reef ${prof.minReefDepthM}–${effectiveMaxDepthM}m · Slope ${prof.slopeDegrees}° · 5×5 bathymetry heightmap sculpted.`,
    panorama: {
      palette: paletteByClimate[prof.climate],
    },
    landmarks: [
      {
        id: `${id}-ridge`,
        name: 'Chart Bathymetry Ridge',
        glbPath: '/models/coral_arch.glb',
        fallbackKind: effectiveTopo === 'shipwreck' ? 'shipwreck-hull' : effectiveTopo === 'kelp-forest' ? 'kelp-cluster' : 'coral-arch',
        position: [0, -Math.min(effectiveMaxDepthM - 4, prof.minReefDepthM + 4), -14],
        rotation: [0, 0.3, 0],
        scale: 1.25,
        description: `Sculpted from nautical depth profile (${prof.minReefDepthM}m → ${effectiveMaxDepthM}m).`,
        flashlightReactive: true,
      },
    ],
    isRandomSite: false,
  };
}

export function loadSavedChartSites(): DiveSite[] {
  try {
    const raw = localStorage.getItem(SAVED_CHART_SITES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as DiveSite[]) : [];
  } catch {
    return [];
  }
}

export function saveChartSite(site: DiveSite): DiveSite[] {
  const existing = loadSavedChartSites().filter((s) => s.id !== site.id);
  const next = [site, ...existing].slice(0, 16);
  try {
    localStorage.setItem(SAVED_CHART_SITES_KEY, JSON.stringify(next));
  } catch {
    // ignore storage quota
  }
  return next;
}

export function deleteSavedChartSite(siteId: string): DiveSite[] {
  const next = loadSavedChartSites().filter((s) => s.id !== siteId);
  try {
    localStorage.setItem(SAVED_CHART_SITES_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
  return next;
}
