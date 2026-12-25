import * as THREE from 'three';
import { GLTF, GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { clone as cloneSkinned } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';

const loader = new GLTFLoader();
loader.setMeshoptDecoder(MeshoptDecoder);
const gltfCache = new Map<string, Promise<GLTF>>();

/**
 * Loads and caches a Base64-inlined `.glb` asset once so multiple instances
 * (divers, turtles, coral oases) share the same parsed buffers & textures.
 */
export function loadInlinedGlbOnce(dataUrl: string): Promise<GLTF> {
  let pending = gltfCache.get(dataUrl);
  if (!pending) {
    pending = loader.loadAsync(dataUrl);
    gltfCache.set(dataUrl, pending);
  }
  return pending;
}

/**
 * Normalizes color spaces (sRGB for color, linear for normal/roughness/data)
 * and enables underwater fog + shadow flags on a cloned `.glb` scene.
 */
export function normalizeGlbHierarchy(root: THREE.Object3D): void {
  root.traverse((child) => {
    if ((child as THREE.Mesh).isMesh) {
      const mesh = child as THREE.Mesh;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      mats.forEach((m) => {
        if (m instanceof THREE.MeshStandardMaterial) {
          m.fog = true;
          if (m.map) m.map.colorSpace = THREE.SRGBColorSpace;
          if (m.emissiveMap) m.emissiveMap.colorSpace = THREE.SRGBColorSpace;
          if (m.normalMap) m.normalMap.colorSpace = THREE.NoColorSpace;
          if (m.roughnessMap) m.roughnessMap.colorSpace = THREE.NoColorSpace;
          if (m.metalnessMap) m.metalnessMap.colorSpace = THREE.NoColorSpace;
        }
      });
    }
  });
}

/**
 * Clones a cached `.glb` template, scales its largest dimension to `targetSizeM`,
 * and optionally seats its bottom at Y=0 (`groundAtZero=true`) or centers at origin.
 */
export async function instantiateNormalizedGlb(
  dataUrl: string,
  targetSizeM: number,
  options?: { yawOffsetRad?: number; groundAtZero?: boolean }
): Promise<{ model: THREE.Object3D; animations: THREE.AnimationClip[] }> {
  const gltf = await loadInlinedGlbOnce(dataUrl);
  const rawModel = cloneSkinned(gltf.scene);
  normalizeGlbHierarchy(rawModel);
  rawModel.updateMatrixWorld(true);

  const wrapper = new THREE.Group();
  wrapper.add(rawModel);

  const box = new THREE.Box3().setFromObject(rawModel);
  if (!box.isEmpty()) {
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);
    const maxDim = Math.max(size.x, size.y, size.z, 0.01);
    const scaleFactor = targetSizeM / maxDim;
    rawModel.scale.multiplyScalar(scaleFactor);

    if (options?.groundAtZero) {
      rawModel.position.set(
        -center.x * scaleFactor,
        -box.min.y * scaleFactor,
        -center.z * scaleFactor
      );
    } else {
      rawModel.position.set(
        -center.x * scaleFactor,
        -center.y * scaleFactor,
        -center.z * scaleFactor
      );
    }
  }

  if (options?.yawOffsetRad) {
    wrapper.rotation.y = options.yawOffsetRad;
  }

  return { model: wrapper, animations: gltf.animations || [] };
}

/**
 * Extracts and unit-normalizes a Mesh's BufferGeometry (max dimension = 1.0m)
 * from a cached `.glb` for GPU `InstancedMesh` rendering, preventing raw cm/mm scales from exploding.
 */
export async function extractGlbMeshGeometry(
  dataUrl: string,
  options?: { groundAtZero?: boolean }
): Promise<THREE.BufferGeometry | null> {
  try {
    const gltf = await loadInlinedGlbOnce(dataUrl);
    let found: THREE.BufferGeometry | null = null;
    gltf.scene.traverse((child) => {
      if (!found && (child as THREE.Mesh).isMesh) {
        const g = (child as THREE.Mesh).geometry.clone();
        g.computeBoundingBox();
        const bb = g.boundingBox;
        if (bb) {
          const size = new THREE.Vector3();
          const center = new THREE.Vector3();
          bb.getSize(size);
          bb.getCenter(center);
          const maxDim = Math.max(size.x, size.y, size.z, 0.001);
          const yOffset = options?.groundAtZero ? -bb.min.y : -center.y;
          g.translate(-center.x, yOffset, -center.z);
          g.scale(1 / maxDim, 1 / maxDim, 1 / maxDim);
          g.computeBoundingBox();
          g.computeVertexNormals();
        }
        found = g;
      }
    });
    return found;
  } catch {
    return null;
  }
}
