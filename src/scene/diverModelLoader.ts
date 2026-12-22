import * as THREE from 'three';
import diverGlbUrl from '../assets/diver.glb?inline';
import { instantiateNormalizedGlb } from './glbInlineCache';

export interface DiverInstanceHandle {
  group: THREE.Group;
  kneeL: THREE.Object3D | null;
  kneeR: THREE.Object3D | null;
  finL: THREE.Object3D | null;
  finR: THREE.Object3D | null;
  mixer: THREE.AnimationMixer | null;
  torchLight: THREE.PointLight;
}

/**
 * Creates a buddy diver instance from the Base64-inlined `src/assets/diver.glb`.
 * Falls back safely to a lightweight procedural diver if GLB parsing fails.
 */
export async function createInlinedDiverInstance(
  index: number,
  yawOffsetRad = 0
): Promise<DiverInstanceHandle> {
  const root = new THREE.Group();

  const torchLight = new THREE.PointLight('#fef08a', 0, 14, 1.5);
  torchLight.position.set(0.25, -0.1, -0.8);
  root.add(torchLight);

  try {
    const { model, animations } = await instantiateNormalizedGlb(diverGlbUrl, 1.75, {
      yawOffsetRad,
      groundAtZero: false,
    });
    root.add(model);

    let mixer: THREE.AnimationMixer | null = null;
    if (animations.length > 0) {
      mixer = new THREE.AnimationMixer(model);
      const action = mixer.clipAction(animations[0]);
      action.time = index * 0.45;
      action.play();
    }

    const kneeL = model.getObjectByName('Knee_L') ?? null;
    const kneeR = model.getObjectByName('Knee_R') ?? null;
    const finL = model.getObjectByName('Fin_L') ?? null;
    const finR = model.getObjectByName('Fin_R') ?? null;

    return { group: root, kneeL, kneeR, finL, finR, mixer, torchLight };
  } catch (err) {
    console.warn('[DiverGLB] Failed to parse inlined diver.glb, using fallback:', err);
    const fallbackSuit = new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.7 });
    const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.2, 0.7, 6, 10), fallbackSuit);
    torso.rotation.x = Math.PI / 2;
    root.add(torso);
    return { group: root, kneeL: null, kneeR: null, finL: null, finR: null, mixer: null, torchLight };
  }
}
