import {
  BuoyancyState,
  ControlInputs,
  DiverProfile,
  EntryMethod,
  GearConfig,
  PhysicsState,
  SessionNitrogenState,
} from '../types/dive';
import { CYLINDERS, EXPOSURE_SUITS } from '../data/gear';

const SEAWATER_DENSITY_KG_PER_L = 1.025;
const AIR_DENSITY_KG_PER_L_STP = 0.001225;
const BCD_MAX_LITERS = 20.0;
const BCD_INFLATE_RATE_LS = 5.0;
const BCD_DEFLATE_RATE_LS = 7.2;
const BCD_LAG_SECONDS = 2.5; // 2-3 seconds realistic buoyancy response delay
const DRYSUIT_INFLATE_RATE_LS = 3.2;
const DRYSUIT_DEFLATE_RATE_LS = 3.8;
const SURFACE_AIR_CONSUMPTION_L_PER_MIN = 18.0; // SAC rate at rest

export interface AdminPhysicsOverrides {
  sacScale: number;
  bcdLagSeconds: number;
  swimSpeedScale: number;
  gearSpeedMult?: number;
  gearSacMult?: number;
  gearBatteryDrainMult?: number;
  gearCurrentResistMult?: number;
  gearNdlMult?: number;
  gearTrimStabilityMult?: number;
  gearTurnRateMult?: number;
}

export const DEFAULT_ADMIN_PHYSICS: AdminPhysicsOverrides = {
  sacScale: 1.0,
  bcdLagSeconds: BCD_LAG_SECONDS,
  swimSpeedScale: 1.0,
};

/**
 * Computes exact BCD air liters required for neutral buoyancy at current depth.
 */
export function computeNeutralBcdLiters(params: {
  profile: DiverProfile;
  gear: GearConfig;
  depthM: number;
  drysuitAirLiters: number;
  tankPressureBar: number;
}): number {
  const pressureATA = 1 + params.depthM / 10;
  const zeroBcdNet = computeNetBuoyancyKg({
    ...params,
    bcdAirLiters: 0,
    lungBuoyancyKg: 0,
  });
  const litersPerKg = 1 / Math.max(0.5, SEAWATER_DENSITY_KG_PER_L - AIR_DENSITY_KG_PER_L_STP * pressureATA);
  return clamp(-zeroBcdNet * litersPerKg, 0, BCD_MAX_LITERS);
}

export type ThermalWarningState = 'ok' | 'cold' | 'hot';

export function computeThermalWarning(suitId: string, waterTempC: number): ThermalWarningState {
  const suit = EXPOSURE_SUITS[suitId];
  if (!suit) return 'ok';
  const [minT, maxT] = suit.recommendedTempC;
  if (waterTempC < minT - 1.5) return 'cold';
  if (waterTempC > maxT + 1.5) return 'hot';
  return 'ok';
}

/**
 * Tunable speed & air consumption multipliers for Frog Kick vs Flutter Kick.
 */
export const KICK_STYLE_PARAMS = {
  frog: {
    speedMultiplier: 0.65, // Slower horizontal propulsion
    sacMultiplier: 0.78,   // More air-efficient in horizontal Trim
  },
  flutter: {
    speedMultiplier: 1.0,  // Faster standard propulsion
    sacMultiplier: 1.32,   // Higher air consumption
  },
} as const;

/**
 * Estimates baseline natural buoyancy of the diver's body in seawater (kg-force)
 * based on gender, height, and weight (BMI-derived body composition approximation).
 */
export function estimateDiverBodyBuoyancyKg(profile: DiverProfile): number {
  const heightM = Math.max(1.2, profile.heightCm / 100);
  const bmi = profile.weightKg / (heightM * heightM);

  // Baseline body fat % heuristic by gender & BMI
  const genderOffset =
    profile.gender === 'female' ? 0.9 : profile.gender === 'male' ? -0.3 : 0.3;
  // Higher BMI generally correlates with slightly more positive buoyancy in seawater
  const bmiContribution = (bmi - 22) * 0.18;

  // Typical unclothed human in seawater with normal lungs is ~ +0.4 to +2.2 kg
  return clamp(0.85 + genderOffset * 0.7 + bmiContribution * 0.8, 0.2, 2.8);
}

/**
 * Computes recommended ballast weight (kg) to achieve neutral buoyancy at 5m
 * with a near-empty tank (calibrated to realistic recreational weights).
 */
export function estimateRecommendedBallastKg(
  profile: DiverProfile,
  gear: GearConfig
): number {
  const suit = EXPOSURE_SUITS[gear.suitId];
  const cylinder = CYLINDERS[gear.cylinderId];
  const bodyB = estimateDiverBodyBuoyancyKg(profile);

  // At 5m (1.5 ATA), compressible suit buoyancy is reduced
  const pressure5m = 1.5;
  const suitB5m =
    suit.surfaceBuoyancyKg * (1 - suit.compressibleFraction) +
    (suit.surfaceBuoyancyKg * suit.compressibleFraction) / pressure5m;

  // Include drysuit trapped thermal air & heavier cold-water ballast margin (real drysuit diving needs ~10-13 kg)
  const drysuitAirB = suit.isDrysuit ? 1.5 * SEAWATER_DENSITY_KG_PER_L : 0;
  const drysuitExtraKg = suit.isDrysuit ? 3.2 : 0;
  const suitFactor = suit.isDrysuit ? 0.9 : 0.75;

  const totalPositive = bodyB + suitB5m * suitFactor + drysuitAirB + drysuitExtraKg + cylinder.emptyBuoyancyKg * 0.65;
  return Math.max(1.0, Math.round(totalPositive * 2) / 2);
}

export function computePressureGroup(nitrogenMin: number): string {
  const idx = clamp(Math.floor(nitrogenMin / 2.2), 0, 25);
  return String.fromCharCode(65 + idx); // A..Z
}

export function computeRecommendedSurfaceIntervalMin(
  nitrogenMin: number,
  maxDepthM: number
): number {
  if (nitrogenMin <= 0.15) return 15;
  return Math.round(clamp(20 + nitrogenMin * 2.4 + Math.max(0, maxDepthM - 12) * 0.9, 25, 180));
}

export function computeCurrentResidualNitrogenMin(
  session: SessionNitrogenState,
  nowMs: number = Date.now()
): number {
  if (session.residualNitrogenMin <= 0 || session.lastDiveEndMs === null) return 0;
  const surfaceMin = Math.max(0, (nowMs - session.lastDiveEndMs) / 60000);
  // Tissue off-gassing with ~60 min half-life while webpage remains open
  return session.residualNitrogenMin * Math.pow(0.5, surfaceMin / 60);
}

export function createInitialPhysicsState(
  profile: DiverProfile,
  gear: GearConfig,
  initialTempC: number,
  entryMethod: EntryMethod = 'boat',
  initialNitrogenMin: number = 0
): PhysicsState {
  const suit = EXPOSURE_SUITS[gear.suitId];
  // Starting cylinder pressure: 200 bar ± 10 bar (190 - 210 bar)
  const startPressureBar = Math.round(190 + Math.random() * 20);

  // Start at 8.0m depth (1.8 ATA) with depth-adjusted Boyle's law buoyancy & air consumption
  const startDepth = 8.0;
  const startPosZ = entryMethod === 'boat' ? 0 : 14;
  const startVertVel = entryMethod === 'boat' ? 0.55 : 0;
  const startATA = 1 + startDepth / 10; // 1.8 ATA

  const bcdAirLiters = entryMethod === 'boat' ? 3.2 : 4.0;
  const drysuitAirLiters = suit.isDrysuit ? 2.2 : 0;

  const netBuoyancyKg = computeNetBuoyancyKg({
    profile,
    gear,
    depthM: startDepth,
    bcdAirLiters,
    drysuitAirLiters,
    tankPressureBar: startPressureBar,
    lungBuoyancyKg: 0,
  });

  return {
    depthM: startDepth,
    pressureATA: startATA,
    verticalVelocityMs: startVertVel,
    forwardSpeedMs: 0,
    distanceTraveledM: 0,
    posX: 0,
    posZ: startPosZ,
    bcdAirLiters,
    effectiveBcdAirLiters: bcdAirLiters,
    bcdMaxLiters: BCD_MAX_LITERS,
    drysuitAirLiters,
    tankPressureBar: startPressureBar,
    netBuoyancyKg,
    buoyancyState: classifyBuoyancy(netBuoyancyKg),
    breathPhaseRad: 0,
    isExhaling: false,
    exertionSeconds: 0,
    lungBuoyancyKg: 0,
    elapsedSeconds: 0,
    waterTempC: initialTempC,
    effectiveCurrentAlongHeadingMs: 0,
    ambientLight: 0.9,
    isNightDive: false,
    lowVisibilityActive: false,
    surgeVerticalMs: 0,
    ndlMinutes: Math.max(5, 147 - initialNitrogenMin),
    ascentRateAlert: false,
    po2Bar: startATA * (profile.certification === 'nitrox' ? 0.32 : 0.21),
    po2Warning: false,
    modDepthM: profile.certification === 'nitrox' ? 33.7 : 56.7,
    cnsPercent: 0,
    lowAirWarning: 'none',
    flashlightBattery: 1.0,
    dpvBattery: 1.0,
    nitrogenMinutes: initialNitrogenMin,
  };
}

function computeNetBuoyancyKg(params: {
  profile: DiverProfile;
  gear: GearConfig;
  depthM: number;
  bcdAirLiters: number;
  drysuitAirLiters: number;
  tankPressureBar: number;
  lungBuoyancyKg: number;
  isFreshwater?: boolean;
}): number {
  const {
    profile,
    gear,
    depthM,
    bcdAirLiters,
    drysuitAirLiters,
    tankPressureBar,
    lungBuoyancyKg,
    isFreshwater = false,
  } = params;

  const pressureATA = 1 + depthM / 10;
  const suit = EXPOSURE_SUITS[gear.suitId];
  const cylinder = CYLINDERS[gear.cylinderId];

  // 1. Diver body natural buoyancy (freshwater is ~2.5% less buoyant than seawater)
  const freshwaterOffsetKg = isFreshwater ? -profile.weightKg * 0.025 : 0;
  const bodyB = estimateDiverBodyBuoyancyKg(profile) + freshwaterOffsetKg;

  // 2. Exposure suit buoyancy (Boyle's Law compression on neoprene gas bubbles)
  const suitNonCompressible =
    suit.surfaceBuoyancyKg * (1 - suit.compressibleFraction);
  const suitCompressible =
    (suit.surfaceBuoyancyKg * suit.compressibleFraction) / pressureATA;
  const suitB = suitNonCompressible + suitCompressible;

  // 3. Cylinder buoyancy interpolates linearly from full -> empty as air is consumed
  const pressureRatio = clamp(tankPressureBar / cylinder.maxPressureBar, 0, 1);
  const cylinderB =
    cylinder.emptyBuoyancyKg +
    (cylinder.fullBuoyancyKg - cylinder.emptyBuoyancyKg) * pressureRatio;

  // 4. BCD air buoyancy (displaced seawater minus negligible air mass).
  // In drysuit mode, chest inflate/deflate couples directly into bcdAirLiters so the BCD gauge,
  // donut wing, and buoyancy share one unified gas budget without double-counting lift.
  const bcdB = bcdAirLiters * (SEAWATER_DENSITY_KG_PER_L - AIR_DENSITY_KG_PER_L_STP * pressureATA);

  // 5. Any excess drysuit internal cushion beyond bcdAirLiters
  const drysuitExtraAir = suit.isDrysuit ? Math.max(0, drysuitAirLiters - bcdAirLiters) : 0;
  const drysuitB = drysuitExtraAir * (SEAWATER_DENSITY_KG_PER_L - AIR_DENSITY_KG_PER_L_STP * pressureATA);

  // 6. Lead ballast weight (lead density ~11.34 g/cm³, in seawater 1kg lead = ~ -0.91 kg net)
  const ballastB = -gear.ballastWeightKg * 0.91;

  return bodyB + suitB + cylinderB + bcdB + drysuitB + ballastB + lungBuoyancyKg;
}

export function classifyBuoyancy(netBuoyancyKg: number): BuoyancyState {
  if (netBuoyancyKg > 0.55) return 'Positive';
  if (netBuoyancyKg < -0.55) return 'Negative';
  return 'Neutral';
}

export interface StepPhysicsParams {
  state: PhysicsState;
  profile: DiverProfile;
  gear: GearConfig;
  controls: ControlInputs;
  dt: number;
  maxDepthM: number;
  /** Diver's horizontal yaw heading in radians (0 = -Z / North) */
  headingRad: number;
  /** Diver's vertical look pitch in radians (- = looking down, + = looking up) */
  pitchRad?: number;
  /** Current speed (m/s) and direction (degrees) */
  currentSpeedMs: number;
  currentDirectionDeg: number;
  waterTempC: number;
  ambientLight: number;
  isNightDive: boolean;
  lowVisibilityActive: boolean;
  /** Vertical ocean current surge (+ pushes down, - lifts up) */
  surgeVerticalMs: number;
  /** Elevation above sea level (m) for Altitude Diving atmospheric conversion */
  altitudeM?: number;
  /** True for freshwater lakes (Lake Motosu) */
  isFreshwater?: boolean;
  /** Optional admin tuning overrides */
  adminOverrides?: AdminPhysicsOverrides;
}

/**
 * Advances the real-time scuba buoyancy & movement simulation by `dt` seconds.
 */
export function stepDivePhysics(params: StepPhysicsParams): PhysicsState {
  const {
    state,
    profile,
    gear,
    controls,
    dt,
    maxDepthM,
    headingRad,
    pitchRad = 0,
    currentSpeedMs,
    currentDirectionDeg,
    waterTempC,
    ambientLight,
    isNightDive,
    lowVisibilityActive,
    surgeVerticalMs,
    altitudeM = 0,
    isFreshwater = false,
    adminOverrides = DEFAULT_ADMIN_PHYSICS,
  } = params;

  const safeDt = clamp(dt, 0.001, 0.1);
  const suit = EXPOSURE_SUITS[gear.suitId];
  const cylinder = CYLINDERS[gear.cylinderId];

  // Altitude Diving: surface pressure drops with elevation (~0.898 ATA at 900m Lake Motosu)
  const surfaceAta = Math.exp(-Math.max(0, altitudeM) / 8400);
  const prevATA = surfaceAta + state.depthM / 10;

  // 1. Continuous finning exertion tracking (ramps up air consumption when moving continuously)
  const isSwimming = controls.moveForward || controls.moveBackward;
  const exertionSeconds = isSwimming
    ? Math.min(20, state.exertionSeconds + safeDt)
    : Math.max(0, state.exertionSeconds - safeDt * 1.8);

  // Breathing cycle speeds up with sustained exertion (~12 to 20 breaths/min)
  const breathSpeed = 1.25 + (exertionSeconds / 20) * 0.85;
  const breathPhaseRad = (state.breathPhaseRad + safeDt * breathSpeed) % (Math.PI * 2);
  const lungBuoyancyKg = Math.sin(breathPhaseRad) * 0.5;
  // Exhale occurs during the second half of the breath cycle (PI .. 2*PI)
  const isExhaling = breathPhaseRad >= Math.PI && breathPhaseRad <= Math.PI * 1.85;

  // 2. BCD & Drysuit inflation/deflation
  let bcdAirLiters = state.bcdAirLiters;
  let drysuitAirLiters = state.drysuitAirLiters;
  let gasUsedFromTankLitersSurface = 0;

  const hasAir = state.tankPressureBar > 5;
  const isSurfaceSnorkel = state.depthM <= 1.0 && !controls.moveBackward;

  if (controls.bcdInflate && hasAir && bcdAirLiters < BCD_MAX_LITERS) {
    const added = Math.min(BCD_INFLATE_RATE_LS * safeDt, BCD_MAX_LITERS - bcdAirLiters);
    bcdAirLiters += added;
    gasUsedFromTankLitersSurface += added * prevATA;
  }
  if (controls.bcdDeflate && bcdAirLiters > 0) {
    bcdAirLiters = Math.max(0, bcdAirLiters - BCD_DEFLATE_RATE_LS * safeDt);
  }

  if (suit.isDrysuit) {
    // Drysuit chest inflate/deflate is coupled directly with BCD buoyancy air (bcdAirLiters)
    // so both the drysuit internal cushion and BCD gauge/wing respond together realistically.
    if (controls.drysuitInflate && hasAir && (bcdAirLiters < BCD_MAX_LITERS || drysuitAirLiters < suit.maxInternalAirLiters)) {
      const added = Math.min(
        DRYSUIT_INFLATE_RATE_LS * safeDt,
        Math.max(BCD_MAX_LITERS - bcdAirLiters, suit.maxInternalAirLiters - drysuitAirLiters)
      );
      bcdAirLiters = clamp(bcdAirLiters + added, 0, BCD_MAX_LITERS);
      drysuitAirLiters = clamp(drysuitAirLiters + added, 0, suit.maxInternalAirLiters);
      gasUsedFromTankLitersSurface += added * prevATA;
    }
    if (controls.drysuitDeflate && (bcdAirLiters > 0 || drysuitAirLiters > 0)) {
      const removed = DRYSUIT_DEFLATE_RATE_LS * safeDt;
      bcdAirLiters = Math.max(0, bcdAirLiters - removed);
      drysuitAirLiters = Math.max(0, drysuitAirLiters - removed);
    }
  }

  // 3. Delayed effective BCD air response (tunable via adminOverrides)
  const lagSec = Math.max(0.2, adminOverrides.bcdLagSeconds || BCD_LAG_SECONDS);
  const lagAlpha = 1 - Math.exp(-safeDt / lagSec);
  let effectiveBcdAirLiters =
    state.effectiveBcdAirLiters + (bcdAirLiters - state.effectiveBcdAirLiters) * lagAlpha;

  // 4. Air consumption (SAC rate * ATA * kickStyle * suit thickness * cold temp * heavy ballast)
  const kickParams = KICK_STYLE_PARAMS[controls.kickStyle];
  const suitSacMult = suit.isDrysuit ? 1.28 : suit.id === 'wetsuit-5mm' ? 1.14 : 1.0;
  const coldWaterSacMult = waterTempC < 15 ? 1.18 : waterTempC < 21 ? 1.08 : 1.0;
  const ballastDragMult = 1 + Math.max(0, gear.ballastWeightKg - 6) * 0.025;
  const suitSpeedMult =
    (suit.isDrysuit ? 0.76 : suit.id === 'wetsuit-5mm' ? 0.89 : 1.0) *
    Math.max(0.72, 1 - Math.max(0, gear.ballastWeightKg - 6) * 0.018);

  // Item 15: Hypothermia shivering (+25% SAC)
  const isColdHypothermia = computeThermalWarning(gear.suitId, waterTempC) === 'cold';
  const hypothermiaSacMult = isColdHypothermia ? 1.25 : 1.0;

  const baseExertion = isSwimming
    ? 1.55 + (exertionSeconds / 20) * 1.05
    : 1.0 + (exertionSeconds / 20) * 0.35;
  const currentEffortMult =
    isSwimming && currentSpeedMs > 0.45 ? 1 + Math.min(0.45, (currentSpeedMs - 0.45) * 0.35) : 1.0;
  const exertionFactor =
    (isSwimming ? baseExertion * kickParams.sacMultiplier : baseExertion) *
    suitSacMult *
    coldWaterSacMult *
    ballastDragMult *
    hypothermiaSacMult *
    currentEffortMult;
  // Item 1: Surface snorkel at <= 1.0m does not drain tank air
  const breathingLitersSurface = isSurfaceSnorkel
    ? 0
    : (SURFACE_AIR_CONSUMPTION_L_PER_MIN / 60) *
      prevATA *
      exertionFactor *
      (adminOverrides.sacScale || 1.0) *
      (adminOverrides.gearSacMult || 1.0) *
      safeDt;
  const totalSurfaceLitersUsed = breathingLitersSurface + gasUsedFromTankLitersSurface;
  const barDrop = totalSurfaceLitersUsed / cylinder.internalVolumeLiters;
  const tankPressureBar = Math.max(0, state.tankPressureBar - barDrop);

  // Flashlight battery drain: 30 min (1800s) on low, 15 min (900s) on high
  const batteryDrainPerSec =
    (controls.flashlightMode === 'high'
      ? 1 / 900
      : controls.flashlightMode === 'low'
        ? 1 / 1800
        : 0) * (adminOverrides.gearBatteryDrainMult || 1.0);
  const flashlightBattery = Math.max(0, state.flashlightBattery - batteryDrainPerSec * safeDt);

  // DPV (Underwater Scooter) battery drain & thrust boost
  const dpvDrainRates: Record<1 | 2 | 3, number> = {
    1: 1 / 1200, // 20 min
    2: 1 / 720,  // 12 min
    3: 1 / 420,  // 7 min
  };
  const dpvSpeedMults: Record<1 | 2 | 3, number> = {
    1: 1.75,
    2: 2.45,
    3: 3.25,
  };
  const dpvMoving =
    controls.dpvEnabled && state.dpvBattery > 0 && (controls.moveForward || controls.moveBackward);
  const dpvBattery = clamp(
    state.dpvBattery - (dpvMoving ? dpvDrainRates[controls.dpvSpeedLevel] * safeDt : 0),
    0,
    1
  );
  const dpvActive = controls.dpvEnabled && dpvBattery > 0;
  const dpvMult = dpvActive ? dpvSpeedMults[controls.dpvSpeedLevel] : 1.0;

  // 5. Net buoyancy & pronounced vertical ascent/descent with quadratic water drag
  const netBuoyancyKg = computeNetBuoyancyKg({
    profile,
    gear,
    depthM: state.depthM,
    bcdAirLiters: effectiveBcdAirLiters,
    drysuitAirLiters,
    tankPressureBar,
    lungBuoyancyKg,
    isFreshwater,
  });

  // Gentler upward buoyancy response so ascent speed is smooth & controllable;
  // Trim stability gear (backplate/wing, trim pockets, RK3 fins) dampens unwanted vertical bobbing
  const trimStab = clamp(adminOverrides.gearTrimStabilityMult ?? 1.0, 1.0, 1.9);
  const effectiveMassKg = Math.max(45, (profile.weightKg + gear.ballastWeightKg + 18) * 0.62);
  const rawBuoyancyAccel = (-netBuoyancyKg * 9.81) / effectiveMassKg;
  const buoyancyAccelMs2 = rawBuoyancyAccel < 0 ? rawBuoyancyAccel * 0.72 : rawBuoyancyAccel;
  const ascentDragMult = state.verticalVelocityMs < 0 ? 1.45 : 1.0;
  const verticalDragAccel =
    (-Math.sign(state.verticalVelocityMs) *
      state.verticalVelocityMs *
      state.verticalVelocityMs *
      1.15 -
      state.verticalVelocityMs * 0.72 * trimStab) *
    ascentDragMult;

  let verticalVelocityMs =
    state.verticalVelocityMs + (buoyancyAccelMs2 + verticalDragAccel) * safeDt;
  verticalVelocityMs = clamp(verticalVelocityMs + surgeVerticalMs * safeDt * 1.4, -1.35, 2.2);

  // Flutter kick cannot move backward; only Frog kick (or DPV) allows backward movement
  const allowBackward = controls.kickStyle === 'frog' || dpvActive;
  const speedScale = (adminOverrides.swimSpeedScale || 1.0) * (adminOverrides.gearSpeedMult || 1.0);
  const swimThrustPre = controls.moveForward
    ? 1.55 * kickParams.speedMultiplier * suitSpeedMult * dpvMult * speedScale
    : controls.moveBackward && allowBackward
      ? -1.45 * kickParams.speedMultiplier * suitSpeedMult * (dpvActive ? dpvMult * 0.75 : 1) * speedScale
      : 0;
  // Item 2: Swimming downward cannot overcome strong positive buoyancy (> +3.5 kg)
  const rawSwimVerticalMs = -Math.sin(pitchRad) * swimThrustPre * 1.28;
  const cappedSwimVerticalMs =
    rawSwimVerticalMs > 0 && netBuoyancyKg > 3.5 ? rawSwimVerticalMs * 0.15 : rawSwimVerticalMs;
  const swimVerticalMs =
    cappedSwimVerticalMs < 0 ? cappedSwimVerticalMs * 0.75 : cappedSwimVerticalMs;

  let depthM = state.depthM + (verticalVelocityMs + swimVerticalMs) * safeDt;
  if (depthM <= 0.0) {
    depthM = 0.0;
    if (verticalVelocityMs < 0) verticalVelocityMs = 0;
  } else if (depthM >= maxDepthM) {
    depthM = maxDepthM;
    if (verticalVelocityMs > 0) verticalVelocityMs = 0;
  }

  // 6. Boyle's law expansion/compression of trapped BCD & Drysuit air as depth changes
  const newATA = 1 + depthM / 10;
  const pressureScale = prevATA / newATA;
  bcdAirLiters = clamp(bcdAirLiters * pressureScale, 0, BCD_MAX_LITERS);
  effectiveBcdAirLiters = clamp(effectiveBcdAirLiters * pressureScale, 0, BCD_MAX_LITERS);
  if (suit.isDrysuit) {
    drysuitAirLiters = clamp(
      drysuitAirLiters * pressureScale,
      0,
      suit.maxInternalAirLiters
    );
  }

  // 6. Horizontal finning + Ocean Current vector (attenuated by reef hook / Jet Fin / heavy trim gear)
  const currentResist = clamp(adminOverrides.gearCurrentResistMult ?? 1.0, 0.4, 1.0);
  const currentRad = (currentDirectionDeg * Math.PI) / 180;
  const currentVx = Math.sin(currentRad) * currentSpeedMs * currentResist;
  const currentVz = -Math.cos(currentRad) * currentSpeedMs * currentResist;

  const forwardDirX = Math.sin(headingRad);
  const forwardDirZ = -Math.cos(headingRad);

  const effectiveCurrentAlongHeadingMs =
    currentVx * forwardDirX + currentVz * forwardDirZ;

  const swimThrust = controls.moveForward
    ? 1.55 * kickParams.speedMultiplier * suitSpeedMult * dpvMult * speedScale
    : controls.moveBackward && allowBackward
      ? -1.45 * kickParams.speedMultiplier * suitSpeedMult * (dpvActive ? dpvMult * 0.75 : 1) * speedScale
      : 0;

  // Item 11: Heavy steel tank & ballast slow horizontal acceleration response
  const heavyInertiaRate = gear.cylinderId === 'steel-hp100' || gear.ballastWeightKg > 7 ? 2.2 : 3.5;
  const targetForwardSpeed = swimThrust + effectiveCurrentAlongHeadingMs;
  const forwardSpeedMs =
    state.forwardSpeedMs +
    (targetForwardSpeed - state.forwardSpeedMs) * Math.min(1, safeDt * heavyInertiaRate);

  const worldVx = forwardDirX * swimThrust + currentVx;
  const worldVz = forwardDirZ * swimThrust + currentVz;

  // Keep diver within expanded 185m exploration radius
  const nextX = clamp(state.posX + worldVx * safeDt, -185, 185);
  const nextZ = clamp(state.posZ + worldVz * safeDt, -185, 185);
  const stepDist = Math.hypot(nextX - state.posX, nextZ - state.posZ);

  // Altitude Diving: theoretical ocean-equivalent depth = depthM / surfaceAta
  const altitudeEqDepth = altitudeM > 50 ? depthM / surfaceAta : depthM;
  // PADI RDP / Buhlmann-style NDL with Equivalent Air Depth (EAD) for EANx32 Nitrox
  const eadDepth =
    profile.certification === 'nitrox'
      ? Math.max(1, ((altitudeEqDepth + 10) * (1 - 0.32)) / 0.79 - 10)
      : altitudeEqDepth;
  const ndlTableCap =
    eadDepth <= 10
      ? 205
      : eadDepth <= 12
        ? 147
        : eadDepth <= 15
          ? 85
          : eadDepth <= 18
            ? 56
            : eadDepth <= 21
              ? 45
              : eadDepth <= 24
                ? 37
                : eadDepth <= 27
                  ? 25
                  : eadDepth <= 30
                    ? 20
                    : eadDepth <= 35
                      ? 14
                      : 9;
  const ndlMult = clamp(adminOverrides.gearNdlMult ?? 1.0, 1.0, 1.6);
  const nitroRate = (0.32 + eadDepth / 14) * (profile.certification === 'nitrox' ? 0.82 : 1.0) / ndlMult;
  const nitrogenMinutes = state.nitrogenMinutes + (safeDt / 60) * nitroRate;
  const targetNdl = Math.max(0, ndlTableCap * ndlMult - nitrogenMinutes * 0.75);
  // Smoothly converge NDL toward current depth's limit (recovers when ascending to shallower water)
  const ndlMinutes = clamp(
    state.ndlMinutes + (targetNdl - state.ndlMinutes) * Math.min(1, safeDt * 0.45),
    0,
    205
  );
  const totalVerticalSpeed = verticalVelocityMs + swimVerticalMs;
  const isHoveringNeutral =
    state.buoyancyState === 'Neutral' &&
    !controls.moveForward &&
    !controls.bcdInflate &&
    !(suit.isDrysuit && controls.drysuitInflate);
  const rawFastAscent = !isHoveringNeutral && depthM > 1.5 && totalVerticalSpeed < -0.36;
  const consecutiveFastAscentSec = rawFastAscent
    ? (state.consecutiveFastAscentSec || 0) + safeDt
    : 0;
  const ascentRateAlert =
    !isHoveringNeutral &&
    depthM > 1.5 &&
    (consecutiveFastAscentSec >= 0.85 || totalVerticalSpeed < -0.55);
  const forcedDecompHold = Boolean(state.forcedDecompHold || consecutiveFastAscentSec >= 3.2);
  const o2Fraction = profile.certification === 'nitrox' ? 0.32 : 0.21;
  const modDepthM = Math.round(((1.4 / o2Fraction - surfaceAta) * 10) * 10) / 10;
  const po2Bar = (surfaceAta + depthM / 10) * o2Fraction;
  const cnsRatePerMin = po2Bar > 1.6 ? 2.2 : po2Bar > 1.4 ? 0.85 : po2Bar > 1.0 ? 0.35 : 0.08;
  const cnsPercent = Math.min(100, (state.cnsPercent || 0) + (safeDt / 60) * cnsRatePerMin);
  const po2Warning = po2Bar > 1.40;
  const po2Critical = po2Bar > 1.60;
  const outOfAirEmergency = tankPressureBar <= 5;
  const drysuitSqueeze = suit.isDrysuit && depthM > 12 && drysuitAirLiters < 0.8;
  const lowAirWarning: PhysicsState['lowAirWarning'] =
    tankPressureBar <= 50 ? 'critical' : tankPressureBar <= 70 ? 'reserve' : 'none';

  return {
    depthM,
    pressureATA: newATA,
    verticalVelocityMs,
    totalVerticalVelocityMs: totalVerticalSpeed,
    forwardSpeedMs,
    distanceTraveledM: state.distanceTraveledM + stepDist,
    posX: nextX,
    posZ: nextZ,
    bcdAirLiters,
    effectiveBcdAirLiters,
    bcdMaxLiters: BCD_MAX_LITERS,
    drysuitAirLiters,
    tankPressureBar,
    netBuoyancyKg,
    buoyancyState: classifyBuoyancy(netBuoyancyKg),
    breathPhaseRad,
    isExhaling,
    exertionSeconds,
    lungBuoyancyKg,
    elapsedSeconds: state.elapsedSeconds + safeDt,
    waterTempC,
    effectiveCurrentAlongHeadingMs,
    ambientLight,
    isNightDive,
    lowVisibilityActive,
    surgeVerticalMs,
    ndlMinutes,
    ascentRateAlert,
    po2Bar,
    po2Warning,
    po2Critical,
    modDepthM,
    cnsPercent,
    outOfAirEmergency,
    drysuitSqueeze,
    forcedDecompHold,
    consecutiveFastAscentSec,
    lowAirWarning,
    flashlightBattery,
    dpvBattery,
    nitrogenMinutes,
  };
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}
