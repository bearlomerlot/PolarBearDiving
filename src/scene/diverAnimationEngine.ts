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

export interface DiverAnimParams {
  t: number;
  phaseOffset?: number;
  kickStyle: 'frog' | 'flutter';
  isMoving: boolean;
  breathPhaseRad?: number;
  flashlightOn?: boolean;
  turnDir?: number; // -1 left, 0 straight, +1 right
  drysuitLegGasHigh?: boolean;
}

/**
 * Biomechanical Scuba Diver Animation Engine (v5.8.0+)
 *
 * Implements:
 * 1. Authentic GUE/PADI 4-Phase Asymmetric Frog Kick:
 *    - Phase 1 (0.00–0.30): Recovery / Cock (knees flex to ~88°, ankles dorsiflex & evert outward)
 *    - Phase 2 (0.30–0.54): Outward-Backward Power Sweep (hips abduct, knees extend powerfully, fins flex)
 *    - Phase 3 (0.54–0.68): Inward Squeeze & Snap (hips adduct cleanly together, ankles plantarflex)
 *    - Phase 4 (0.68–1.00): Streamlined Glide Pause (effortless horizontal trim glide on momentum!)
 * 2. Hip-Driven Phase-Lagged Flutter Kick (natural wave from Hip -> Knee -> Ankle -> Fin)
 * 3. Living Upper-Body Micro-Motion: breathing spine expansion, natural head look-around,
 *    relaxed GUE arm float, and fluid underwater ponytail sway (`hairTail`).
 */
export function animateDiverBiomechanics(
  handle: DiverInstanceHandle,
  params: DiverAnimParams
): void {
  const {
    t,
    phaseOffset = 0,
    kickStyle,
    isMoving,
    breathPhaseRad = t * 1.15 + phaseOffset,
    flashlightOn = false,
    turnDir = 0,
    drysuitLegGasHigh = false,
  } = params;

  const hasFullRig = Boolean(handle.hipL && handle.hipR && handle.kneeL && handle.kneeR);

  if (kickStyle === 'frog') {
    // Real scuba frog kick cadence: ~0.48 Hz (~2.08s/stroke) while swimming, ~0.26 Hz gentle trim while hovering
    const freqHz = isMoving ? 0.48 : 0.24;
    const u = ((t * freqHz + phaseOffset * 0.17) % 1 + 1) % 1;
    const amp = isMoving ? 1.0 : 0.32;

    let hipSpreadY = 0; // outward abduction (+ for right, - for left)
    let hipPitchX = 0;  // thigh drop/lift
    let kneeFlexX = -0.18; // negative X bends lower leg UPWARD in horizontal trim
    let anklePitchX = -0.28; // negative = plantarflexed (pointed toes), positive = dorsiflexed
    let ankleEvertZ = 0; // outward toe rotation to catch water
    let finWhipX = 0;

    if (u < 0.30) {
      // Phase 1: Recovery / Cock (smooth low-drag draw-up + ankle eversion)
      const s = smoothstep(0.0, 0.30, u);
      hipSpreadY = lerp(0.0, 0.24 * amp, s);
      hipPitchX = lerp(0.0, 0.08 * amp, s);
      kneeFlexX = lerp(-0.18, -0.18 - 1.32 * amp, s);
      anklePitchX = lerp(-0.28, -0.28 + 0.80 * amp, s);
      ankleEvertZ = lerp(0.0, 0.42 * amp, s);
      finWhipX = -0.14 * amp * Math.sin(s * Math.PI);
    } else if (u < 0.54) {
      // Phase 2: Outward-Backward Power Sweep (accelerating sculling push)
      const rawP = (u - 0.30) / 0.24;
      const p = 1 - (1 - rawP) * (1 - rawP); // easeOutQuad crisp power catch
      hipSpreadY = lerp(0.24 * amp, 0.46 * amp, Math.sin(rawP * Math.PI * 0.72));
      hipPitchX = lerp(0.08 * amp, -0.04 * amp, p);
      kneeFlexX = lerp(-0.18 - 1.32 * amp, -0.18 - 0.24 * amp, p);
      anklePitchX = lerp(-0.28 + 0.80 * amp, -0.16, p);
      ankleEvertZ = lerp(0.42 * amp, 0.18 * amp, p);
      finWhipX = 0.34 * amp * Math.sin(rawP * Math.PI);
    } else if (u < 0.68) {
      // Phase 3: Inward Squeeze & Snap (adduct legs cleanly together to eject water jet)
      const q = smoothstep(0.54, 0.68, u);
      hipSpreadY = lerp(0.36 * amp, 0.0, q);
      hipPitchX = lerp(-0.04 * amp, 0.0, q);
      kneeFlexX = lerp(-0.18 - 0.24 * amp, -0.18, q);
      anklePitchX = lerp(-0.16, -0.32, q);
      ankleEvertZ = lerp(0.18 * amp, 0.0, q);
      finWhipX = 0.16 * amp * (1 - q);
    } else {
      // Phase 4: Streamlined Glide Pause (effortless horizontal trim)
      const g = (u - 0.68) / 0.32;
      const microRipple = Math.sin(g * Math.PI * 2) * 0.02;
      hipSpreadY = 0;
      hipPitchX = microRipple * 0.5;
      kneeFlexX = -0.18 + microRipple;
      anklePitchX = -0.30 + microRipple * 0.6;
      ankleEvertZ = 0;
      finWhipX = microRipple * 0.8;
    }

    if (hasFullRig) {
      handle.hipL!.rotation.set(hipPitchX, -hipSpreadY, -hipSpreadY * 0.22);
      handle.hipR!.rotation.set(hipPitchX, hipSpreadY, hipSpreadY * 0.22);
      handle.kneeL!.rotation.set(kneeFlexX, 0, -hipSpreadY * 0.18);
      handle.kneeR!.rotation.set(kneeFlexX, 0, hipSpreadY * 0.18);
      if (handle.ankleL && handle.ankleR) {
        handle.ankleL.rotation.set(anklePitchX, -ankleEvertZ * 0.55, -ankleEvertZ);
        handle.ankleR.rotation.set(anklePitchX, ankleEvertZ * 0.55, ankleEvertZ);
      }
      if (handle.finL && handle.finR) {
        handle.finL.rotation.set(finWhipX, 0, 0);
        handle.finR.rotation.set(finWhipX, 0, 0);
      }
    } else if (handle.kneeL && handle.kneeR) {
      handle.kneeL.rotation.set(kneeFlexX * 0.65, 0, -hipSpreadY * 0.9);
      handle.kneeR.rotation.set(kneeFlexX * 0.65, 0, hipSpreadY * 0.9);
    }
  } else {
    // Hip-Driven Phase-Lagged Scuba Flutter Kick (smooth undulating wave, zero bicycle-kick stiffness)
    const omega = isMoving ? 4.8 : 2.2;
    const cyc = t * omega + phaseOffset;
    const amp = isMoving ? 1.0 : 0.35;

    const hipL = Math.sin(cyc) * 0.24 * amp;
    const hipR = Math.sin(cyc + Math.PI) * 0.24 * amp;
    const kneeL = -0.20 + Math.sin(cyc - 0.85) * 0.22 * amp;
    const kneeR = -0.20 + Math.sin(cyc + Math.PI - 0.85) * 0.22 * amp;
    const ankleL = -0.26 + Math.sin(cyc - 1.55) * 0.28 * amp;
    const ankleR = -0.26 + Math.sin(cyc + Math.PI - 1.55) * 0.28 * amp;
    const finL = Math.sin(cyc - 2.1) * 0.22 * amp;
    const finR = Math.sin(cyc + Math.PI - 2.1) * 0.22 * amp;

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

  // Drysuit leg gas puffing cue
  const legPuff = drysuitLegGasHigh ? 1.16 : 1.0;
  if (handle.kneeL) handle.kneeL.scale.set(legPuff, 1.0, legPuff);
  if (handle.kneeR) handle.kneeR.scale.set(legPuff, 1.0, legPuff);

  // Breathing chest expansion
  if (handle.spine) {
    const chestExp = 1.0 + Math.sin(breathPhaseRad) * 0.028;
    handle.spine.scale.set(chestExp, 1.0, chestExp);
  }

  // Living Head look-around + turn anticipation (natural forward horizon gaze)
  if (handle.head) {
    const lookYaw = Math.sin(t * 0.42 + phaseOffset) * 0.14 + turnDir * 0.22;
    const lookPitch = -0.14 + Math.sin(t * 0.65 + phaseOffset * 1.3) * 0.05;
    handle.head.rotation.x += (lookPitch - handle.head.rotation.x) * 0.08;
    handle.head.rotation.y += (lookYaw - handle.head.rotation.y) * 0.08;
  }

  // Relaxed GUE arm buoyancy float + right-arm torch aiming
  const armFloat = Math.sin(t * 1.05 + phaseOffset) * 0.035;
  if (handle.armL) {
    handle.armL.rotation.x = armFloat;
    handle.armL.rotation.z = -0.04 + Math.cos(t * 0.8 + phaseOffset) * 0.02;
  }
  if (handle.armR) {
    const targetArmPitch = flashlightOn ? -0.42 : armFloat;
    handle.armR.rotation.x += (targetArmPitch - handle.armR.rotation.x) * 0.12;
  }

  // Female flowing underwater ponytail sway (`Hair_Tail` pivot)
  if (handle.hairTail) {
    const flowFreq = isMoving ? 3.2 : 1.7;
    const flowAmp = isMoving ? 0.18 : 0.10;
    handle.hairTail.rotation.x = 0.08 + Math.sin(t * flowFreq + phaseOffset) * flowAmp;
    handle.hairTail.rotation.y = Math.cos(t * flowFreq * 0.78 + phaseOffset) * flowAmp * 0.85 - turnDir * 0.18;
  }

  // Silence unused THREE import lint if any
  void THREE.MathUtils;
}
