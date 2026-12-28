import * as THREE from 'three';
import { DiverInstanceHandle } from './diverModelLoader';

function clamp01(x: number): number {
  return x < 0 ? 0 : x > 1 ? 1 : x;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

interface DiverAnimState {
  lastT: number;
  frogCycle: number;
  flutterPhase: number;
  ampSmooth: number;
  headYawSmooth: number;
  headPitchSmooth: number;
  turnSmooth: number;
  surgeSmooth: number;
}

const ANIM_STATE_MAP = new WeakMap<DiverInstanceHandle, DiverAnimState>();

function getOrCreateState(handle: DiverInstanceHandle, t: number, phaseOffset: number): DiverAnimState {
  let st = ANIM_STATE_MAP.get(handle);
  if (!st) {
    st = {
      lastT: t,
      frogCycle: ((phaseOffset * 0.17) % 1 + 1) % 1,
      flutterPhase: phaseOffset,
      ampSmooth: 0.3,
      headYawSmooth: 0,
      headPitchSmooth: -0.14,
      turnSmooth: 0,
      surgeSmooth: 0,
    };
    ANIM_STATE_MAP.set(handle, st);
  }
  return st;
}

export interface DiverAnimParams {
  t: number;
  phaseOffset?: number;
  kickStyle: 'frog' | 'flutter';
  isMoving: boolean;
  isReversing?: boolean;
  breathPhaseRad?: number;
  flashlightOn?: boolean;
  turnDir?: number; // -1 left, 0 straight, +1 right
  drysuitLegGasHigh?: boolean;
  lookPitchRad?: number;
  verticalVelocityMs?: number;
  dpvEnabled?: boolean;
  gender?: 'male' | 'female' | 'non-binary';
  hasCameraRig?: boolean;
  currentAlongHeadingMs?: number;
  isExhaling?: boolean;
  buoyancyState?: 'Positive' | 'Neutral' | 'Negative';
  depthM?: number;
  inLowVis?: boolean;
  tankPressureBar?: number;
  allowComputerGlance?: boolean;
  activeSignalId?: string | null;
  activeSignalAgeSec?: number;
  isAdjustingBcd?: boolean;
  equalizeAgeSec?: number;
}

export interface DiverAnimTelemetry {
  isPowerStroke: boolean;
  frogCycle: number;
  surgeImpulse: number;
  finFlexLoad: number; // -1 (back-kick forward scoop) .. 0 (glide) .. +1 (forward power sweep)
  reverseSurge: boolean;
  bodyPitchOffsetRad: number;
  surgeOffsetZ: number;
  pelvicRollRad: number;
}

/**
 * Biomechanical Scuba Diver Animation Engine (v6.5.0)
 *
 * Upgraded with continuous phase integration (zero leg snap when starting/stopping!),
 * GUE/PADI Master Instructor 4-Phase Frog Kick biomechanics, asymmetric modified frog-turn
 * footwork (outside leg sweeps wider while inside leg pivots), and hydrodynamic banking
 * counter-balance between spine, arms, and head:
 *   - Phase 1 (0.00–0.29): Recovery / Low-Drag Draw-Up (knees flex to ~88°, ankles feather edge-first then evert)
 *   - Phase 2 (0.29–0.53): Power Catch & Outward-Backward Sweep (hips abduct, knees extend powerfully, fins flex under load)
 *   - Phase 3 (0.53–0.67): Inward Squeeze & Vortex Snap (hips adduct cleanly together, ankles plantarflex)
 *   - Phase 4 (0.67–1.00): Streamlined Horizontal Glide Pause (33% effortless trim glide on momentum!)
 */
export function animateDiverBiomechanics(
  handle: DiverInstanceHandle,
  params: DiverAnimParams
): DiverAnimTelemetry {
  const {
    t,
    phaseOffset = 0,
    kickStyle,
    isMoving,
    isReversing = false,
    breathPhaseRad = t * 1.15 + phaseOffset,
    flashlightOn = false,
    turnDir = 0,
    drysuitLegGasHigh = false,
    lookPitchRad = 0,
    verticalVelocityMs = 0,
    dpvEnabled = false,
    gender = 'male',
    hasCameraRig = false,
    currentAlongHeadingMs = 0,
    isExhaling = false,
    buoyancyState = 'Neutral',
    depthM = 8,
    inLowVis = false,
    tankPressureBar = 180,
    allowComputerGlance = false,
    activeSignalId = null,
    activeSignalAgeSec = 99,
    isAdjustingBcd = false,
    equalizeAgeSec = 99,
  } = params;

  // Update 18/20: LPI inflator-hold reach & Valsalva ear-equalization gesture envelopes
  const bcdReachBlend = isAdjustingBcd && !dpvEnabled ? 0.92 : 0;
  const eqBlend =
    equalizeAgeSec >= 0 && equalizeAgeSec <= 1.2
      ? smoothstep(0.0, 0.22, equalizeAgeSec) * (1.0 - smoothstep(0.82, 1.2, equalizeAgeSec))
      : 0;

  const lowAirStress = tankPressureBar < 60 ? clamp01((60 - tankPressureBar) / 35) : 0;
  const breathAmpMult = 1.0 + lowAirStress * 0.48;
  // Subtle periodic wrist dive-computer & left-hip SPG check glance while calmly hovering
  const glancePhase = (t + phaseOffset * 3.1) % 22.0;
  const glanceGate =
    allowComputerGlance && !isMoving && !isReversing && !dpvEnabled && !flashlightOn && glancePhase > 18.4 && glancePhase < 21.0
      ? Math.sin(((glancePhase - 18.4) / 2.6) * Math.PI)
      : 0;
  const spgPhase = (t + phaseOffset * 2.3 + 9.0) % 22.0;
  const spgGlanceGate =
    allowComputerGlance && tankPressureBar < 130 && !isMoving && !isReversing && !dpvEnabled && !flashlightOn && spgPhase > 18.6 && spgPhase < 21.2
      ? Math.sin(((spgPhase - 18.6) / 2.6) * Math.PI)
      : 0;

  // Update 9/20: Interactive 3P underwater hand-signal envelope (0..2.2s smooth raise & return)
  const sigBlend =
    activeSignalId && activeSignalAgeSec >= 0 && activeSignalAgeSec <= 2.2
      ? smoothstep(0.0, 0.28, activeSignalAgeSec) * (1.0 - smoothstep(1.65, 2.2, activeSignalAgeSec))
      : 0;
  const isAirSig =
    activeSignalId === 'air-check' || activeSignalId === 'half-air' || activeSignalId === 'low-air';
  const isDownSig = activeSignalId === 'down';
  const isLookOrDangerSig = activeSignalId === 'look' || activeSignalId === 'danger';

  const isFemale = gender === 'female';
  const isMale = gender === 'male';
  const isSteepDescent = verticalVelocityMs > 0.45 && !isReversing;
  const isSurfaceTread = depthM <= 1.35 && !isMoving && !isReversing && !dpvEnabled;
  const isSafetyStopHover = depthM >= 4.0 && depthM <= 6.0 && !isMoving && !isReversing && !dpvEnabled;
  const isHeadCurrent = currentAlongHeadingMs < -0.35;
  const isTailCurrent = currentAlongHeadingMs > 0.35;
  const lowVisCadence = inLowVis ? 0.88 : 1.0;
  const currentCadenceMult = (isHeadCurrent ? 1.12 : isTailCurrent ? 0.85 : 1.0) * lowVisCadence;
  const currentSweepBoost = isHeadCurrent ? 1.10 : 1.0;
  const buoyancyAmpMult = buoyancyState === 'Positive' ? 0.94 : buoyancyState === 'Negative' ? 1.06 : 1.0;
  const buoyancyPitchBias = buoyancyState === 'Positive' ? 0.045 : buoyancyState === 'Negative' ? -0.045 : 0;

  const st = getOrCreateState(handle, t, phaseOffset);
  const dt = Math.max(0.001, Math.min(0.08, t - st.lastT));
  st.lastT = t;

  // Smoothly ramp kick amplitude between hovering trim (0.28) and active swimming (1.0)
  const targetAmp = (isMoving ? 1.0 : dpvEnabled ? 0.16 : 0.28) * buoyancyAmpMult;
  st.ampSmooth += (targetAmp - st.ampSmooth) * Math.min(1, dt * 4.5);
  st.turnSmooth += (Math.max(-1, Math.min(1, turnDir)) - st.turnSmooth) * Math.min(1, dt * 4.2);
  const amp = st.ampSmooth;
  const turn = st.turnSmooth;

  const hasFullRig = Boolean(handle.hipL && handle.hipR && handle.kneeL && handle.kneeR);
  let strokePitchMicro = 0;
  let bodyPitchOffsetRad = 0;
  let isPowerStroke = false;
  let reverseSurge = false;
  let surgeImpulse = 0;
  let finFlexLoad = 0;
  let targetSurgeZ = 0;
  let pelvicRollRad = 0;

  if (dpvEnabled && !isReversing) {
    // GUE DPV Scooter Tow-Behind Streamlined Trim: legs straight & relaxed, gentle water ripple
    const dpvRipple = Math.sin(t * 3.6 + phaseOffset) * 0.022;
    finFlexLoad = Math.sin(t * 4.2 + phaseOffset) * 0.14;
    strokePitchMicro = 0.02;
    bodyPitchOffsetRad = 0.025;
    targetSurgeZ = -0.028;
    if (hasFullRig) {
      handle.hipL!.rotation.set(0.02 + dpvRipple, -0.05, -0.02);
      handle.hipR!.rotation.set(0.02 - dpvRipple, 0.05, 0.02);
      handle.kneeL!.rotation.set(-0.14 + dpvRipple, 0, 0);
      handle.kneeR!.rotation.set(-0.14 - dpvRipple, 0, 0);
      if (handle.ankleL && handle.ankleR) {
        handle.ankleL.rotation.set(-0.34 + dpvRipple * 0.6, 0, 0);
        handle.ankleR.rotation.set(-0.34 - dpvRipple * 0.6, 0, 0);
      }
      if (handle.finL && handle.finR) {
        handle.finL.rotation.set(dpvRipple * 1.4, 0, 0);
        handle.finR.rotation.set(-dpvRipple * 1.4, 0, 0);
      }
    } else if (handle.kneeL && handle.kneeR) {
      handle.kneeL.rotation.set(-0.14, 0, -0.04);
      handle.kneeR.rotation.set(-0.14, 0, 0.04);
    }
  } else if (isReversing) {
    // Authentic 4-Phase GUE Scuba Back-Kick (unmistakable reverse frog-scoop pushing water forward!)
    const backFreq = 0.56;
    st.frogCycle = (st.frogCycle + dt * backFreq) % 1.0;
    const u = st.frogCycle;

    let hipSpreadY = 0.12;
    let hipPitchX = 0.14;
    let kneeFlexX = -0.32;
    let anklePitchX = -0.18;
    let ankleEvertZ = 0;
    let finWhipX = 0;

    if (u < 0.28) {
      // Phase 1: Feather & Extend Straight Back
      const s = smoothstep(0.0, 0.28, u);
      hipSpreadY = lerp(0.10, 0.14 * amp, s);
      hipPitchX = lerp(0.12, 0.24 * amp, s);
      kneeFlexX = lerp(-0.34, -0.26, s);
      anklePitchX = lerp(0.10, -0.36, s);
      ankleEvertZ = lerp(0.12, 0.0, s);
      finWhipX = 0.08 * amp * Math.sin(s * Math.PI);
      finFlexLoad = 0.08 * amp * Math.sin(s * Math.PI);
    } else if (u < 0.52) {
      // Phase 2: Wide Knee Tuck & Dorsiflexed Ankle Hook (scooping readiness)
      const s = smoothstep(0.28, 0.52, u);
      const hook = smoothstep(0.32, 0.52, u);
      hipSpreadY = lerp(0.14 * amp, 0.34 * amp, s);
      hipPitchX = lerp(0.24 * amp, 0.16 * amp, s);
      kneeFlexX = lerp(-0.26, -1.26 * amp, s);
      anklePitchX = lerp(-0.36, 0.78 * amp, hook);
      ankleEvertZ = lerp(0.0, 0.42 * amp, hook);
      finWhipX = -0.14 * amp * hook;
      finFlexLoad = -0.25 * amp * hook;
      strokePitchMicro = 0.06 * amp * s;
    } else if (u < 0.74) {
      // Phase 3: Forward-Downward Scoop Push (powers diver cleanly backward away from reef!)
      const rawP = (u - 0.52) / 0.22;
      const p = 1 - (1 - rawP) * (1 - rawP);
      hipSpreadY = lerp(0.34 * amp, 0.12, p);
      hipPitchX = lerp(0.16 * amp, 0.06, p);
      kneeFlexX = lerp(-1.26 * amp, -0.34, p);
      anklePitchX = lerp(0.78 * amp, 0.40 * amp, p);
      ankleEvertZ = lerp(0.42 * amp, 0.14, p);
      finWhipX = -0.46 * amp * Math.sin(rawP * Math.PI);
      finFlexLoad = -0.95 * amp * Math.sin(rawP * Math.PI);
      isPowerStroke = amp > 0.45;
      reverseSurge = isPowerStroke;
      surgeImpulse = amp * Math.sin(rawP * Math.PI);
      targetSurgeZ = 0.068 * surgeImpulse;
      strokePitchMicro = 0.11 * amp;
    } else {
      // Phase 4: Compact Reverse Glide Pause (26% cycle)
      const g = (u - 0.74) / 0.26;
      const settle = smoothstep(0.0, 1.0, g);
      hipSpreadY = lerp(0.12, 0.10, settle);
      hipPitchX = lerp(0.06, 0.12, settle);
      kneeFlexX = lerp(-0.34, -0.32, settle);
      anklePitchX = lerp(0.40 * amp, 0.10, settle);
      ankleEvertZ = lerp(0.14, 0.10, settle);
      finWhipX = 0;
      finFlexLoad = 0;
      strokePitchMicro = lerp(0.11 * amp, 0.05 * amp, settle);
    }

    bodyPitchOffsetRad = -0.11 * amp;

    // Asymmetric reverse pivot when turning while backing away
    const spreadL = hipSpreadY * (1.0 - turn * 0.22);
    const spreadR = hipSpreadY * (1.0 + turn * 0.22);

    if (hasFullRig) {
      handle.hipL!.rotation.set(hipPitchX, -spreadL, -spreadL * 0.24);
      handle.hipR!.rotation.set(hipPitchX, spreadR, spreadR * 0.24);
      handle.kneeL!.rotation.set(kneeFlexX, 0, -spreadL * 0.16);
      handle.kneeR!.rotation.set(kneeFlexX, 0, spreadR * 0.16);
      if (handle.ankleL && handle.ankleR) {
        handle.ankleL.rotation.set(anklePitchX, -ankleEvertZ * 0.45, -ankleEvertZ);
        handle.ankleR.rotation.set(anklePitchX, ankleEvertZ * 0.45, ankleEvertZ);
      }
      if (handle.finL && handle.finR) {
        handle.finL.rotation.set(finWhipX, 0, 0);
        handle.finR.rotation.set(finWhipX, 0, 0);
      }
    } else if (handle.kneeL && handle.kneeR) {
      handle.kneeL.rotation.set(kneeFlexX * 0.72, 0, -spreadL * 0.9);
      handle.kneeR.rotation.set(kneeFlexX * 0.72, 0, spreadR * 0.9);
    }
  } else if (kickStyle === 'frog') {
    // Continuous phase integration — gender & ocean-current calibrated cadence
    const genderCadence = isMale ? 0.94 : 1.04;
    const freqHz = lerp(0.24, 0.47, clamp01((amp - 0.28) / 0.72)) * genderCadence * currentCadenceMult;
    st.frogCycle = (st.frogCycle + dt * freqHz) % 1.0;
    const u = st.frogCycle;

    let hipSpreadY = 0;
    let hipPitchX = 0;
    let kneeFlexX = -0.18;
    let anklePitchX = -0.28;
    let ankleEvertZ = 0;
    let finWhipX = 0;

    if (u < 0.29) {
      // Phase 1: Low-Drag Recovery & Ankle Cock/Eversion
      const s = smoothstep(0.0, 0.29, u);
      const lateCock = smoothstep(0.16, 0.29, u); // ankles snap into catch position right before power stroke
      hipSpreadY = lerp(0.0, 0.23 * amp, s);
      hipPitchX = lerp(0.0, 0.06 * amp, s);
      kneeFlexX = lerp(-0.18, -0.18 - 1.34 * amp, s);
      anklePitchX = lerp(-0.30, -0.30 + 0.84 * amp, lateCock);
      ankleEvertZ = lerp(0.0, 0.46 * amp, lateCock);
      finWhipX = -0.15 * amp * Math.sin(s * Math.PI);
      strokePitchMicro = -0.015 * amp * Math.sin(s * Math.PI);
    } else if (u < 0.53) {
      // Phase 2: Outward-Backward Power Catch & Sculling Sweep
      const rawP = (u - 0.29) / 0.24;
      const p = 1 - (1 - rawP) * (1 - rawP); // crisp easeOutQuad water catch
      hipSpreadY = lerp(0.23 * amp, 0.46 * amp * currentSweepBoost, Math.sin(rawP * Math.PI * 0.72));
      hipPitchX = lerp(0.06 * amp, -0.04 * amp, p);
      kneeFlexX = lerp(-0.18 - 1.34 * amp, -0.18 - 0.22 * amp, p);
      anklePitchX = lerp(-0.30 + 0.84 * amp, -0.16, p);
      ankleEvertZ = lerp(0.46 * amp, 0.16 * amp, p);
      finWhipX = 0.36 * amp * Math.sin(rawP * Math.PI);
      finFlexLoad = 1.0 * amp * Math.sin(rawP * Math.PI);
      strokePitchMicro = 0.024 * amp * Math.sin(rawP * Math.PI);
      bodyPitchOffsetRad = (0.02 * amp * Math.sin(rawP * Math.PI)) + (isHeadCurrent ? 0.055 : 0);
      isPowerStroke = amp > 0.55;
      surgeImpulse = amp * Math.sin(rawP * Math.PI);
      targetSurgeZ = -0.075 * surgeImpulse;
    } else if (u < 0.67) {
      // Phase 3: Inward Squeeze & Streamlined Snap
      const q = smoothstep(0.53, 0.67, u);
      hipSpreadY = lerp(0.36 * amp, 0.0, q);
      hipPitchX = lerp(-0.04 * amp, 0.0, q);
      kneeFlexX = lerp(-0.18 - 0.22 * amp, -0.18, q);
      anklePitchX = lerp(-0.16, -0.32, q);
      ankleEvertZ = lerp(0.16 * amp, 0.0, q);
      finWhipX = 0.18 * amp * (1 - q);
      finFlexLoad = 0.42 * amp * (1 - q);
      strokePitchMicro = 0.012 * amp * (1 - q);
      surgeImpulse = amp * 0.5 * (1 - q);
      targetSurgeZ = -0.038 * surgeImpulse;
    } else {
      // Phase 4: Streamlined Horizontal Glide Pause (33% of cycle!)
      const g = (u - 0.67) / 0.33;
      const microRipple = Math.sin(g * Math.PI * 2) * 0.018;
      hipSpreadY = 0;
      hipPitchX = microRipple * 0.4;
      kneeFlexX = -0.18 + microRipple;
      anklePitchX = -0.31 + microRipple * 0.5;
      ankleEvertZ = 0;
      finWhipX = microRipple * 0.7;
    }

    // Asymmetric GUE Modified Frog-Turn modulation + buoyant hover micro-scull / surface tread / low-vis fin lift
    const hoverMix = !isMoving && !isReversing && !dpvEnabled ? 1.0 - clamp01((amp - 0.28) / 0.5) : 0;
    const femaleFeather = isFemale ? -0.08 : 0;
    const lowVisFinLift = inLowVis ? -0.08 : 0;
    const treadOffsetL = isSurfaceTread ? Math.sin(t * 2.2 + phaseOffset) * 0.24 : 0;
    const treadOffsetR = isSurfaceTread ? -Math.sin(t * 2.2 + phaseOffset) * 0.24 : 0;
    const hoverScullL = Math.sin(t * 1.45 + phaseOffset) * (isSafetyStopHover ? 0.08 : 0.14) * hoverMix;
    const hoverScullR = -Math.sin(t * 1.45 + phaseOffset) * (isSafetyStopHover ? 0.08 : 0.14) * hoverMix;
    const spreadL = hipSpreadY * (1.0 + turn * 0.26);
    const spreadR = hipSpreadY * (1.0 - turn * 0.26);
    const finTwistL = finWhipX * (1.0 + turn * 0.22) + hoverScullL * 0.6;
    const finTwistR = finWhipX * (1.0 - turn * 0.22) + hoverScullR * 0.6;

    if (hasFullRig) {
      handle.hipL!.rotation.set(hipPitchX, -spreadL, -spreadL * 0.22);
      handle.hipR!.rotation.set(hipPitchX, spreadR, spreadR * 0.22);
      handle.kneeL!.rotation.set(kneeFlexX + treadOffsetL + lowVisFinLift, 0, -spreadL * 0.18);
      handle.kneeR!.rotation.set(kneeFlexX + treadOffsetR + lowVisFinLift, 0, spreadR * 0.18);
      if (handle.ankleL && handle.ankleR) {
        handle.ankleL.rotation.set(anklePitchX + hoverScullL + femaleFeather, -ankleEvertZ * 0.55 - turn * 0.12, -ankleEvertZ);
        handle.ankleR.rotation.set(anklePitchX + hoverScullR + femaleFeather, ankleEvertZ * 0.55 - turn * 0.12, ankleEvertZ);
      }
      if (handle.finL && handle.finR) {
        handle.finL.rotation.set(finTwistL, 0, -turn * 0.10);
        handle.finR.rotation.set(finTwistR, 0, -turn * 0.10);
      }
    } else if (handle.kneeL && handle.kneeR) {
      handle.kneeL.rotation.set(kneeFlexX * 0.65, 0, -spreadL * 0.9);
      handle.kneeR.rotation.set(kneeFlexX * 0.65, 0, spreadR * 0.9);
    }
  } else {
    // Hip-Driven Phase-Lagged Scuba Flutter Kick (continuous phase integration)
    const omega = lerp(2.1, 4.7, clamp01((amp - 0.28) / 0.72));
    st.flutterPhase = (st.flutterPhase + dt * omega) % (Math.PI * 2);
    const cyc = st.flutterPhase;

    const hipL = Math.sin(cyc) * 0.23 * amp;
    const hipR = Math.sin(cyc + Math.PI) * 0.23 * amp;
    const kneeL = -0.20 + Math.sin(cyc - 0.85) * 0.22 * amp;
    const kneeR = -0.20 + Math.sin(cyc + Math.PI - 0.85) * 0.22 * amp;
    const ankleL = -0.26 + Math.sin(cyc - 1.55) * 0.28 * amp;
    const ankleR = -0.26 + Math.sin(cyc + Math.PI - 1.55) * 0.28 * amp;
    const finL = Math.sin(cyc - 2.1) * 0.24 * amp;
    const finR = Math.sin(cyc + Math.PI - 2.1) * 0.24 * amp;
    finFlexLoad = Math.sin(cyc - 1.55) * 0.65 * amp;
    pelvicRollRad = Math.sin(cyc) * 0.036 * amp;

    if (hasFullRig) {
      handle.hipL!.rotation.set(hipL, 0, 0);
      handle.hipR!.rotation.set(hipR, 0, 0);
      handle.kneeL!.rotation.set(kneeL, 0, 0);
      handle.kneeR!.rotation.set(kneeR, 0, 0);
      if (handle.ankleL && handle.ankleR) {
        handle.ankleL.rotation.set(ankleL, 0, 0);
        handle.ankleR.rotation.set(ankleR, 0, 0);
      }
      if (handle.finL && handle.finR) {
        handle.finL.rotation.set(finL, 0, 0);
        handle.finR.rotation.set(finR, 0, 0);
      }
    } else if (handle.kneeL && handle.kneeR) {
      handle.kneeL.rotation.set(kneeL, 0, 0);
      handle.kneeR.rotation.set(kneeR, 0, 0);
    }
  }

  // Drysuit leg gas puffing visual cue
  const legPuff = drysuitLegGasHigh ? 1.16 : 1.0;
  if (handle.kneeL) handle.kneeL.scale.set(legPuff, 1.0, legPuff);
  if (handle.kneeR) handle.kneeR.scale.set(legPuff, 1.0, legPuff);

  // Smooth hydrodynamic surge momentum so kicks visibly pulse then glide cleanly
  st.surgeSmooth += (targetSurgeZ - st.surgeSmooth) * Math.min(1, dt * (Math.abs(targetSurgeZ) > Math.abs(st.surgeSmooth) ? 6.5 : 2.6));

  // Diaphragmatic chest expansion + subtle thoracic pitch & counter-stabilized spine roll (amplified when low air)
  if (handle.spine) {
    const chestExp = 1.0 + Math.sin(breathPhaseRad) * 0.028 * breathAmpMult;
    const breathPitch = Math.sin(breathPhaseRad) * 0.024 * breathAmpMult;
    handle.spine.scale.set(chestExp, 1.0, chestExp);
    handle.spine.rotation.x = strokePitchMicro + breathPitch;
    handle.spine.rotation.y = pelvicRollRad * 0.45;
    handle.spine.rotation.z = -turn * 0.085 - pelvicRollRad * 0.65;
  }

  // Living Head look-around + surface horizon watch + ascent bubble-watch + computer/SPG glance + breathing micro-nod
  if (handle.head) {
    const spgHeadYaw = spgGlanceGate * -0.34 + (isAirSig ? sigBlend * -0.28 : 0);
    const spgHeadPitch = spgGlanceGate * -0.26 + (isAirSig ? sigBlend * -0.24 : 0);
    const targetYaw = Math.sin(t * 0.42 + phaseOffset) * 0.14 + turn * 0.24 - glanceGate * 0.28 + spgHeadYaw;
    const backWatch = isReversing ? -0.09 * amp : isSurfaceTread ? 0.22 : 0;
    const ascentLookUp =
      verticalVelocityMs < -0.25 && !isSurfaceTread
        ? Math.min(0.22, -verticalVelocityMs * 0.22)
        : 0;
    const breathNod = Math.sin(breathPhaseRad) * 0.018 * breathAmpMult;
    const targetPitch = -0.14 + backWatch + ascentLookUp + breathNod - glanceGate * 0.20 + spgHeadPitch + eqBlend * 0.10 + lookPitchRad * 0.32 + Math.sin(t * 0.65 + phaseOffset * 1.3) * 0.045;
    st.headYawSmooth += (targetYaw - st.headYawSmooth) * Math.min(1, dt * 4.0);
    st.headPitchSmooth += (targetPitch - st.headPitchSmooth) * Math.min(1, dt * 4.0);
    handle.head.rotation.x = st.headPitchSmooth;
    handle.head.rotation.y = st.headYawSmooth;
    handle.head.rotation.z = turn * 0.055;
  }

  // Context-aware arm posture: DPV scooter grip, Camera rig hold, back-kick scull, or relaxed GUE trim
  const armBreath = Math.sin(breathPhaseRad) * 0.018;
  const armFloat = Math.sin(t * 1.05 + phaseOffset) * 0.032 + armBreath;
  const scullSpread = isReversing ? 0.22 * amp : 0;
  const genderArmSpread = isMale ? 0.04 : isFemale ? -0.025 : 0;
  const descentTuck = isSteepDescent ? -0.06 : 0;
  const camHold = hasCameraRig && !flashlightOn && !dpvEnabled && !isReversing ? -0.24 : 0;
  const exhaleShoulderDrop = isExhaling ? 0.032 : 0;
  if (dpvEnabled && !isReversing) {
    if (handle.armL) {
      handle.armL.rotation.x += (-0.56 - handle.armL.rotation.x) * Math.min(1, dt * 6.5);
      handle.armL.rotation.z += (0.14 - handle.armL.rotation.z) * Math.min(1, dt * 6.5);
    }
    if (handle.armR) {
      handle.armR.rotation.x += (-0.56 - handle.armR.rotation.x) * Math.min(1, dt * 6.5);
      handle.armR.rotation.z += (-0.14 - handle.armR.rotation.z) * Math.min(1, dt * 6.5);
    }
  } else if (isSafetyStopHover && !flashlightOn) {
    // Calm GUE 5m Safety-Stop zen hover: hands poised gently together in front of chest
    if (handle.armL) {
      handle.armL.rotation.x += (-0.18 + exhaleShoulderDrop - handle.armL.rotation.x) * Math.min(1, dt * 4.5);
      handle.armL.rotation.z += (0.12 - handle.armL.rotation.z) * Math.min(1, dt * 4.5);
    }
    if (handle.armR) {
      handle.armR.rotation.x += (-0.18 + exhaleShoulderDrop - handle.armR.rotation.x) * Math.min(1, dt * 4.5);
      handle.armR.rotation.z += (-0.12 - handle.armR.rotation.z) * Math.min(1, dt * 4.5);
      handle.armR.rotation.y += (0 - handle.armR.rotation.y) * Math.min(1, dt * 4.5);
    }
  } else {
    const surgeTuck = 0.032 * surgeImpulse;
    if (handle.armL) {
      const spgReachX = spgGlanceGate * -0.34;
      const spgReachZ = spgGlanceGate * 0.22;
      const baseTargetL = armFloat - turn * 0.04 + (isReversing ? -0.14 * amp : 0) + camHold + exhaleShoulderDrop - glanceGate * 0.38 + spgReachX + surgeTuck;
      const sigTargetL = isAirSig && sigBlend > 0 ? lerp(baseTargetL, -0.52, sigBlend) : baseTargetL;
      const targetL = bcdReachBlend > 0 ? lerp(sigTargetL, -0.62, bcdReachBlend) : sigTargetL;
      const baseZL = -0.04 - genderArmSpread - scullSpread + glanceGate * 0.24 + spgReachZ + Math.cos(t * 0.8 + phaseOffset) * 0.02 + turn * 0.04 - descentTuck;
      const sigZL = isAirSig && sigBlend > 0 ? lerp(baseZL, 0.34, sigBlend) : baseZL;
      handle.armL.rotation.x += (targetL - handle.armL.rotation.x) * Math.min(1, dt * 6.5);
      handle.armL.rotation.z = bcdReachBlend > 0 ? lerp(sigZL, 0.32, bcdReachBlend) : sigZL;
    }
    if (handle.armR) {
      const torchSweep = inLowVis ? 0.22 : 0.16;
      const torchScanYaw = flashlightOn ? Math.sin(t * 0.72 + phaseOffset) * torchSweep + turn * 0.22 : 0;
      const baseTargetArmPitch = flashlightOn
        ? -0.44 + lookPitchRad * 0.42 + exhaleShoulderDrop * 0.5
        : armFloat + turn * 0.04 + (isReversing ? -0.14 * amp : 0) + camHold + exhaleShoulderDrop + surgeTuck;
      const sigPitchR = isAirSig ? -0.45 : isDownSig ? -0.38 : isLookOrDangerSig ? -0.62 : -0.72;
      const sigTargetR = sigBlend > 0 ? lerp(baseTargetArmPitch, sigPitchR, sigBlend) : baseTargetArmPitch;
      const targetArmPitch = eqBlend > 0 ? lerp(sigTargetR, -0.82, eqBlend) : sigTargetR;
      const sigYawR = isLookOrDangerSig ? Math.sin(t * 5.0) * 0.24 : 0;
      const baseZR = 0.04 + genderArmSpread + scullSpread - Math.cos(t * 0.8 + phaseOffset) * 0.02 + turn * 0.04 + descentTuck;
      const sigZR = sigBlend > 0 ? lerp(baseZR, isAirSig ? -0.22 : -0.24, sigBlend) : baseZR;
      const targetZR = eqBlend > 0 ? lerp(sigZR, -0.34, eqBlend) : sigZR;
      handle.armR.rotation.x += (targetArmPitch - handle.armR.rotation.x) * Math.min(1, dt * 7.5);
      handle.armR.rotation.y += ((sigBlend > 0 ? sigYawR : torchScanYaw) - handle.armR.rotation.y) * Math.min(1, dt * 6.0);
      handle.armR.rotation.z = targetZR;
    }
  }

  // Female flowing underwater ponytail sway (`Hair_Tail` pivot) coupled to speed, surge, DPV & buoyancy
  if (handle.hairTail) {
    const flowFreq = lerp(1.6, dpvEnabled ? 4.4 : 3.4, clamp01((amp - 0.28) / 0.72));
    const flowAmp = lerp(0.10, isFemale ? 0.25 : 0.20, clamp01((amp - 0.28) / 0.72));
    const hoverLift = isReversing ? 0.24 * amp : dpvEnabled ? -0.16 : Math.max(-0.18, Math.min(0.22, -verticalVelocityMs * 0.18));
    handle.hairTail.rotation.x = 0.08 + hoverLift + Math.sin(t * flowFreq + phaseOffset) * flowAmp + surgeImpulse * (isReversing ? -0.12 : 0.11);
    handle.hairTail.rotation.y = Math.cos(t * flowFreq * 0.78 + phaseOffset) * flowAmp * 0.85 - turn * 0.24;
  }

  void THREE.MathUtils;
  return {
    isPowerStroke,
    frogCycle: st.frogCycle,
    surgeImpulse,
    finFlexLoad,
    reverseSurge,
    bodyPitchOffsetRad: bodyPitchOffsetRad + buoyancyPitchBias,
    surgeOffsetZ: st.surgeSmooth,
    pelvicRollRad,
  };
}
