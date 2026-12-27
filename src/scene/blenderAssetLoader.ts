import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { BlenderAssetPlacement } from '../types/dive';
import { createProceduralPbrSet } from './pbrTextures';
import { configureTextureQuality } from './glbInlineCache';

const gltfLoader = new GLTFLoader();

/**
 * Creates a soft radial contact-shadow / AO decal placed at the seabed seam
 * under rocks, coral arches, and wrecks so nothing looks pasted onto flat sand.
 */
function createContactShadowDecal(radius: number): THREE.Mesh {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(
    size / 2,
    size / 2,
    size * 0.08,
    size / 2,
    size / 2,
    size * 0.5
  );
  grad.addColorStop(0, 'rgba(4, 18, 30, 0.55)');
  grad.addColorStop(0.55, 'rgba(6, 24, 38, 0.25)');
  grad.addColorStop(1, 'rgba(6, 24, 38, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  configureTextureQuality(tex, true);
  const mat = new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(radius * 2, radius * 2), mat);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = 0.06;
  return mesh;
}

/**
 * Enforces correct color spaces (sRGB for albedo/emissive, linear for data maps),
 * trilinear mipmaps, hardware-clamped anisotropy, underwater fog, and shadow flags.
 */
function normalizeImportedGlbMaterials(root: THREE.Object3D): void {
  root.traverse((child) => {
    if ((child as THREE.Mesh).isMesh) {
      const mesh = child as THREE.Mesh;
      mesh.castShadow = true;
      mesh.receiveShadow = true;

      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      mats.forEach((mat) => {
        if (!mat) return;
        if (mat instanceof THREE.MeshStandardMaterial) {
          mat.fog = true;
          mat.envMapIntensity = 0.75;
          configureTextureQuality(mat.map, true);
          configureTextureQuality(mat.emissiveMap, true);
          configureTextureQuality(mat.normalMap, false);
          configureTextureQuality(mat.roughnessMap, false);
          configureTextureQuality(mat.metalnessMap, false);
          configureTextureQuality(mat.aoMap, false);
          configureTextureQuality(mat.bumpMap, false);
          mat.needsUpdate = true;
        }
      });
    }
  });
}

/**
 * Grounds an imported `.glb` scene so its bounding-box bottom sits slightly
 * below local Y=0 (-0.12m) for natural seabed seating.
 */
function groundGlbToLocalOrigin(root: THREE.Object3D, sinkM = 0.12): void {
  const box = new THREE.Box3().setFromObject(root);
  if (!box.isEmpty()) {
    root.position.y -= box.min.y + sinkM;
  }
}

/**
 * Loads a Blender-exported `.glb` / `.gltf` asset from `placement.glbPath`
 * with proper color space, fog/flashlight integration, and seabed grounding.
 * Falls back cleanly to a PBR procedural 3D landmark when `.glb` files are absent.
 */
export async function loadBlenderAssetOrFallback(
  placement: BlenderAssetPlacement
): Promise<THREE.Group> {
  const container = new THREE.Group();
  container.name = placement.id;
  container.position.set(...placement.position);
  container.rotation.set(...placement.rotation);
  container.scale.setScalar(placement.scale);
  container.userData = {
    type: 'landmark',
    placement,
  };

  try {
    if (window.location.protocol !== 'file:') {
      const response = await fetch(placement.glbPath, { method: 'HEAD' });
      const contentType = response.headers.get('content-type') || '';
      if (response.ok && !contentType.includes('text/html')) {
        const gltf = await gltfLoader.loadAsync(placement.glbPath);
        normalizeImportedGlbMaterials(gltf.scene);
        groundGlbToLocalOrigin(gltf.scene, 0.14);
        container.add(gltf.scene);
        container.add(createContactShadowDecal(4.6));
        return container;
      }
    }
  } catch {
    // Use PBR procedural fallback when custom .glb is not yet dropped into public/models/
  }

  const fallbackMesh = buildPbrProceduralLandmark(
    placement.fallbackKind,
    placement.flashlightReactive
  );
  container.add(fallbackMesh);
  container.add(createContactShadowDecal(4.4));
  return container;
}

function buildPbrProceduralLandmark(
  kind: BlenderAssetPlacement['fallbackKind'],
  flashlightReactive?: boolean
): THREE.Group {
  const group = new THREE.Group();
  const emissiveCol = flashlightReactive
    ? new THREE.Color('#0284c7')
    : new THREE.Color('#000000');

  if (kind === 'coral-arch') {
    const pbr = createProceduralPbrSet('coral', '#9a6856', '#bfa08c');
    const archMat = new THREE.MeshPhysicalMaterial({
      map: pbr.map,
      bumpMap: pbr.bumpMap,
      bumpScale: 0.16,
      roughnessMap: pbr.roughnessMap,
      roughness: 0.88,
      metalness: 0.0,
      clearcoat: 0.05,
      clearcoatRoughness: 0.75,
      sheen: 0.22,
      sheenColor: new THREE.Color('#c89d94'),
      emissive: emissiveCol,
      emissiveIntensity: 0.03,
    });
    const archGeo = new THREE.TorusGeometry(4.2, 1.05, 24, 48, Math.PI);
    const arch = new THREE.Mesh(archGeo, archMat);
    arch.position.y = -0.15;
    arch.castShadow = true;
    arch.receiveShadow = true;
    group.add(arch);

    const polypPbr = createProceduralPbrSet('coral', '#9a4f52', '#be8478');
    const polypMat = new THREE.MeshPhysicalMaterial({
      map: polypPbr.map,
      bumpMap: polypPbr.bumpMap,
      bumpScale: 0.12,
      roughnessMap: polypPbr.roughnessMap,
      roughness: 0.84,
      metalness: 0.0,
      sheen: 0.25,
      sheenColor: new THREE.Color('#d2b0a8'),
    });
    for (let i = 0; i < 10; i++) {
      const angle = (i / 9) * Math.PI;
      const polyp = new THREE.Mesh(new THREE.IcosahedronGeometry(0.58, 2), polypMat);
      polyp.position.set(
        Math.cos(angle) * 4.45,
        Math.sin(angle) * 4.45 - 0.15,
        i % 2 === 0 ? 0.55 : -0.55
      );
      polyp.scale.set(1.1, 0.85, 1.0);
      group.add(polyp);
    }
  } else if (kind === 'shipwreck-hull') {
    const steelPbr = createProceduralPbrSet('rust-steel', '#334155', '#7c2d12');
    const hullMat = new THREE.MeshStandardMaterial({
      map: steelPbr.map,
      bumpMap: steelPbr.bumpMap,
      bumpScale: 0.28,
      roughnessMap: steelPbr.roughnessMap,
      roughness: 0.82,
      metalness: 0.52,
    });
    const hull = new THREE.Mesh(new THREE.BoxGeometry(8.5, 3.2, 3.6, 8, 4, 4), hullMat);
    hull.position.y = 1.4;
    hull.castShadow = true;
    hull.receiveShadow = true;
    group.add(hull);

    const bow = new THREE.Mesh(new THREE.ConeGeometry(2.5, 4.4, 16), hullMat);
    bow.rotation.z = -Math.PI / 2;
    bow.position.set(6.1, 1.6, 0);
    group.add(bow);

    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.28, 6.8, 16), hullMat);
    mast.position.set(-1.5, 5.4, 0);
    mast.rotation.z = 0.18;
    group.add(mast);
  } else if (kind === 'kelp-cluster') {
    const kelpPbr = createProceduralPbrSet('organic-shell', '#14532d', '#4d7c0f');
    const stalkMat = new THREE.MeshPhysicalMaterial({
      map: kelpPbr.map,
      bumpMap: kelpPbr.bumpMap,
      bumpScale: 0.08,
      roughness: 0.55,
      sheen: 0.4,
      sheenColor: new THREE.Color('#86efac'),
      clearcoat: 0.25,
    });
    for (let i = 0; i < 11; i++) {
      const h = 7.5 + (i % 4) * 2.5;
      const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.22, h, 12), stalkMat);
      stalk.position.set(
        Math.cos(i * 1.1) * 2.5,
        h * 0.45,
        Math.sin(i * 1.1) * 2.5
      );
      stalk.rotation.z = Math.sin(i) * 0.14;
      group.add(stalk);
    }
  } else if (kind === 'relic-anchor') {
    const ironPbr = createProceduralPbrSet('rust-steel', '#292524', '#78350f');
    const ironMat = new THREE.MeshStandardMaterial({
      map: ironPbr.map,
      bumpMap: ironPbr.bumpMap,
      bumpScale: 0.25,
      roughnessMap: ironPbr.roughnessMap,
      metalness: 0.65,
      roughness: 0.78,
    });
    const shank = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 4.2, 16), ironMat);
    shank.position.y = 1.8;
    group.add(shank);
    const fluke = new THREE.Mesh(new THREE.TorusGeometry(1.4, 0.22, 14, 28, Math.PI), ironMat);
    fluke.position.y = 0.2;
    fluke.rotation.z = Math.PI;
    group.add(fluke);
  } else {
    // Low-profile natural reef outcrop (no giant gray spheres)
    const rockPbr = createProceduralPbrSet('rock', '#3f4f5c', '#1e5b53');
    const rockMat = new THREE.MeshStandardMaterial({
      map: rockPbr.map,
      bumpMap: rockPbr.bumpMap,
      bumpScale: 0.28,
      roughnessMap: rockPbr.roughnessMap,
      roughness: 0.9,
      metalness: 0.04,
      emissive: emissiveCol,
      emissiveIntensity: 0.03,
    });
    const base = new THREE.Mesh(new THREE.SphereGeometry(2.4, 18, 12), rockMat);
    base.scale.set(1.6, 0.42, 1.3);
    base.position.y = 0.2;
    base.receiveShadow = true;
    group.add(base);
  }

  return group;
}
