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
}

export interface DiverAnimTelemetry {
  isPowerStroke: boolean;
  frogCycle: number;
  surgeImpulse: number;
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
  } = params;

  const st = getOrCreateState(handle, t, phaseOffset);
  const dt = Math.max(0.001, Math.min(0.08, t - st.lastT));
  st.lastT = t;

  // Smoothly ramp kick amplitude between hovering trim (0.28) and active swimming (1.0)
  const targetAmp = isMoving ? 1.0 : 0.28;
  st.ampSmooth += (targetAmp - st.ampSmooth) * Math.min(1, dt * 4.5);
  st.turnSmooth += (Math.max(-1, Math.min(1, turnDir)) - st.turnSmooth) * Math.min(1, dt * 4.2);
  const amp = st.ampSmooth;
  const turn = st.turnSmooth;

  const hasFullRig = Boolean(handle.hipL && handle.hipR && handle.kneeL && handle.kneeR);
  let strokePitchMicro = 0;
  let isPowerStroke = false;
  let surgeImpulse = 0;

  if (isReversing) {
    // GUE Scuba Back-Kick (reverse fin-scoop propulsion away from coral reefs without stirring silt!)
    const backFreq = 0.62;
    st.frogCycle = (st.frogCycle + dt * backFreq) % 1.0;
    const u = st.frogCycle;
    const scoop = Math.sin(u * Math.PI * 2);
    const hipPitchX = 0.14 + scoop * 0.10 * amp;
    const kneeFlexX = -0.88 - scoop * 0.28 * amp;
    const anklePitchX = 0.56 + scoop * 0.24 * amp; // strong dorsiflexion scooping water forward
    const finWhipX = -0.26 * amp * Math.cos(u * Math.PI * 2);
    isPowerStroke = scoop > 0.35 && amp > 0.55;
    surgeImpulse = Math.max(0, scoop) * amp;

    if (hasFullRig) {
      handle.hipL!.rotation.set(hipPitchX, -0.14, -0.05);
      handle.hipR!.rotation.set(hipPitchX, 0.14, 0.05);
      handle.kneeL!.rotation.set(kneeFlexX, 0, 0);
      handle.kneeR!.rotation.set(kneeFlexX, 0, 0);
      if (handle.ankleL && handle.ankleR) {
        handle.ankleL.rotation.set(anklePitchX, -0.10, -0.12);
        handle.ankleR.rotation.set(anklePitchX, 0.10, 0.12);
      }
      if (handle.finL && handle.finR) {
        handle.finL.rotation.set(finWhipX, 0, 0);
        handle.finR.rotation.set(finWhipX, 0, 0);
      }
    } else if (handle.kneeL && handle.kneeR) {
      handle.kneeL.rotation.set(kneeFlexX * 0.65, 0, -0.12);
      handle.kneeR.rotation.set(kneeFlexX * 0.65, 0, 0.12);
    }
  } else if (kickStyle === 'frog') {
    // Continuous phase integration — smooth cadence ramp (0.24 Hz hover -> 0.47 Hz cruise), ZERO phase jump!
    const freqHz = lerp(0.24, 0.47, clamp01((amp - 0.28) / 0.72));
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
      hipSpreadY = lerp(0.23 * amp, 0.46 * amp, Math.sin(rawP * Math.PI * 0.72));
      hipPitchX = lerp(0.06 * amp, -0.04 * amp, p);
      kneeFlexX = lerp(-0.18 - 1.34 * amp, -0.18 - 0.22 * amp, p);
      anklePitchX = lerp(-0.30 + 0.84 * amp, -0.16, p);
      ankleEvertZ = lerp(0.46 * amp, 0.16 * amp, p);
      finWhipX = 0.36 * amp * Math.sin(rawP * Math.PI);
      strokePitchMicro = 0.022 * amp * Math.sin(rawP * Math.PI);
      isPowerStroke = amp > 0.55;
      surgeImpulse = amp * Math.sin(rawP * Math.PI);
    } else if (u < 0.67) {
      // Phase 3: Inward Squeeze & Streamlined Snap
      const q = smoothstep(0.53, 0.67, u);
      hipSpreadY = lerp(0.36 * amp, 0.0, q);
      hipPitchX = lerp(-0.04 * amp, 0.0, q);
      kneeFlexX = lerp(-0.18 - 0.22 * amp, -0.18, q);
      anklePitchX = lerp(-0.16, -0.32, q);
      ankleEvertZ = lerp(0.16 * amp, 0.0, q);
      finWhipX = 0.18 * amp * (1 - q);
      strokePitchMicro = 0.012 * amp * (1 - q);
      surgeImpulse = amp * 0.5 * (1 - q);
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

    // Asymmetric GUE Modified Frog-Turn modulation: outside leg sweeps wider, inside leg tucks & pivots
    const spreadL = hipSpreadY * (1.0 + turn * 0.26);
    const spreadR = hipSpreadY * (1.0 - turn * 0.26);
    const finTwistL = finWhipX * (1.0 + turn * 0.22);
    const finTwistR = finWhipX * (1.0 - turn * 0.22);

    if (hasFullRig) {
      handle.hipL!.rotation.set(hipPitchX, -spreadL, -spreadL * 0.22);
      handle.hipR!.rotation.set(hipPitchX, spreadR, spreadR * 0.22);
      handle.kneeL!.rotation.set(kneeFlexX, 0, -spreadL * 0.18);
      handle.kneeR!.rotation.set(kneeFlexX, 0, spreadR * 0.18);
      if (handle.ankleL && handle.ankleR) {
        handle.ankleL.rotation.set(anklePitchX, -ankleEvertZ * 0.55 - turn * 0.12, -ankleEvertZ);
        handle.ankleR.rotation.set(anklePitchX, ankleEvertZ * 0.55 - turn * 0.12, ankleEvertZ);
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

  // Breathing chest expansion + subtle frog-kick hydrodynamic pitch & turn banking
  if (handle.spine) {
    const chestExp = 1.0 + Math.sin(breathPhaseRad) * 0.026;
    handle.spine.scale.set(chestExp, 1.0, chestExp);
    handle.spine.rotation.x = strokePitchMicro;
    handle.spine.rotation.z = -turn * 0.085;
  }

  // Living Head look-around + turn anticipation + horizon roll counter-leveling
  if (handle.head) {
    const targetYaw = Math.sin(t * 0.42 + phaseOffset) * 0.14 + turn * 0.24;
    const targetPitch = -0.14 + Math.sin(t * 0.65 + phaseOffset * 1.3) * 0.05;
    st.headYawSmooth += (targetYaw - st.headYawSmooth) * Math.min(1, dt * 4.0);
    st.headPitchSmooth += (targetPitch - st.headPitchSmooth) * Math.min(1, dt * 4.0);
    handle.head.rotation.x = st.headPitchSmooth;
    handle.head.rotation.y = st.headYawSmooth;
    handle.head.rotation.z = turn * 0.055;
  }

  // Relaxed GUE arm buoyancy float + subtle turn trim + right-arm torch aiming
  const armFloat = Math.sin(t * 1.05 + phaseOffset) * 0.032;
  if (handle.armL) {
    handle.armL.rotation.x = armFloat - turn * 0.04;
    handle.armL.rotation.z = -0.04 + Math.cos(t * 0.8 + phaseOffset) * 0.02 + turn * 0.04;
  }
  if (handle.armR) {
    const targetArmPitch = flashlightOn ? -0.42 : armFloat + turn * 0.04;
    handle.armR.rotation.x += (targetArmPitch - handle.armR.rotation.x) * Math.min(1, dt * 6.0);
    handle.armR.rotation.z = 0.04 - Math.cos(t * 0.8 + phaseOffset) * 0.02 + turn * 0.04;
  }

  // Female flowing underwater ponytail sway (`Hair_Tail` pivot)
  if (handle.hairTail) {
    const flowFreq = lerp(1.7, 3.3, clamp01((amp - 0.28) / 0.72));
    const flowAmp = lerp(0.10, 0.20, clamp01((amp - 0.28) / 0.72));
    handle.hairTail.rotation.x = 0.08 + Math.sin(t * flowFreq + phaseOffset) * flowAmp + surgeImpulse * 0.08;
    handle.hairTail.rotation.y = Math.cos(t * flowFreq * 0.78 + phaseOffset) * flowAmp * 0.85 - turn * 0.20;
  }

  void THREE.MathUtils;
  return {
    isPowerStroke,
    frogCycle: st.frogCycle,
    surgeImpulse,
  };
}
