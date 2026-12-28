import * as THREE from 'three';
import diverGlbUrl from '../assets/diver.glb?inline';
import { instantiateNormalizedGlb } from './glbInlineCache';
import { Gender } from '../types/dive';

const diverVariants = import.meta.glob('../assets/models/divers/*.glb', {
  query: '?inline',
  import: 'default',
  eager: true,
}) as Record<string, string>;

const DIVER_VARIANT_URLS: string[] = Object.keys(diverVariants)
  .sort()
  .map((k) => diverVariants[k])
  .filter(Boolean);

// Even indices (0,2,4,6,8,10 -> diver_01,03,05,07,09,11) = Male anatomy
// Odd indices  (1,3,5,7,9,11 -> diver_02,04,06,08,10,12) = Female anatomy
const MALE_INDICES = [0, 2, 4, 6, 8, 10];
const FEMALE_INDICES = [1, 3, 5, 7, 9, 11];

export interface DiverInstanceHandle {
  group: THREE.Group;
  spine?: THREE.Object3D | null;
  head?: THREE.Object3D | null;
  hairTail?: THREE.Object3D | null;
  armL?: THREE.Object3D | null;
  armR?: THREE.Object3D | null;
  regMouth?: THREE.Object3D | null;
  hipL?: THREE.Object3D | null;
  hipR?: THREE.Object3D | null;
  kneeL: THREE.Object3D | null;
  kneeR: THREE.Object3D | null;
  ankleL?: THREE.Object3D | null;
  ankleR?: THREE.Object3D | null;
  finL: THREE.Object3D | null;
  finR: THREE.Object3D | null;
  mixer: THREE.AnimationMixer | null;
  torchLight: THREE.PointLight;
}

export interface DiverCustomizeOptions {
  suitColorHex?: string;
  finColorHex?: string;
  variantIndex?: number;
  gender?: Gender;
}

/**
 * Creates a buddy or player diver instance from the 12 Blender-generated
 * photorealistic Male & Female anatomical diver variants with full
 * Hip/Knee/Ankle/Fin/Hair_Tail rigging and live wetsuit & fin customization.
 */
export async function createInlinedDiverInstance(
  index: number,
  yawOffsetRad = 0,
  options?: DiverCustomizeOptions
): Promise<DiverInstanceHandle> {
  const root = new THREE.Group();

  const torchLight = new THREE.PointLight('#fef08a', 0, 14, 1.5);
  torchLight.position.set(0.25, -0.1, -0.8);
  root.add(torchLight);

  let resolvedIdx = Math.abs(Math.floor(options?.variantIndex ?? index));
  if (DIVER_VARIANT_URLS.length >= 12 && options?.gender) {
    if (options.gender === 'male') {
      resolvedIdx = MALE_INDICES[resolvedIdx % MALE_INDICES.length];
    } else if (options.gender === 'female') {
      resolvedIdx = FEMALE_INDICES[resolvedIdx % FEMALE_INDICES.length];
    }
  }

  const chosenUrl =
    DIVER_VARIANT_URLS.length > 0
      ? DIVER_VARIANT_URLS[resolvedIdx % DIVER_VARIANT_URLS.length]
      : diverGlbUrl;

  try {
    const { model, animations } = await instantiateNormalizedGlb(chosenUrl, 1.75, {
      yawOffsetRad,
      groundAtZero: false,
    });

    // Apply custom Wetsuit / Drysuit & Fin colors from Gear Shop + ensure transparent mask glass renders crisply
    model.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        const mesh = child as THREE.Mesh;
        const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        const nextMats = mats.map((m) => {
          if (!(m instanceof THREE.MeshStandardMaterial)) return m;
          const cloned = m.clone();
          if (options?.suitColorHex && cloned.name.includes('WetsuitMat')) {
            cloned.color.set(options.suitColorHex);
          }
          if (options?.finColorHex && cloned.name.includes('FinMat')) {
            cloned.color.set(options.finColorHex);
          }
          if (cloned.name.includes('MaskGlassMat')) {
            return new THREE.MeshPhysicalMaterial({
              name: cloned.name,
              color: '#bae6fd',
              transparent: true,
              opacity: 0.16,
              roughness: 0.015,
              metalness: 0.08,
              ior: 1.54,
              clearcoat: 1.0,
              clearcoatRoughness: 0.01,
              reflectivity: 1.0,
              iridescence: 0.45,
              iridescenceIOR: 1.33,
              envMapIntensity: 1.75,
              depthWrite: false,
            });
          } else if (cloned.name.includes('WetsuitMat')) {
            cloned.roughness = 0.68;
            cloned.metalness = 0.04;
            cloned.envMapIntensity = 1.1;
          } else if (/(SuitPanelMat|ArmorPadMat|GloveMat)/i.test(cloned.name)) {
            cloned.roughness = 0.68;
            cloned.metalness = 0.04;
            cloned.envMapIntensity = 1.05;
          } else if (cloned.name.includes('CorduraMat')) {
            cloned.roughness = 0.84;
            cloned.metalness = 0.03;
          } else if (cloned.name.includes('SkinMat')) {
            cloned.roughness = 0.40;
            cloned.metalness = 0.0;
          } else if (cloned.name.includes('HairMat')) {
            cloned.roughness = 0.74;
          } else if (/(BCD|Wing|Harness|Strap)/i.test(cloned.name)) {
            cloned.roughness = 0.86;
            cloned.metalness = 0.04;
          } else if (/(Hose|Reg|Mouthpiece|MaskStrap|Skirt)/i.test(cloned.name)) {
            cloned.roughness = 0.56;
            cloned.metalness = 0.02;
          } else if (/(Tank|Valve|Metal|Chrome|Buckle)/i.test(cloned.name)) {
            cloned.metalness = cloned.name.includes('Tank') ? 0.82 : 0.90;
            cloned.roughness = cloned.name.includes('Tank') ? 0.34 : 0.22;
            cloned.envMapIntensity = cloned.name.includes('Tank') ? 1.1 : 1.25;
          } else if (/(SPGDialFace|ComputerScreen|CompassDial|TorchLensMat)/i.test(cloned.name)) {
            cloned.roughness = 0.14;
            cloned.metalness = 0.05;
          }
          return cloned;
        });
        mesh.material = Array.isArray(mesh.material) ? nextMats : nextMats[0];
      }
    });

    root.add(model);

    let mixer: THREE.AnimationMixer | null = null;
    if (animations.length > 0) {
      mixer = new THREE.AnimationMixer(model);
      const action = mixer.clipAction(animations[0]);
      action.time = index * 0.45;
      action.play();
    }

    const spine = model.getObjectByName('Spine') ?? null;
    const head = model.getObjectByName('Head') ?? null;
    const hairTail = model.getObjectByName('Hair_Tail') ?? null;
    const armL = model.getObjectByName('Arm_L') ?? null;
    const armR = model.getObjectByName('Arm_R') ?? null;
    const regMouth = model.getObjectByName('RegulatorMouth') ?? null;
    const hipL = model.getObjectByName('Hip_L') ?? null;
    const hipR = model.getObjectByName('Hip_R') ?? null;
    const kneeL = model.getObjectByName('Knee_L') ?? null;
    const kneeR = model.getObjectByName('Knee_R') ?? null;
    const ankleL = model.getObjectByName('Ankle_L') ?? null;
    const ankleR = model.getObjectByName('Ankle_R') ?? null;
    const finL = model.getObjectByName('Fin_L') ?? null;
    const finR = model.getObjectByName('Fin_R') ?? null;

    return {
      group: root,
      spine,
      head,
      hairTail,
      armL,
      armR,
      regMouth,
      hipL,
      hipR,
      kneeL,
      kneeR,
      ankleL,
      ankleR,
      finL,
      finR,
      mixer,
      torchLight,
    };
  } catch (err) {
    console.warn('[DiverGLB] Failed to parse diver GLB, using fallback:', err);
    const fallbackSuit = new THREE.MeshStandardMaterial({
      color: options?.suitColorHex || '#0f172a',
      roughness: 0.7,
    });
    const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.2, 0.7, 6, 10), fallbackSuit);
    torso.rotation.x = Math.PI / 2;
    root.add(torso);
    return { group: root, kneeL: null, kneeR: null, finL: null, finR: null, mixer: null, torchLight };
  }
}
