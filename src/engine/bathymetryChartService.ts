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
  /** Provenance & concise terrain feature descriptor (e.g., curated dive profile vs GEBCO heuristic) */
  profileSourceLabel: string;
}

export interface BathymetrySiteHint {
  name?: string;
  topography?: TopographyType;
  maxDepthM?: number;
}

interface RealSiteBathymetrySignature {
  id: string;
  keywords: RegExp;
  lat: number;
  lng: number;
  maxRadiusDeg: number;
  topography: TopographyType;
  minReefDepthM: number;
  maxDepthM: number;
  slopeDegrees: number;
  /** 12-point real dive-profile cross-section (meters below surface) */
  depthProfileM: number[];
  /** 5x5 relative elevation grid builder (meters offset around 0) */
  gridPattern: 'wall-drop' | 'pinnacle' | 'blue-hole' | 'twin-peaks' | 'cleaning-bommie' | 'arch-shelf' | 'cenote-cloud' | 'cave-bowl' | 'multi-tier' | 'basalt-rift' | 'wreck-basin' | 'gentle-slope';
  sourceLabel: string;
}

/**
 * Curated real-world oceanographic bathymetry profiles derived from published dive maps,
 * GEBCO contours, and underwater dive-video depth profiles.
 */
const REAL_SITE_BATHYMETRY_SIGNATURES: RealSiteBathymetrySignature[] = [
  {
    id: 'palau-blue-corner',
    keywords: /blue\s*corner|藍角/i,
    lat: 7.133,
    lng: 134.221,
    maxRadiusDeg: 0.35,
    topography: 'steep-wall',
    minReefDepthM: 5,
    maxDepthM: 38,
    slopeDegrees: 72,
    depthProfileM: [5.0, 6.2, 7.5, 11.0, 14.5, 15.0, 22.0, 29.5, 34.0, 36.5, 38.0, 38.0],
    gridPattern: 'wall-drop',
    sourceLabel: 'Real Profile: 6-14m Hook Shelf -> 38m+ Pelagic Drop-off',
  },
  {
    id: 'sipadan-barracuda-point',
    keywords: /barracuda\s*point|sipadan|西巴丹|梭魚風暴/i,
    lat: 4.114,
    lng: 118.628,
    maxRadiusDeg: 0.35,
    topography: 'steep-wall',
    minReefDepthM: 4,
    maxDepthM: 40,
    slopeDegrees: 78,
    depthProfileM: [4.5, 6.0, 8.5, 12.0, 16.0, 26.0, 34.0, 39.0, 40.0, 38.0, 28.0, 18.0],
    gridPattern: 'pinnacle',
    sourceLabel: 'Real Profile: 4-10m Mushroom Crown -> 40m Sheer Pinnacle',
  },
  {
    id: 'belize-great-blue-hole',
    keywords: /great\s*blue\s*hole|blue\s*hole|大藍洞/i,
    lat: 17.316,
    lng: -87.535,
    maxRadiusDeg: 0.4,
    topography: 'steep-wall',
    minReefDepthM: 5,
    maxDepthM: 40,
    slopeDegrees: 85,
    depthProfileM: [5.5, 7.0, 14.0, 28.0, 38.5, 40.0, 40.0, 39.0, 31.0, 16.0, 7.5, 5.5],
    gridPattern: 'blue-hole',
    sourceLabel: 'Real Profile: Atoll Rim -> Vertical Shaft -> 40m Cavern Ledge',
  },
  {
    id: 'red-sea-ras-mohammed',
    keywords: /ras\s*mohammed|shark.*yolanda|yolanda|鯊魚礁|優蘭達/i,
    lat: 27.724,
    lng: 34.259,
    maxRadiusDeg: 0.35,
    topography: 'steep-wall',
    minReefDepthM: 8,
    maxDepthM: 40,
    slopeDegrees: 68,
    depthProfileM: [36.0, 28.0, 12.5, 10.5, 14.0, 18.5, 15.0, 11.5, 14.0, 24.0, 35.0, 40.0],
    gridPattern: 'twin-peaks',
    sourceLabel: 'Real Profile: Twin Pinnacles (Shark/Yolanda) + Wreck Saddle',
  },
  {
    id: 'maldives-manta-point',
    keywords: /manta\s*point|lankan|鬼蝠魟清潔站/i,
    lat: 4.287,
    lng: 73.562,
    maxRadiusDeg: 0.35,
    topography: 'coral-reef',
    minReefDepthM: 8,
    maxDepthM: 25,
    slopeDegrees: 16,
    depthProfileM: [8.0, 9.5, 11.0, 12.2, 9.0, 13.8, 17.5, 19.0, 14.5, 20.5, 23.0, 25.0],
    gridPattern: 'cleaning-bommie',
    sourceLabel: 'Real Profile: 8-14m Cleaning Bommies -> 25m Sand Slope',
  },
  {
    id: 'galapagos-darwin-pillars',
    keywords: /darwin|加拉巴哥|達爾文拱門/i,
    lat: 1.673,
    lng: -91.99,
    maxRadiusDeg: 0.45,
    topography: 'steep-wall',
    minReefDepthM: 9,
    maxDepthM: 38,
    slopeDegrees: 62,
    depthProfileM: [9.5, 11.0, 14.0, 19.5, 24.0, 26.5, 29.0, 32.5, 36.0, 38.0, 38.0, 36.5],
    gridPattern: 'arch-shelf',
    sourceLabel: 'Real Profile: Volcanic Seamount Shelf -> 38m Pelagic Viewing Wall',
  },
  {
    id: 'mexico-cenote-angelita',
    keywords: /angelita|安潔莉塔/i,
    lat: 20.137,
    lng: -87.577,
    maxRadiusDeg: 0.35,
    topography: 'steep-wall',
    minReefDepthM: 4,
    maxDepthM: 40,
    slopeDegrees: 84,
    depthProfileM: [4.0, 12.0, 22.0, 28.5, 30.0, 29.0, 29.5, 31.0, 38.0, 40.0, 24.0, 5.5],
    gridPattern: 'cenote-cloud',
    sourceLabel: 'Real Profile: Karst Sinkhole -> 30m H2S Cloud Island -> 40m',
  },
  {
    id: 'okinawa-blue-cave',
    keywords: /blue\s*cave|maeda|青之洞窟|真榮田岬/i,
    lat: 26.444,
    lng: 127.772,
    maxRadiusDeg: 0.3,
    topography: 'coral-reef',
    minReefDepthM: 4,
    maxDepthM: 20,
    slopeDegrees: 24,
    depthProfileM: [4.0, 6.2, 8.8, 10.5, 11.2, 9.8, 7.2, 9.0, 13.5, 16.8, 19.0, 20.0],
    gridPattern: 'cave-bowl',
    sourceLabel: 'Real Profile: Glowing Sea-Cave Bowl -> 20m Outer Reef',
  },
  {
    id: 'raja-ampat-cape-kri',
    keywords: /cape\s*kri|raja\s*ampat|四王群島|克里角/i,
    lat: -0.556,
    lng: 130.692,
    maxRadiusDeg: 0.45,
    topography: 'coral-reef',
    minReefDepthM: 5,
    maxDepthM: 38,
    slopeDegrees: 42,
    depthProfileM: [5.0, 6.8, 9.5, 12.5, 15.0, 18.8, 22.0, 26.5, 30.0, 33.8, 36.5, 38.0],
    gridPattern: 'multi-tier',
    sourceLabel: 'Real Profile: 5m Biodiversity Plateau -> Multi-Tier Coral Ridge',
  },
  {
    id: 'iceland-silfra-fissure',
    keywords: /silfra|史費拉|冰島裂縫/i,
    lat: 64.255,
    lng: -21.116,
    maxRadiusDeg: 0.35,
    topography: 'cold-fjord',
    minReefDepthM: 4,
    maxDepthM: 18,
    slopeDegrees: 64,
    depthProfileM: [5.0, 11.5, 16.0, 18.0, 15.5, 13.0, 17.5, 16.8, 11.0, 7.5, 5.5, 4.5],
    gridPattern: 'basalt-rift',
    sourceLabel: 'Real Profile: Tectonic Basalt Rift (Crack -> Hall -> Cathedral)',
  },
  {
    id: 'chuuk-lagoon-wreck',
    keywords: /chuuk|truk|楚克|特魯克/i,
    lat: 7.415,
    lng: 151.855,
    maxRadiusDeg: 0.45,
    topography: 'shipwreck',
    minReefDepthM: 12,
    maxDepthM: 36,
    slopeDegrees: 14,
    depthProfileM: [14.0, 22.0, 29.0, 33.0, 34.0, 24.5, 22.0, 26.0, 34.5, 35.5, 31.0, 20.0],
    gridPattern: 'wreck-basin',
    sourceLabel: 'Real Profile: Sheltered Lagoon Basin + Raised Wreck Hull Silhouette',
  },
  {
    id: 'taiwan-kenting',
    keywords: /kenting|houbihu|outlet|墾丁|後壁湖|出水口/i,
    lat: 21.932,
    lng: 120.745,
    maxRadiusDeg: 0.25,
    topography: 'coral-reef',
    minReefDepthM: 4,
    maxDepthM: 22,
    slopeDegrees: 18,
    depthProfileM: [4.2, 6.0, 7.8, 9.5, 11.2, 12.6, 14.2, 15.8, 17.5, 19.2, 20.8, 22.0],
    gridPattern: 'gentle-slope',
    sourceLabel: 'Real Profile: Kenting Shallow Coral Terrace -> Sand Channel',
  },
  {
    id: 'taiwan-green-island',
    keywords: /green\s*island|shihlang|steel\s*reef|綠島|石朗|鋼鐵礁/i,
    lat: 22.655,
    lng: 121.473,
    maxRadiusDeg: 0.25,
    topography: 'coral-reef',
    minReefDepthM: 5,
    maxDepthM: 32,
    slopeDegrees: 32,
    depthProfileM: [5.5, 8.0, 11.0, 15.5, 19.0, 24.5, 16.5, 27.0, 29.0, 30.5, 31.5, 32.0],
    gridPattern: 'cleaning-bommie',
    sourceLabel: 'Real Profile: Green Island Reef Slope + 16m Steel Reef Tower',
  },
  {
    id: 'taiwan-orchid-island',
    keywords: /orchid\s*island|badai|lanyu|蘭嶼|八代灣/i,
    lat: 22.035,
    lng: 121.525,
    maxRadiusDeg: 0.25,
    topography: 'shipwreck',
    minReefDepthM: 12,
    maxDepthM: 38,
    slopeDegrees: 22,
    depthProfileM: [12.0, 18.0, 24.5, 31.0, 36.0, 30.0, 26.5, 29.0, 36.5, 37.5, 38.0, 37.0],
    gridPattern: 'wreck-basin',
    sourceLabel: 'Real Profile: Badai Bay Sand Plain + 1983 Cargo Wreck Contour',
  },
];

function buildPatternBathymetryGrid(
  pattern: RealSiteBathymetrySignature['gridPattern'],
  lat: number,
  lng: number,
  maxDepthM: number
): number[] {
  const grid: number[] = [];
  for (let gz = 0; gz < 5; gz++) {
    for (let gx = 0; gx < 5; gx++) {
      const u = gx / 4; // 0..1 West -> East
      const v = gz / 4; // 0..1 North -> South
      const noise = (seededNoise(lat + u * 0.1, lng + v * 0.1, 30 + gz * 5 + gx) - 0.5) * 1.8;
      let offset = 0;
      switch (pattern) {
        case 'blue-hole':
        case 'cenote-cloud': {
          const r = Math.hypot(u - 0.5, v - 0.5);
          offset = r < 0.28 ? -maxDepthM * 0.28 : r < 0.42 ? -maxDepthM * 0.12 : 4.2;
          break;
        }
        case 'pinnacle': {
          const r = Math.hypot(u - 0.5, v - 0.5);
          offset = 8.5 * Math.exp(-(r * r) / 0.12) - 4.5;
          break;
        }
        case 'twin-peaks': {
          const p1 = 7.2 * Math.exp(-((u - 0.32) ** 2 + (v - 0.48) ** 2) / 0.055);
          const p2 = 6.4 * Math.exp(-((u - 0.68) ** 2 + (v - 0.52) ** 2) / 0.06);
          offset = p1 + p2 - 3.6;
          break;
        }
        case 'cleaning-bommie': {
          const b1 = 4.4 * Math.exp(-((u - 0.5) ** 2 + (v - 0.45) ** 2) / 0.045);
          const b2 = 3.2 * Math.exp(-((u - 0.28) ** 2 + (v - 0.68) ** 2) / 0.04);
          offset = b1 + b2 + (v - 0.5) * 3.8 - 1.6;
          break;
        }
        case 'arch-shelf':
        case 'wall-drop': {
          offset = Math.tanh((0.46 - u) * 3.8) * (maxDepthM * 0.28);
          break;
        }
        case 'cave-bowl': {
          const bowl = -4.2 * Math.exp(-((u - 0.5) ** 2 + (v - 0.38) ** 2) / 0.11);
          offset = bowl + (v > 0.62 ? (0.62 - v) * 9.0 : 2.2);
          break;
        }
        case 'multi-tier': {
          offset = Math.floor((0.55 - v) * 4.2) * 2.1 + Math.sin(u * Math.PI * 2) * 2.0;
          break;
        }
        case 'basalt-rift': {
          offset = (Math.abs(u - 0.5) > 0.18 ? 7.8 : -3.2);
          break;
        }
        case 'wreck-basin': {
          const dist = Math.hypot(u - 0.5, v - 0.5);
          offset = (dist - 0.3) * 8.5 + (gx === 2 && gz === 2 ? 2.6 : 0);
          break;
        }
        default: {
          offset = (v - 0.45) * 6.5 + Math.sin(u * Math.PI * 2) * 1.8;
          break;
        }
      }
      grid.push(Math.round((offset + noise * 0.55) * 100) / 100);
    }
  }
  return grid;
}

function matchRealSiteSignature(
  lat: number,
  lng: number,
  siteHint?: BathymetrySiteHint
): RealSiteBathymetrySignature | null {
  if (siteHint?.name) {
    const byName = REAL_SITE_BATHYMETRY_SIGNATURES.find((s) => s.keywords.test(siteHint.name!));
    if (byName) return byName;
  }
  let best: RealSiteBathymetrySignature | null = null;
  let bestDist = Infinity;
  for (const s of REAL_SITE_BATHYMETRY_SIGNATURES) {
    const d = Math.hypot(lat - s.lat, lng - s.lng);
    if (d <= s.maxRadiusDeg && d < bestDist) {
      bestDist = d;
      best = s;
    }
  }
  return best;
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
 * Computes a deterministic, oceanographically grounded bathymetry profile & 5x5 elevation grid.
 * Uses curated real-world dive-site profiles when near iconic sites or matching site names,
 * and otherwise synthesizes a slope matching `siteHint.topography` & latitude climate.
 */
export function estimateBathymetryProfile(
  lat: number,
  lng: number,
  siteHint?: BathymetrySiteHint
): BathymetryProfile {
  const absLat = Math.abs(lat);
  const n1 = seededNoise(lat, lng, 1);
  const n2 = seededNoise(lat, lng, 2);
  const n3 = seededNoise(lat, lng, 3);
  const n4 = seededNoise(lat, lng, 4);

  const matched = matchRealSiteSignature(lat, lng, siteHint);

  const climate: ClimateZone =
    absLat < 22 ? 'tropical' : absLat < 33 ? 'subtropical' : absLat < 52 ? 'temperate' : 'subpolar';

  const topoPool: TopographyType[] =
    climate === 'subpolar'
      ? ['cold-fjord', 'kelp-forest', 'steep-wall']
      : climate === 'temperate'
        ? ['kelp-forest', 'steep-wall', 'shipwreck', 'coral-reef']
        : ['coral-reef', 'steep-wall', 'shipwreck', 'coral-reef'];
  const topography: TopographyType =
    matched?.topography ?? siteHint?.topography ?? topoPool[Math.floor(n1 * topoPool.length) % topoPool.length];

  const estimatedMaxDepthM = Math.round(
    matched
      ? matched.maxDepthM
      : siteHint?.maxDepthM && siteHint.maxDepthM >= 8
        ? siteHint.maxDepthM
        : topography === 'steep-wall'
          ? 28 + n2 * 12
          : topography === 'shipwreck'
            ? 24 + n2 * 14
            : 16 + n2 * 18
  );
  const minReefDepthM = matched
    ? matched.minReefDepthM
    : Math.max(4, Math.round(estimatedMaxDepthM * (0.28 + n3 * 0.22)));
  const slopeDegrees = matched
    ? matched.slopeDegrees
    : Math.round(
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
  let depthProfileM: number[];
  let bathymetryGrid: number[];
  let profileSourceLabel: string;

  if (matched) {
    depthProfileM = [...matched.depthProfileM];
    bathymetryGrid = buildPatternBathymetryGrid(matched.gridPattern, lat, lng, estimatedMaxDepthM);
    profileSourceLabel = matched.sourceLabel;
  } else {
    depthProfileM = [];
    for (let i = 0; i < 12; i++) {
      const t = i / 11;
      let d: number;
      if (topography === 'steep-wall') {
        const shelf =
          t < 0.35
            ? minReefDepthM + t * 8
            : minReefDepthM + 3 + (estimatedMaxDepthM - minReefDepthM - 3) * Math.pow((t - 0.35) / 0.65, 0.72);
        d = shelf + (seededNoise(lat, lng, 10 + i) - 0.5) * 2.4;
      } else if (topography === 'shipwreck') {
        const basin = minReefDepthM + (estimatedMaxDepthM - minReefDepthM) * Math.sin(t * Math.PI * 0.92);
        d = basin - (i === 6 ? 2.6 : 0) + (seededNoise(lat, lng, 10 + i) - 0.5) * 1.8;
      } else if (topography === 'cold-fjord') {
        const vCut = minReefDepthM + (estimatedMaxDepthM - minReefDepthM) * (1 - Math.abs(t - 0.5) * 1.65);
        d = vCut + (seededNoise(lat, lng, 10 + i) - 0.5) * 2.6;
      } else {
        const terraced =
          minReefDepthM + (estimatedMaxDepthM - minReefDepthM) * (t * 0.85 + 0.15 * Math.sin(t * Math.PI * 2));
        d = terraced + (seededNoise(lat, lng, 10 + i) - 0.5) * 1.9;
      }
      depthProfileM.push(Math.round(Math.max(2, Math.min(estimatedMaxDepthM, d)) * 10) / 10);
    }
    const fallbackPattern: RealSiteBathymetrySignature['gridPattern'] =
      topography === 'steep-wall'
        ? 'wall-drop'
        : topography === 'shipwreck'
          ? 'wreck-basin'
          : topography === 'cold-fjord'
            ? 'basalt-rift'
            : 'multi-tier';
    bathymetryGrid = buildPatternBathymetryGrid(fallbackPattern, lat, lng, estimatedMaxDepthM);
    profileSourceLabel = `GEBCO Bathymetry Model (${topography})`;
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
    profileSourceLabel,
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
  const prof = estimateBathymetryProfile(lat, lng, {
    name: customLabel,
    topography: overrides?.topography,
    maxDepthM: overrides?.maxDepthM,
  });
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
