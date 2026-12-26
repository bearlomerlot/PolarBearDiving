import * as THREE from 'three';
import diverGlbUrl from '../assets/diver.glb?inline';
import { instantiateNormalizedGlb } from './glbInlineCache';

const diverVariants = import.meta.glob('../assets/models/divers/*.glb', {
  query: '?inline',
  import: 'default',
  eager: true,
}) as Record<string, string>;

const DIVER_VARIANT_URLS: string[] = Object.keys(diverVariants)
  .sort()
  .map((k) => diverVariants[k])
  .filter(Boolean);

export interface DiverInstanceHandle {
  group: THREE.Group;
  spine?: THREE.Object3D | null;
  head?: THREE.Object3D | null;
  armL?: THREE.Object3D | null;
  armR?: THREE.Object3D | null;
  regMouth?: THREE.Object3D | null;
  kneeL: THREE.Object3D | null;
  kneeR: THREE.Object3D | null;
  finL: THREE.Object3D | null;
  finR: THREE.Object3D | null;
  mixer: THREE.AnimationMixer | null;
  torchLight: THREE.PointLight;
}

export interface DiverCustomizeOptions {
  suitColorHex?: string;
  finColorHex?: string;
  variantIndex?: number;
}

/**
 * Creates a buddy or player diver instance from the 12 Blender-generated
 * diver variants (tall/short/slim/stocky, male/female, wetsuit/drysuit)
 * with live wetsuit & fin color customization.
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

  const vIdx = options?.variantIndex ?? index;
  const chosenUrl =
    DIVER_VARIANT_URLS.length > 0
      ? DIVER_VARIANT_URLS[Math.abs(vIdx) % DIVER_VARIANT_URLS.length]
      : diverGlbUrl;

  try {
    const { model, animations } = await instantiateNormalizedGlb(chosenUrl, 1.75, {
      yawOffsetRad,
      groundAtZero: false,
    });

    // Apply custom Wetsuit / Drysuit & Fin colors from Gear Shop
    if (options?.suitColorHex || options?.finColorHex) {
      model.traverse((child) => {
        if ((child as THREE.Mesh).isMesh) {
          const mesh = child as THREE.Mesh;
          const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
          const nextMats = mats.map((m) => {
            if (!(m instanceof THREE.MeshStandardMaterial)) return m;
            const cloned = m.clone();
            if (options.suitColorHex && cloned.name.includes('WetsuitMat')) {
              cloned.color.set(options.suitColorHex);
            }
            if (options.finColorHex && cloned.name.includes('FinMat')) {
              cloned.color.set(options.finColorHex);
            }
            return cloned;
          });
          mesh.material = Array.isArray(mesh.material) ? nextMats : nextMats[0];
        }
      });
    }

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
    const armL = model.getObjectByName('Arm_L') ?? null;
    const armR = model.getObjectByName('Arm_R') ?? null;
    const regMouth = model.getObjectByName('RegulatorMouth') ?? null;
    const kneeL = model.getObjectByName('Knee_L') ?? null;
    const kneeR = model.getObjectByName('Knee_R') ?? null;
    const finL = model.getObjectByName('Fin_L') ?? null;
    const finR = model.getObjectByName('Fin_R') ?? null;

    return { group: root, spine, head, armL, armR, regMouth, kneeL, kneeR, finL, finR, mixer, torchLight };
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
