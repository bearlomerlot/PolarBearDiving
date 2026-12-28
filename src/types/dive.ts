export type Gender = 'female' | 'male' | 'non-binary';
export type CertificationLevel = 'dsd' | 'ow' | 'aow' | 'deep' | 'nitrox';

export const CERT_MAX_DEPTH_M: Record<CertificationLevel, number> = {
  dsd: 12,
  ow: 18,
  aow: 30,
  deep: 40,
  nitrox: 33,
};

export interface DiverProfile {
  name: string;
  gender: Gender;
  certification: CertificationLevel;
  heightCm: number;
  weightKg: number;
}

export type RarityTier = 'common' | 'uncommon' | 'rare' | 'legendary';

export type CurrentChallengeLevel = 'mild' | 'moderate' | 'strong' | 'washing-machine';

export interface CurrentChallengeState {
  status: 'pending' | 'active' | 'completed';
  level: CurrentChallengeLevel;
  neutralSecondsHeld: number;
  targetSeconds: number;
  rewardPoints: number;
  verticalSurgeForce: number;
}

export interface LeaderboardEntry {
  id: string;
  diverName: string;
  totalScore: number;
  rarestSpeciesName: string;
  rarestTier: RarityTier;
  siteName: string;
  date: string;
}

export type SuitType = 'wetsuit-3mm' | 'wetsuit-5mm' | 'drysuit';

export interface ExposureSuitSpec {
  id: SuitType;
  name: string;
  description: string;
  /** Positive buoyancy at surface (1 ATA) in kg-force equivalent */
  surfaceBuoyancyKg: number;
  /** Fraction of suit buoyancy that compresses with Boyle's law (neoprene gas bubbles or internal air) */
  compressibleFraction: number;
  /** Whether the diver can inject/vent air into the suit (drysuit) */
  isDrysuit: boolean;
  /** Max internal air volume in liters (for drysuit) */
  maxInternalAirLiters: number;
  /** Thermal comfort range in °C */
  recommendedTempC: [number, number];
}

export type CylinderType = 'al80' | 'steel-hp100';

export interface CylinderSpec {
  id: CylinderType;
  name: string;
  description: string;
  /** Internal water volume in liters */
  internalVolumeLiters: number;
  /** Working pressure when full in bar */
  maxPressureBar: number;
  /** Buoyancy in seawater when full (kg, negative = sinks) */
  fullBuoyancyKg: number;
  /** Buoyancy in seawater when near-empty (~35 bar) (kg, positive = floats) */
  emptyBuoyancyKg: number;
}

export interface GearConfig {
  suitId: SuitType;
  cylinderId: CylinderType;
  ballastWeightKg: number;
}

export type BuoyancyState = 'Positive' | 'Neutral' | 'Negative';

export type FlashlightMode = 'off' | 'low' | 'high';

export type KickStyle = 'frog' | 'flutter';

export type SafetyStopPhase = 'idle' | 'guiding' | 'counting' | 'completed';
export type DsmbColor = 'none' | 'orange' | 'yellow';

export interface SafetyStopState {
  phase: SafetyStopPhase;
  remainingSeconds: number; // 180s countdown
  maxDepthReachedM: number;
  inZone: boolean;
  dsmbChoice: DsmbColor;
  dsmbDeployed: boolean;
}

export type TopographyType =
  | 'coral-reef'
  | 'steep-wall'
  | 'shipwreck'
  | 'kelp-forest'
  | 'cold-fjord';

export type ClimateZone = 'tropical' | 'subtropical' | 'temperate' | 'subpolar';

export type EntryMethod = 'boat' | 'shore';
export type WeatherType = 'sunny' | 'cloudy' | 'overcast' | 'stormy';
export type DiverRole = 'guide' | 'participant' | 'sweep';
export type CurrentStrengthLevel = 'none' | 'weak' | 'moderate' | 'strong' | 'extreme';
export type CurrentPatternType = 'against' | 'with' | 'up-down' | 'washing-machine';
export type UiFontMode = 'young' | 'presbyopia';
export type GameMode = 'standard' | 'zen' | 'instructor' | 'rescue';
export type PhotoFilterMode = 'natural' | 'red-filter' | 'vivid';

export interface CustomMapConfig {
  useCustomMap: boolean;
  currentStrength: CurrentStrengthLevel;
  currentPattern: CurrentPatternType;
  visibilityM: number; // 5..50
}

export interface DivePlanConfig {
  entryMethod: EntryMethod;
  diveDate: string; // YYYY-MM-DD
  diveTime: string; // HH:MM
  weather: WeatherType;
  buddyCount: number; // >= 1
  diverRole: DiverRole;
  /** Default false: use on-screen Forward/Backward buttons; true: GPS + Pedometer exploration */
  gpsModeEnabled: boolean;
  /** Play mode: standard, zen (no air/penalty), instructor demo, or standalone rescue diver training */
  gameMode: GameMode;
}

export interface VideoReference {
  id: string;
  label: string;
  youtubeVideoId: string;
  youtubeUrl: string;
}

export interface PanoramaSource {
  /** YouTube 360° video ID (e.g., eKumVFvGHFA) */
  youtubeVideoId?: string;
  /** Full reference URL */
  youtubeUrl?: string;
  /** Multiple reference videos */
  referenceVideos?: VideoReference[];
  /** Optional local equirectangular MP4/WebM URL */
  localVideoUrl?: string;
  /** Procedural fallback palette */
  palette: {
    surface: string;
    midwater: string;
    deep: string;
    seabed: string;
    sunbeam: string;
  };
}

export interface BlenderAssetPlacement {
  id: string;
  name: string;
  /** Path under /models/*.glb — falls back to procedural 3D mesh if file is not present */
  glbPath: string;
  fallbackKind: 'coral-arch' | 'shipwreck-hull' | 'cavern-wall' | 'kelp-cluster' | 'relic-anchor';
  position: [number, number, number];
  rotation: [number, number, number];
  scale: number;
  description: string;
  /** If true, reveals extra detail/glow when illuminated by flashlight */
  flashlightReactive?: boolean;
}

export interface DiveSite {
  id: string;
  name: string;
  region: string;
  latitude: number; // -90 to +90
  longitude?: number; // -180 to +180
  climate: ClimateZone;
  topography: TopographyType;
  maxDepthM: number;
  /** Optional 5x5 bathymetry elevation offset grid (meters) sampled from nautical chart coordinates */
  bathymetryGrid?: number[];
  /** Elevation above sea level in meters (for Altitude Diving physics) */
  altitudeM?: number;
  /** True for freshwater lakes (2.5% less buoyant than seawater) */
  isFreshwater?: boolean;
  /** Base surface temperature in warmest month (°C) */
  summerSurfaceTempC: number;
  /** Base surface temperature in coldest month (°C) */
  winterSurfaceTempC: number;
  /** Depth where thermocline begins (m) */
  thermoclineDepthM: number;
  /** Temperature drop across thermocline (°C) */
  thermoclineDropC: number;
  /** Visibility in meters (affects fog density) */
  visibilityM: number;
  /** Base current speed in m/s */
  baseCurrentSpeedMs: number;
  /** Current direction in degrees (0 = North / forward, 90 = East, 180 = South / against) */
  currentDirectionDeg: number;
  description: string;
  culturalHistory?: string;
  panorama: PanoramaSource;
  landmarks: BlenderAssetPlacement[];
  isRandomSite?: boolean;
}

export type OceanBasin =
  | 'indo-pacific'
  | 'eastern-pacific'
  | 'atlantic-caribbean'
  | 'north-atlantic-arctic'
  | 'red-sea'
  | 'freshwater';

export interface MarineSpecies {
  id: string;
  commonName: string;
  scientificName: string;
  description: string;
  depthRangeM: [number, number];
  tempRangeC: [number, number];
  /** Absolute latitude range [minAbsLat, maxAbsLat] for biogeographic realism */
  latRange?: [number, number];
  /** Ocean basins where this species naturally occurs */
  oceanBasins?: OceanBasin[];
  /** True for freshwater lake/cenote species (never spawned in saltwater oceans) */
  isFreshwater?: boolean;
  topographies: TopographyType[];
  /** Months (1-12) when species is present */
  activeMonths: number[];
  /** True if nocturnal / crevice dweller requiring flashlight to spot clearly */
  requiresFlashlight: boolean;
  /** Rarity tier & base photography points */
  rarity: RarityTier;
  baseScore: number;
  /** Real-world reference photo URL (Wikimedia Commons) */
  photoUrl: string;
  /** Visual color for 3D procedural sprite/mesh */
  colorHex: string;
  accentHex: string;
  sizeM: number;
  behavior: 'cruising' | 'hovering' | 'crevice' | 'schooling';
  funFact: string;
}

export interface SpawnedSpeciesInstance {
  instanceId: string;
  species: MarineSpecies;
  position: [number, number, number];
  discovered: boolean;
  illuminated: boolean;
}

export interface ControlInputs {
  bcdInflate: boolean;
  bcdDeflate: boolean;
  drysuitInflate: boolean;
  drysuitDeflate: boolean;
  moveForward: boolean;
  moveBackward: boolean;
  turnLeft: boolean;
  turnRight: boolean;
  dpvEnabled: boolean;
  dpvSpeedLevel: 1 | 2 | 3;
  flashlightMode: FlashlightMode;
  kickStyle: KickStyle;
}

export interface PhysicsState {
  depthM: number;
  pressureATA: number;
  verticalVelocityMs: number;
  /** True combined vertical velocity (buoyancy + swimming pitch vector) */
  totalVerticalVelocityMs?: number;
  forwardSpeedMs: number;
  /** Horizontal travel progress along the dive site (meters) */
  distanceTraveledM: number;
  /** World X/Z position in 3D space */
  posX: number;
  posZ: number;
  /** Current BCD air volume at ambient pressure (liters) */
  bcdAirLiters: number;
  /** Delayed effective BCD air volume (~2.5s lag for realistic buoyancy response) */
  effectiveBcdAirLiters: number;
  /** Max BCD air volume (liters) */
  bcdMaxLiters: number;
  /** Current Drysuit air volume at ambient pressure (liters) */
  drysuitAirLiters: number;
  /** Remaining tank pressure (bar) */
  tankPressureBar: number;
  /** Net buoyancy in kg-force (+ floats up, - sinks down) */
  netBuoyancyKg: number;
  buoyancyState: BuoyancyState;
  /** Current breathing phase (0 to 2*PI) */
  breathPhaseRad: number;
  /** True on the frame/phase when diver is exhaling bubbles */
  isExhaling: boolean;
  /** Accumulated continuous finning seconds (accelerates air consumption) */
  exertionSeconds: number;
  /** Instantaneous lung buoyancy contribution (kg) */
  lungBuoyancyKg: number;
  /** Elapsed dive time in seconds */
  elapsedSeconds: number;
  /** Water temperature at current depth (°C) */
  waterTempC: number;
  /** Effective current speed along diver's facing direction (+ = tailwind, - = headwind) */
  effectiveCurrentAlongHeadingMs: number;
  /** Ambient light level (0..1, near 0 at night) */
  ambientLight: number;
  /** Whether current dive time is night */
  isNightDive: boolean;
  /** Sudden turbidity/silt drop active (requires flashlight to score!) */
  lowVisibilityActive: boolean;
  /** Current challenge vertical surge velocity offset */
  surgeVerticalMs: number;
  /** Simplified PADI RDP remaining No-Decompression Limit (minutes) */
  ndlMinutes: number;
  /** True when ascending faster than 18 m/min (0.30 m/s) */
  ascentRateAlert: boolean;
  /** Oxygen partial pressure in bar (relevant for Nitrox EANx 32) */
  po2Bar: number;
  /** True when PO2 exceeds 1.40 bar */
  po2Warning: boolean;
  /** True when PO2 exceeds 1.60 bar (CNS toxicity lock) */
  po2Critical?: boolean;
  /** Maximum Operating Depth (m) for current gas mix */
  modDepthM?: number;
  /** Cumulative CNS oxygen toxicity (%) */
  cnsPercent?: number;
  /** True when tank <= 5 bar */
  outOfAirEmergency?: boolean;
  /** True when drysuit has insufficient air > 12m */
  drysuitSqueeze?: boolean;
  /** True when continuous fast ascent > 3s forces mandatory 5m hold */
  forcedDecompHold?: boolean;
  consecutiveFastAscentSec?: number;
  /** Tank air reserve alert level */
  lowAirWarning: 'none' | 'reserve' | 'critical';
  /** Remaining flashlight battery (0..1; 30 min on low, 15 min on high) */
  flashlightBattery: number;
  /** Remaining DPV underwater scooter battery (0..1) */
  dpvBattery: number;
  /** Cumulative residual + dive nitrogen loading time (minutes), persists while page stays open */
  nitrogenMinutes: number;
}

export interface SessionNitrogenState {
  diveCount: number;
  residualNitrogenMin: number;
  lastDiveEndMs: number | null;
  recommendedSitMin: number;
  pressureGroup: string;
}
