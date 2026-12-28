import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { FXAAShader } from 'three/examples/jsm/shaders/FXAAShader.js';
import {
  ControlInputs,
  DiveSite,
  DiverRole,
  DsmbColor,
  EntryMethod,
  FlashlightMode,
  Gender,
  PhotoFilterMode,
  PhysicsState,
  SpawnedSpeciesInstance,
  SuitType,
  WeatherType,
} from '../types/dive';
import { loadBlenderAssetOrFallback } from './blenderAssetLoader';
import { createInlinedDiverInstance, DiverInstanceHandle } from './diverModelLoader';
import { animateDiverBiomechanics } from './diverAnimationEngine';
import {
  configureTextureQuality,
  instantiateNormalizedGlb,
  setGlobalMaxAnisotropy,
} from './glbInlineCache';
import {
  MarineGlbKey,
  getMarineGlbHeadYawRad,
  tryExtractMarineGlbGeometry,
  tryInstantiateMarineGlb,
} from './marineAssetRegistry';
import { createPlushFurPbrSet, createProceduralPbrSet, createWetsuitPatternPbrSet, PbrTextureSet } from './pbrTextures';
import {
  applyBeerLambertUnderwaterShader,
  applyFinFlexShader,
  createBackscatterParticleShaderMaterial,
  createFlowingLightShaftMaterial,
  createSnellsWindowShaderMaterial,
  createSoftParticleTexture,
  createSwimmingFishShaderMaterial,
  createThermoclineShimmerMaterial,
  createUnderwaterDomeShaderMaterial,
  createUnderwaterOpticsUniforms,
  createVolumetricBeamShaderMaterial,
  QUALITY_PRESETS,
  UnderwaterColorGradingShader,
  UnderwaterOpticsUniforms,
  UnderwaterQualityConfig,
} from './underwaterShaders';
import {
  createCoralSpriteTexture,
  createFishSpriteTexture,
  createMantaSpottedTexture,
} from './organicMarineTextures';
import { audioHaptics } from '../engine/audioHaptics';
import { getSeabedHeight } from '../engine/reefObstacles';
import { computeGearBonuses, WetsuitPatternId } from '../engine/progressionStore';
import { RemoteDiverState } from '../engine/multiplayerRoom';
import { recordTelemetryEvent } from '../engine/telemetryQueue';
import blenderPanoUrl from '../assets/kenting_hd_360.jpg';
import reefCoralGlbUrl from '../assets/reef_coral.glb?inline';

export interface DiveHighlightFrame {
  dataUrl: string;
  timestampSec: number;
  depthM: number;
  label: string;
}

export interface LivePhotoResult {
  dataUrl: string;
  spottedSpecies: SpawnedSpeciesInstance | null;
  photoScore: number;
  framingNote: string;
  hitTeddyBear: boolean;
  hitChristStatue: boolean;
}

interface DiveSceneCanvasProps {
  site: DiveSite;
  entryMethod: EntryMethod;
  buddyCount: number;
  diverRole: DiverRole;
  qualityMode: 'high' | 'eco';
  physicsRef: React.MutableRefObject<PhysicsState>;
  controlsRef: React.MutableRefObject<ControlInputs>;
  headingRef: React.MutableRefObject<number>;
  pitchRef: React.MutableRefObject<number>;
  gpsTurnDeltaRef: React.MutableRefObject<number>;
  gpsChunkCount: number;
  capturePhotoRequestRef: React.MutableRefObject<((result: LivePhotoResult) => void) | null>;
  sandKickActiveRef: React.MutableRefObject<boolean>;
  dsmbColor?: DsmbColor;
  photoFilter?: PhotoFilterMode;
  rescueVictimPos?: [number, number, number] | null;
  remotePeersRef?: React.MutableRefObject<RemoteDiverState[]>;
  speciesList: SpawnedSpeciesInstance[];
  weather?: WeatherType;
  gyroEnabled: boolean;
  batterySaver?: boolean;
  thirdPerson?: boolean;
  diverGender?: Gender;
  wetsuitColorHex?: string;
  wetsuitPattern?: WetsuitPatternId;
  finColorHex?: string;
  equippedGear?: string[];
  suitId?: SuitType;
  trimTiltRatio?: number;
  onBuddyDistanceUpdate?: (distM: number) => void;
  onTurtleTouch?: () => void;
  onTrashCollected?: () => void;
  onRelicCollected?: (relicName: string) => void;
  onSpeciesDiscovered: (instance: SpawnedSpeciesInstance) => void;
  onSelectSpecies: (instance: SpawnedSpeciesInstance) => void;
  onAutoHighlightCapture?: (frame: DiveHighlightFrame) => void;
  activeSignalRef?: React.MutableRefObject<{ id: string; atMs: number } | null>;
  lastEqualizeAtMsRef?: React.MutableRefObject<number>;
}

/**
 * Shared height function... (buddies loaded from Base64-inlined diver.glb via diverModelLoader.ts)
 */

/**
 * Builds a rich Blender-style procedural 3D Kenting seabed, grounded coral bommies,
 * scattered coral rubble/shell fragments, and boat/shore entry props.
 */
function buildOceanEnvironmentGroup(
  site: DiveSite,
  entryMethod: EntryMethod,
  qCfg: UnderwaterQualityConfig,
  uwUniforms?: UnderwaterOpticsUniforms,
  maxAniso = 8
): THREE.Group {
  const env = new THREE.Group();
  const floorDepth = -site.maxDepthM + 2;
  const surfaceSnapMeshes: { inst: THREE.InstancedMesh; yOffsets: Float32Array }[] = [];
  const surfaceSnapGroups: { group: THREE.Object3D; x: number; z: number; yOffset: number }[] = [];

  // Deterministic pseudo-random helper for repeatable reef clusters
  const hash01 = (n: number) => {
    const x = Math.sin((n + (site.isRandomSite ? 791.3 : 0)) * 127.1 + 311.7) * 43758.5453;
    return x - Math.floor(x);
  };

  // 1. True 2D-Grid PBR Seabed Terrain (220x220m, full slope, steep faults & zero floating corals)
  const geo = new THREE.PlaneGeometry(220, 220, qCfg.seabedSegments, qCfg.seabedSegments);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const isVolcanicSite = /orchid|mikomoto|silfra|norway/i.test(site.id);
  const sandColors = new Float32Array(pos.count * 3);
  const sandLight = new THREE.Color(isVolcanicSite ? '#64748b' : '#f3e5c8');
  const sandMid = new THREE.Color(isVolcanicSite ? '#475569' : '#d6be96');
  const sandMineral = new THREE.Color(isVolcanicSite ? '#334155' : '#94a38b');
  const sandShell = new THREE.Color(isVolcanicSite ? '#78716c' : '#e2b89b');
  const tmpSandCol = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const r = Math.hypot(x, z);
    // Steep outer reef bowl rim rising slightly outside playable radius r>92, clamped below surface so terrain never overhangs shallow divers
    const rimLift = r > 92 ? Math.min(8, (r - 92) * 0.25) : 0;
    const h = Math.min(site.maxDepthM - 4.4, getSeabedHeight(x, z, site, entryMethod) + rimLift);
    pos.setY(i, h);
    const patch = Math.sin(x * 0.08 + z * 0.06) * 0.5 + Math.cos(x * 0.19 - z * 0.15) * 0.5;
    const shellPatch = Math.sin(x * 0.14 - z * 0.11 + 1.7);
    if (h > 2.2 || patch < -0.35) {
      tmpSandCol.copy(sandMineral).lerp(sandMid, 0.45);
    } else if (shellPatch > 0.45) {
      tmpSandCol.copy(sandMid).lerp(sandShell, (shellPatch - 0.45) * 1.4);
    } else {
      tmpSandCol.copy(sandMid).lerp(sandLight, Math.max(0, Math.min(1, patch * 0.5 + 0.5)));
    }
    sandColors[i * 3] = tmpSandCol.r;
    sandColors[i * 3 + 1] = tmpSandCol.g;
    sandColors[i * 3 + 2] = tmpSandCol.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(sandColors, 3));
  geo.computeVertexNormals();

  const sandPbr = createProceduralPbrSet(
    'sand',
    isVolcanicSite ? '#475569' : site.panorama.palette.seabed,
    isVolcanicSite ? '#334155' : '#dfd0b4',
    maxAniso
  );
  sandPbr.map.repeat.set(9, 9);
  sandPbr.bumpMap.repeat.set(9, 9);
  sandPbr.normalMap.repeat.set(9, 9);
  sandPbr.roughnessMap.repeat.set(9, 9);
  const seabedMat = new THREE.MeshStandardMaterial({
    map: sandPbr.map,
    normalMap: sandPbr.normalMap,
    normalScale: new THREE.Vector2(0.72, 0.72),
    roughnessMap: sandPbr.roughnessMap,
    roughness: 0.92,
    metalness: 0.0,
    vertexColors: true,
    side: THREE.DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: 2,
    polygonOffsetUnits: 2,
  });
  if (uwUniforms) applyBeerLambertUnderwaterShader(seabedMat, uwUniforms, 0.36);
    const seabed = new THREE.Mesh(geo, seabedMat);
    seabed.position.y = floorDepth;
    seabed.receiveShadow = true;
    env.add(seabed);

    // Load site-specific Blender 5.3 terrain GLB (with caves, faults & site landmarks)
    const siteGlbUrl =
      site.id === 'kenting-outlet'
        ? './models/kenting_outlet_map.glb'
        : `./models/sites/site_${site.id}.glb`;
    instantiateNormalizedGlb(siteGlbUrl, site.id === 'kenting-outlet' ? 140 : 120, {
      groundAtZero: false,
    })
      .then(({ model }) => {
        const yLift = site.id === 'kenting-outlet' ? Math.min(5.2, Math.max(0, site.maxDepthM - 16)) : -0.65;
        model.position.set(0, floorDepth + yLift, 0);
        if (uwUniforms) {
          model.traverse((child) => {
            if ((child as THREE.Mesh).isMesh) {
              const m = (child as THREE.Mesh).material;
              if (m instanceof THREE.MeshStandardMaterial) {
                m.roughness = Math.max(m.roughness, 0.78);
                m.metalness = Math.min(m.metalness, 0.12);
                m.side = THREE.DoubleSide;
                applyBeerLambertUnderwaterShader(m, uwUniforms, 0.28);
              }
            }
          });
        }
        env.add(model);

        // Snap all procedural corals & oases onto the actual loaded GLB surface so none are buried
        model.updateMatrixWorld(true);
        const gridN = 48;
        const span = 140;
        const half = span * 0.5;
        const step = span / (gridN - 1);
        const grid = new Float32Array(gridN * gridN);
        grid.fill(-9999);
        const raycaster = new THREE.Raycaster();
        const down = new THREE.Vector3(0, -1, 0);
        const origin = new THREE.Vector3(0, floorDepth + 45, 0);
        for (let gx = 0; gx < gridN; gx++) {
          for (let gz = 0; gz < gridN; gz++) {
            origin.x = -half + gx * step;
            origin.z = -half + gz * step;
            raycaster.set(origin, down);
            const hits = raycaster.intersectObject(model, true);
            if (hits.length > 0) {
              grid[gx * gridN + gz] = hits[0].point.y;
            }
          }
        }
        const sampleGlbY = (wx: number, wz: number): number | null => {
          const fx = (wx + half) / step;
          const fz = (wz + half) / step;
          if (fx < 0 || fx >= gridN - 1 || fz < 0 || fz >= gridN - 1) return null;
          const ix = Math.floor(fx);
          const iz = Math.floor(fz);
          const tx = fx - ix;
          const tz = fz - iz;
          const h00 = grid[ix * gridN + iz];
          const h10 = grid[(ix + 1) * gridN + iz];
          const h01 = grid[ix * gridN + iz + 1];
          const h11 = grid[(ix + 1) * gridN + iz + 1];
          if (h00 < -5000 || h10 < -5000 || h01 < -5000 || h11 < -5000) return null;
          return (h00 * (1 - tx) + h10 * tx) * (1 - tz) + (h01 * (1 - tx) + h11 * tx) * tz;
        };

        const tmpMat = new THREE.Matrix4();
        const tmpPos = new THREE.Vector3();
        const tmpQuat = new THREE.Quaternion();
        const tmpScale = new THREE.Vector3();
        surfaceSnapMeshes.forEach(({ inst, yOffsets }) => {
          for (let i = 0; i < inst.count; i++) {
            inst.getMatrixAt(i, tmpMat);
            tmpMat.decompose(tmpPos, tmpQuat, tmpScale);
            const gy = sampleGlbY(tmpPos.x, tmpPos.z);
            if (gy !== null && gy + yOffsets[i] > tmpPos.y) {
              tmpPos.y = gy + yOffsets[i];
              tmpMat.compose(tmpPos, tmpQuat, tmpScale);
              inst.setMatrixAt(i, tmpMat);
            }
          }
          inst.instanceMatrix.needsUpdate = true;
        });
        surfaceSnapGroups.forEach((g) => {
          const gy = sampleGlbY(g.x, g.z);
          if (gy !== null && gy + g.yOffset > g.group.position.y) {
            g.group.position.y = gy + g.yOffset;
          }
        });
      })
      .catch(() => {});

  // 2. Natural Desaturated Multi-Species Coral Reefs & Limestone/Basalt Outcrops
  const coralColors = ['#b3624c', '#a85d6e', '#be9352', '#78587d', '#3c8282', '#9e5045'];
  const coralPbrs = coralColors.map((c) => createProceduralPbrSet('coral', c, '#d4c2a8', maxAniso));
  const rockPbr = createProceduralPbrSet('rock', '#52606b', '#2b5954', maxAniso);
  rockPbr.map.repeat.set(3, 3);
  rockPbr.normalMap.repeat.set(3, 3);
  rockPbr.roughnessMap.repeat.set(3, 3);
  const rockBaseMat = new THREE.MeshStandardMaterial({
    map: rockPbr.map,
    normalMap: rockPbr.normalMap,
    normalScale: new THREE.Vector2(0.8, 0.8),
    roughnessMap: rockPbr.roughnessMap,
    roughness: 0.9,
    metalness: 0.0,
    side: THREE.DoubleSide,
  });
  if (uwUniforms) applyBeerLambertUnderwaterShader(rockBaseMat, uwUniforms, 0.24);

  const oasisCount =
    site.id === 'kenting-outlet'
      ? Math.max(26, Math.round(qCfg.coralCount / 3))
      : Math.max(14, Math.round(qCfg.coralCount / 5));
  for (let o = 0; o < oasisCount; o++) {
    const angle = (o / oasisCount) * Math.PI * 2 + (o % 3) * 0.28;
    const ring = o % 3;
    const dist =
      site.id === 'kenting-outlet'
        ? ring === 0
          ? 4.5 + (o % 4) * 2.2
          : ring === 1
            ? 11 + (o % 5) * 2.8
            : 21 + (o % 4) * 4.2
        : ring === 0
          ? 7 + (o % 4) * 2.5
          : ring === 1
            ? 16 + (o % 5) * 3.5
            : 30 + (o % 4) * 6.5;
    const ox = Math.cos(angle) * dist;
    const oz = Math.sin(angle) * dist - 8;
    const groundY = floorDepth + getSeabedHeight(ox, oz, site, entryMethod);

    const oasis = new THREE.Group();
    oasis.position.set(ox, groundY - 0.15, oz);
    surfaceSnapGroups.push({ group: oasis, x: ox, z: oz, yOffset: -0.05 });

    // Attach reef_coral.glb centerpiece with vibrant tint per oasis
    instantiateNormalizedGlb(reefCoralGlbUrl, 3.8 + (o % 3) * 0.8, {
      yawOffsetRad: o * 1.1,
      groundAtZero: true,
    })
      .then(({ model }) => {
        const accentHex = coralColors[o % coralColors.length];
        model.traverse((child) => {
          if ((child as THREE.Mesh).isMesh) {
            const m = (child as THREE.Mesh).material;
            if (m instanceof THREE.MeshStandardMaterial && m.name !== 'Reef_Rock') {
              const cloned = m.clone();
              cloned.color.lerp(new THREE.Color(accentHex), 0.42);
              cloned.roughness = Math.max(cloned.roughness, 0.82);
              cloned.metalness = 0.0;
              if (uwUniforms) applyBeerLambertUnderwaterShader(cloned, uwUniforms, 0.18, 0.0, 0.22);
              (child as THREE.Mesh).material = cloned;
            } else if (m instanceof THREE.MeshStandardMaterial && uwUniforms) {
              const cloned = m.clone();
              cloned.roughness = Math.max(cloned.roughness, 0.88);
              cloned.metalness = 0.0;
              applyBeerLambertUnderwaterShader(cloned, uwUniforms, 0.2);
              (child as THREE.Mesh).material = cloned;
            }
          }
        });
        oasis.add(model);
      })
      .catch(() => {});

    env.add(oasis);
  }

  // Natural reef palette (muted terracotta, dusty rose, ochre, plum, sage, teal — zero neon plastic)
  const vibrantCoralPalette = [
    '#b86d58',
    '#c4845e',
    '#bfa063',
    '#87678c',
    '#4d8a88',
    '#ae6c78',
    '#a35d56',
    '#6e8f70',
  ];
  // 2A. Hybrid Extended Coral & Benthic Carpet (7 species: staghorn, seafan, anemone, rose, whip, crinoid, seagrass)
  const staghornTex = createCoralSpriteTexture('staghorn', maxAniso);
  const seafanTex = createCoralSpriteTexture('seafan', maxAniso);
  const anemoneTex = createCoralSpriteTexture('anemone', maxAniso);
  const roseTex = createCoralSpriteTexture('rose', maxAniso);
  const whipTex = createCoralSpriteTexture('whip', maxAniso);
  const crinoidTex = createCoralSpriteTexture('crinoid', maxAniso);
  const seagrassTex = createCoralSpriteTexture('seagrass', maxAniso);
  const coralSwayAmps = [0.04, 0.16, 0.18, 0.03, 0.22, 0.18, 0.24];
  const spriteCoralMats = [
    staghornTex,
    seafanTex,
    anemoneTex,
    roseTex,
    whipTex,
    crinoidTex,
    seagrassTex,
  ].map((tex, idx) => {
    const mat = new THREE.MeshStandardMaterial({
      map: tex,
      alphaTest: 0.2,
      alphaToCoverage: true,
      side: THREE.DoubleSide,
      roughness: 0.84,
      metalness: 0.0,
    });
    if (uwUniforms) applyBeerLambertUnderwaterShader(mat, uwUniforms, 0.16, coralSwayAmps[idx], 0.26);
    return mat;
  });

  const crossedCoralGeo = new THREE.BufferGeometry();
  const cW = 0.85;
  const cH = 1.38;
  crossedCoralGeo.setAttribute(
    'position',
    new THREE.BufferAttribute(
      new Float32Array([
        -cW, 0, 0, cW, 0, 0, cW, cH, 0, -cW, cH, 0,
        0, 0, -cW, 0, 0, cW, 0, cH, cW, 0, cH, -cW,
      ]),
      3
    )
  );
  crossedCoralGeo.setAttribute(
    'uv',
    new THREE.BufferAttribute(new Float32Array([0, 0, 1, 0, 1, 1, 0, 1, 0, 0, 1, 0, 1, 1, 0, 1]), 2)
  );
  crossedCoralGeo.setIndex([0, 1, 2, 0, 2, 3, 4, 5, 6, 4, 6, 7]);
  crossedCoralGeo.computeVertexNormals();

  const totalInstancedCorals = qCfg.instancedCoralCount;
  const spritePerBatch = Math.floor((totalInstancedCorals * 0.82) / spriteCoralMats.length);
  const moundCount = Math.floor(totalInstancedCorals * 0.14);
  const heroGlbCoralCount = Math.max(24, Math.floor(totalInstancedCorals * 0.04));

  // Precompute 22 multi-species coral & seagrass cluster hubs
  const clusterHubs = Array.from({ length: 22 }, (_, cIdx) => {
    const cAng = (cIdx / 22) * Math.PI * 2 + hash01(500 + cIdx) * 0.45;
    const cDist =
      (site.id === 'kenting-outlet' ? 3.2 : 7) +
      hash01(600 + cIdx) * (site.id === 'kenting-outlet' ? 30 : 58);
    return { x: Math.cos(cAng) * cDist, z: Math.sin(cAng) * cDist };
  });

  const coralDummy = new THREE.Object3D();
  const coralTint = new THREE.Color();

  const isColdWaterSite = site.climate === 'subpolar';
  const isTemperateOrCold = site.climate === 'subpolar' || site.climate === 'temperate';

  // Spread corals densely across reef ridges & wide 4m..115m seabed (skip tropical corals in subpolar/cold waters)
  if (!isColdWaterSite) {
    spriteCoralMats.forEach((mat, mIdx) => {
      const inst = new THREE.InstancedMesh(crossedCoralGeo, mat, spritePerBatch);
      inst.receiveShadow = true;
      const yOffsets = new Float32Array(spritePerBatch);
      for (let i = 0; i < spritePerBatch; i++) {
        const seed = mIdx * 2000 + i + 1;
        let x: number;
        let z: number;
        if (i % 4 !== 0) {
          // 75% form dense multi-species reef clusters (玫瑰珊瑚 + 海扇 + 軟絲 + 海百合 + 海草)
          const hub = clusterHubs[(i + mIdx * 3) % clusterHubs.length];
          const localAng = hash01(seed) * Math.PI * 2;
          const localR = Math.sqrt(hash01(seed + 1)) * (site.id === 'kenting-outlet' ? 7.2 : 9.5);
          x = hub.x + Math.cos(localAng) * localR;
          z = hub.z + Math.sin(localAng) * localR;
        } else {
          const angle = hash01(seed) * Math.PI * 2;
          const maxDist = site.id === 'kenting-outlet' ? 52 : 112;
          const dist = 1.8 + Math.sqrt(hash01(seed + 1)) * maxDist;
          x = Math.cos(angle) * dist;
          z = Math.sin(angle) * dist;
        }
        const yOffset = site.id === 'kenting-outlet' ? -0.22 : -0.28;
        yOffsets[i] = yOffset;
        const y = floorDepth + getSeabedHeight(x, z, site, entryMethod) + yOffset;
        const sc = (site.id === 'kenting-outlet' ? 1.42 : 1.05) + hash01(seed + 2) * 1.5;

        coralDummy.position.set(x, y, z);
        coralDummy.rotation.set(
          (hash01(seed + 3) - 0.5) * 0.24,
          hash01(seed + 4) * Math.PI * 2,
          (hash01(seed + 5) - 0.5) * 0.24
        );
        coralDummy.scale.set(sc, sc * (0.9 + hash01(seed + 6) * 0.6), sc);
        coralDummy.updateMatrix();
        inst.setMatrixAt(i, coralDummy.matrix);

        coralTint.set(vibrantCoralPalette[(i + mIdx * 2) % vibrantCoralPalette.length]);
        coralTint.offsetHSL((hash01(seed + 7) - 0.5) * 0.06, -0.05 + (hash01(seed + 8) - 0.5) * 0.08, (hash01(seed + 9) - 0.5) * 0.1);
        coralTint.lerp(new THREE.Color('#d8d2c5'), 0.16);
        inst.setColorAt(i, coralTint);
      }
      inst.instanceMatrix.needsUpdate = true;
      if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
      surfaceSnapMeshes.push({ inst, yOffsets });
      env.add(inst);
    });

    // Vertical Reef-Wall Sea Fans & Soft Whips (dense encrusting on steep canyon/fault faces)
    const wallFanCount = Math.max(240, qCfg.coralCount * 6);
    const wallFanInst = new THREE.InstancedMesh(crossedCoralGeo, spriteCoralMats[1], wallFanCount);
    const wallYOffsets = new Float32Array(wallFanCount);
    let placedWallFans = 0;
    for (let attempt = 0; attempt < wallFanCount * 6 && placedWallFans < wallFanCount; attempt++) {
      const seed = 77000 + attempt;
      const ang = hash01(seed) * Math.PI * 2;
      const dist = 6 + Math.sqrt(hash01(seed + 1)) * 68;
      const wx = Math.cos(ang) * dist;
      const wz = Math.sin(ang) * dist;
      const hL = getSeabedHeight(wx - 1.2, wz, site, entryMethod);
      const hR = getSeabedHeight(wx + 1.2, wz, site, entryMethod);
      const hD = getSeabedHeight(wx, wz - 1.2, site, entryMethod);
      const hU = getSeabedHeight(wx, wz + 1.2, site, entryMethod);
      const gx = (hR - hL) / 2.4;
      const gz = (hU - hD) / 2.4;
      const slope = Math.hypot(gx, gz);
      if (slope > 0.28 || attempt > wallFanCount * 4) {
        const wy = floorDepth + getSeabedHeight(wx, wz, site, entryMethod) - 0.18;
        wallYOffsets[placedWallFans] = -0.18;
        const sc = 1.15 + hash01(seed + 2) * 1.45;
        const wallYaw = Math.atan2(gx, gz);
        coralDummy.position.set(wx, wy, wz);
        coralDummy.rotation.set(1.05 + hash01(seed + 3) * 0.35, wallYaw, 0);
        coralDummy.scale.set(sc, sc * 1.15, sc);
        coralDummy.updateMatrix();
        wallFanInst.setMatrixAt(placedWallFans, coralDummy.matrix);
        coralTint.set(vibrantCoralPalette[placedWallFans % vibrantCoralPalette.length]);
        wallFanInst.setColorAt(placedWallFans, coralTint);
        placedWallFans++;
      }
    }
    wallFanInst.count = placedWallFans;
    wallFanInst.instanceMatrix.needsUpdate = true;
    if (wallFanInst.instanceColor) wallFanInst.instanceColor.needsUpdate = true;
    surfaceSnapMeshes.push({ inst: wallFanInst, yOffsets: wallYOffsets });
    env.add(wallFanInst);

    // Low-poly brain coral mounds distributed densely across 4m..85m
    const moundGeo = new THREE.SphereGeometry(0.62, 8, 6);
    moundGeo.scale(1.2, 0.78, 1.1);
    const moundMat = new THREE.MeshStandardMaterial({
      map: coralPbrs[0].map,
      normalMap: coralPbrs[0].normalMap,
      normalScale: new THREE.Vector2(0.85, 0.85),
      roughnessMap: coralPbrs[0].roughnessMap,
      roughness: 0.84,
      metalness: 0.0,
    });
    if (uwUniforms) applyBeerLambertUnderwaterShader(moundMat, uwUniforms, 0.24, 0.0, 0.22);
    const moundInst = new THREE.InstancedMesh(moundGeo, moundMat, moundCount);
    moundInst.receiveShadow = true;
    const moundYOffsets = new Float32Array(moundCount);
    for (let i = 0; i < moundCount; i++) {
      const seed = 9000 + i;
      const angle = hash01(seed) * Math.PI * 2;
      const dist = 2.4 + Math.sqrt(hash01(seed + 1)) * (site.id === 'kenting-outlet' ? 38 : 80);
      const x = Math.cos(angle) * dist;
      const z = Math.sin(angle) * dist;
      const yOffset = site.id === 'kenting-outlet' ? -0.28 : -0.36;
      moundYOffsets[i] = yOffset;
      const y = floorDepth + getSeabedHeight(x, z, site, entryMethod) + yOffset;
      const sc = 0.95 + hash01(seed + 2) * 1.55;
      coralDummy.position.set(x, y, z);
      coralDummy.rotation.set(0, hash01(seed + 3) * Math.PI * 2, 0);
      coralDummy.scale.set(sc, sc * 0.85, sc);
      coralDummy.updateMatrix();
      moundInst.setMatrixAt(i, coralDummy.matrix);

      coralTint.set(vibrantCoralPalette[i % vibrantCoralPalette.length]);
      moundInst.setColorAt(i, coralTint);
    }
    moundInst.instanceMatrix.needsUpdate = true;
    if (moundInst.instanceColor) moundInst.instanceColor.needsUpdate = true;
    surfaceSnapMeshes.push({ inst: moundInst, yOffsets: moundYOffsets });
    env.add(moundInst);

    // Hero 3D `.glb` coral accents across 4 distinct species (natural desaturated tones)
    const heroCoralSlots: { key: MarineGlbKey; hex: string; offsetSeed: number }[] = [
      { key: 'coralStaghornOrange', hex: '#b36a52', offsetSeed: 21000 },
      { key: 'coralSeafanPink', hex: '#a46170', offsetSeed: 23000 },
      { key: 'coralTableTeal', hex: '#528784', offsetSeed: 25000 },
      { key: 'coralAnemonePurple', hex: '#7b5c82', offsetSeed: 27000 },
    ];
    heroCoralSlots.forEach(({ key, hex, offsetSeed }, sIdx) => {
      tryExtractMarineGlbGeometry(key, false, true).then((glbGeo) => {
        if (!glbGeo) return;
        const perSlot = Math.max(8, Math.floor(heroGlbCoralCount / heroCoralSlots.length));
        const mat = new THREE.MeshStandardMaterial({
          color: hex,
          roughness: 0.82,
          metalness: 0.0,
        });
        if (uwUniforms) applyBeerLambertUnderwaterShader(mat, uwUniforms, 0.2, 0.0, 0.24);
        const inst = new THREE.InstancedMesh(glbGeo, mat, perSlot);
        const heroYOffsets = new Float32Array(perSlot);
        for (let i = 0; i < perSlot; i++) {
          const seed = offsetSeed + i;
          const angle = hash01(seed) * Math.PI * 2;
          const dist = 4.5 + hash01(seed + 1) * (site.id === 'kenting-outlet' ? 42 : 52);
          const x = Math.cos(angle) * dist;
          const z = Math.sin(angle) * dist;
          heroYOffsets[i] = -0.22;
          const y = floorDepth + getSeabedHeight(x, z, site, entryMethod) - 0.22;
          coralDummy.position.set(x, y, z);
          coralDummy.rotation.set(0, hash01(seed + 2) * Math.PI * 2, 0);
          coralDummy.scale.setScalar(1.2 + hash01(seed + 3) * 1.4);
          coralDummy.updateMatrix();
          inst.setMatrixAt(i, coralDummy.matrix);
          coralTint.set(vibrantCoralPalette[(i + sIdx * 3) % vibrantCoralPalette.length]);
          inst.setColorAt(i, coralTint);
        }
        inst.instanceMatrix.needsUpdate = true;
        if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
        surfaceSnapMeshes.push({ inst, yOffsets: heroYOffsets });
        env.add(inst);
      });
    });
  }

  // 2C. Distinct Site-Specific `.glb` Rock Formations, Cliffs, Caves, Arches, Wrecks & Kelp (>2/3 unique per map)
  const topoMode = site.isRandomSite
    ? (['steep-wall', 'coral-reef', 'shipwreck', 'kelp-forest', 'cold-fjord'][
        Math.floor(hash01(77) * 5)
      ] as DiveSite['topography'])
    : site.topography;

  tryExtractMarineGlbGeometry('seabedRock', true, true).then((rockGeo) => {
    if (!rockGeo) return;
    const rockCount = 88;
    const inst = new THREE.InstancedMesh(rockGeo, rockBaseMat, rockCount);
    inst.receiveShadow = true;
    for (let i = 0; i < rockCount; i++) {
      const seed = 31000 + i;
      let x = 0;
      let z = 0;
      let scX = 2.2;
      let scY = 2.2;
      let scZ = 2.2;

      if (topoMode === 'steep-wall') {
        // Stepped organic reef ridge outcrops (no artificial vertical wall slabs)
        const ang = (i / rockCount) * Math.PI * 1.4 - Math.PI * 0.7;
        const r = 14 + hash01(seed) * 42;
        x = Math.cos(ang) * r - 8;
        z = Math.sin(ang) * r;
        scX = 2.4 + hash01(seed + 1) * 2.2;
        scY = 1.8 + hash01(seed + 2) * 2.1;
        scZ = 2.4 + hash01(seed + 3) * 2.2;
      } else if (topoMode === 'cold-fjord') {
        // Scattered basalt boulders flanking central fjord valley
        const side = i % 2 === 0 ? -1 : 1;
        x = side * (12 + hash01(seed) * 24);
        z = -50 + (i / rockCount) * 100;
        scX = 2.2 + hash01(seed + 1) * 2.0;
        scY = 1.8 + hash01(seed + 2) * 2.0;
        scZ = 2.2 + hash01(seed + 3) * 2.0;
      } else if (topoMode === 'shipwreck') {
        // Crater rim boulders encircling the sunken wreck
        const ang = (i / rockCount) * Math.PI * 2;
        const r = 22 + hash01(seed) * 22;
        x = Math.cos(ang) * r;
        z = Math.sin(ang) * r - 14;
        scX = 2.0 + hash01(seed + 1) * 2.5;
        scY = 2.4 + hash01(seed + 2) * 3.2;
        scZ = 2.0 + hash01(seed + 3) * 2.5;
      } else {
        // Coral reef bommie pinnacles & kelp ridges
        const ang = hash01(seed) * Math.PI * 2;
        const r = 8 + hash01(seed + 1) * 64;
        x = Math.cos(ang) * r;
        z = Math.sin(ang) * r;
        scX = 2.0 + hash01(seed + 2) * 2.6;
        scY = 2.2 + hash01(seed + 3) * 4.0;
        scZ = 2.0 + hash01(seed + 4) * 2.6;
      }

      const y = floorDepth + getSeabedHeight(x, z, site, entryMethod) - 0.78;
      coralDummy.position.set(x, y, z);
      coralDummy.rotation.set(0, hash01(seed + 5) * Math.PI * 2, 0);
      coralDummy.scale.set(scX, scY, scZ);
      coralDummy.updateMatrix();
      inst.setMatrixAt(i, coralDummy.matrix);
    }
    inst.instanceMatrix.needsUpdate = true;
    env.add(inst);
  });

  // 2D. Broad Sea Rock 2 (sea_rock_2.glb) fault cliffs & natural distant reef ridges (no enclosed 4-wall box!)
  tryExtractMarineGlbGeometry('seaRock2', true, true).then((rock2Geo) => {
    if (!rock2Geo) return;
    const count2 = 92;
    const inst2 = new THREE.InstancedMesh(rock2Geo, rockBaseMat, count2);
    inst2.receiveShadow = true;
    for (let i = 0; i < count2; i++) {
      const seed = 55000 + i;
      const isOuterRidge = i < 32;
      const isFaultCliff = i >= 32 && i < 52;
      const ang = isOuterRidge ? (i / 32) * Math.PI * 2 + hash01(seed) * 0.15 : hash01(seed) * Math.PI * 2;
      const r = isOuterRidge ? 128 + hash01(seed + 1) * 26 : 10 + Math.sqrt(hash01(seed + 1)) * 78;
      const x = isFaultCliff
        ? i < 44
          ? 14 + hash01(seed + 1) * 5
          : -45 + ((i - 44) / 8) * 90
        : Math.cos(ang) * r;
      const z = isFaultCliff
        ? i < 44
          ? -55 + ((i - 32) / 11) * 110
          : -28 + hash01(seed + 1) * 4
        : Math.sin(ang) * r;
      const y = floorDepth + getSeabedHeight(x, z, site, entryMethod) - 1.4;
      coralDummy.position.set(x, y, z);
      coralDummy.rotation.set(0, hash01(seed + 2) * Math.PI * 2, 0);
      coralDummy.scale.set(
        isOuterRidge ? 7.2 + hash01(seed + 3) * 3.5 : isFaultCliff ? 6.2 + hash01(seed + 3) * 3.2 : 3.2 + hash01(seed + 3) * 3.2,
        isOuterRidge ? 4.8 + hash01(seed + 4) * 4.5 : isFaultCliff ? 5.6 + hash01(seed + 4) * 3.8 : 2.6 + hash01(seed + 4) * 3.0,
        isOuterRidge ? 7.2 + hash01(seed + 5) * 3.5 : isFaultCliff ? 6.2 + hash01(seed + 5) * 3.2 : 3.2 + hash01(seed + 5) * 3.2
      );
      coralDummy.updateMatrix();
      inst2.setMatrixAt(i, coralDummy.matrix);
    }
    inst2.instanceMatrix.needsUpdate = true;
    env.add(inst2);
  });

  // 12m+ Swim-Through Sea Cave Tunnel in EVERY dive site (and 16m Sapphire Blue Cave in Okinawa)
  const isBlueCave = site.id === 'okinawa-blue-cave';
  const applyTerrainOptics = (rootObj: THREE.Object3D, caustics = 0.24) => {
    if (!uwUniforms) return;
    rootObj.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        const m = (child as THREE.Mesh).material;
        if (m instanceof THREE.MeshStandardMaterial) {
          m.roughness = Math.max(m.roughness, 0.8);
          m.metalness = Math.min(m.metalness, 0.1);
          m.side = THREE.DoubleSide;
          applyBeerLambertUnderwaterShader(m, uwUniforms, caustics);
        }
      }
    });
  };
  tryInstantiateMarineGlb('seaCaveTunnel', isBlueCave ? 16.0 : 12.5, { groundAtZero: true }).then((loaded) => {
    if (!loaded) return;
    applyTerrainOptics(loaded.model, 0.22);
    const cx = isBlueCave ? 0 : 12;
    const cz = isBlueCave ? -14 : -20;
    const cy = floorDepth + getSeabedHeight(cx, cz, site, entryMethod) - 0.25;
    loaded.model.position.set(cx, cy, cz);
    loaded.model.rotation.y = isBlueCave ? 0.12 : 0.45;
    env.add(loaded.model);

    if (isBlueCave) {
      // Iconic Okinawa Blue Cave sapphire sunlight reflection
      const blueCaveGlow = new THREE.PointLight('#38bdf8', 18, 28, 1.1);
      blueCaveGlow.position.set(cx, cy + 3.2, cz - 2.5);
      env.add(blueCaveGlow);
    }
  });

  // Rich Seabed Benthic Creatures (Crabs, Sea Cucumbers, Sea Urchins, Seahorses, Giant Shells)
  const benthicSpecs: { key: MarineGlbKey; scale: number; count: number; spread: number }[] = [
    { key: 'sandCrab', scale: 0.72, count: 14, spread: 36 },
    { key: 'seaCucumber', scale: 0.85, count: 12, spread: 38 },
    { key: 'seaUrchin', scale: 0.65, count: 16, spread: 42 },
    { key: 'seahorse', scale: 0.68, count: 10, spread: 32 },
    { key: 'giantShell', scale: 1.05, count: 12, spread: 40 },
  ];
  benthicSpecs.forEach((bSpec, bIdx) => {
    tryExtractMarineGlbGeometry(bSpec.key, true, true).then((geo) => {
      if (!geo) return;
      const mat = new THREE.MeshStandardMaterial({
        color:
          bSpec.key === 'sandCrab'
            ? '#ea580c'
            : bSpec.key === 'seaCucumber'
              ? '#451a03'
              : bSpec.key === 'seaUrchin'
                ? '#3b0764'
                : bSpec.key === 'seahorse'
                  ? '#f59e0b'
                  : '#fef3c7',
        roughness: 0.58,
      });
      const inst = new THREE.InstancedMesh(geo, mat, bSpec.count);
      inst.receiveShadow = true;
      for (let i = 0; i < bSpec.count; i++) {
        const seed = 83000 + bIdx * 100 + i;
        const ang = hash01(seed) * Math.PI * 2;
        const dist = 3.5 + hash01(seed + 1) * bSpec.spread;
        const bx = Math.cos(ang) * dist;
        const bz = Math.sin(ang) * dist;
        const hC = getSeabedHeight(bx, bz, site, entryMethod);
        const slope =
          Math.abs(getSeabedHeight(bx + 1.2, bz, site, entryMethod) - hC) +
          Math.abs(getSeabedHeight(bx, bz + 1.2, site, entryMethod) - hC);
        // Item 22: Keep sand creatures off vertical cliffs & seat flush into sand
        const by = slope > 0.32 ? -999 : floorDepth + hC + (bSpec.key === 'seahorse' ? 0.42 : -0.04);
        coralDummy.position.set(bx, by, bz);
        coralDummy.rotation.set(0, hash01(seed + 2) * Math.PI * 2, 0);
        coralDummy.scale.setScalar(bSpec.scale * (0.8 + hash01(seed + 3) * 0.45));
        coralDummy.updateMatrix();
        inst.setMatrixAt(i, coralDummy.matrix);
      }
      inst.instanceMatrix.needsUpdate = true;
      env.add(inst);
    });
  });

  const caveCoords: [number, number, number][] = [
    [-22, -26, 0.4],
    [26, -34, -0.65],
  ];
  caveCoords.forEach(([cx, cz, rotY]) => {
    tryInstantiateMarineGlb('seaCave', 11.0, { groundAtZero: true }).then((loaded) => {
      if (!loaded) return;
      applyTerrainOptics(loaded.model, 0.22);
      const cy = floorDepth + getSeabedHeight(cx, cz, site, entryMethod) - 0.35;
      loaded.model.position.set(cx, cy, cz);
      loaded.model.rotation.y = rotY;
      env.add(loaded.model);
    });
  });

  // 2E. 320 Smooth Seabed Pebbles & Shells + Lush Seagrass Meadow across sandy flats
  const pebbleGeo = new THREE.IcosahedronGeometry(0.18, 2);
  const pebbleMat = new THREE.MeshStandardMaterial({ roughness: 0.72 });
  const pebbleInst = new THREE.InstancedMesh(pebbleGeo, pebbleMat, 320);
  const pebblePalette = ['#f8fafc', '#fde68a', '#fda4af', '#d6d3d1', '#fed7aa', '#99f6e4'];
  for (let i = 0; i < 320; i++) {
    const seed = 71000 + i;
    const ang = hash01(seed) * Math.PI * 2;
    const dist = 3.5 + hash01(seed + 1) * 115;
    const px = Math.cos(ang) * dist;
    const pz = Math.sin(ang) * dist;
    const py = floorDepth + getSeabedHeight(px, pz, site, entryMethod) - 0.05;
    coralDummy.position.set(px, py, pz);
    coralDummy.rotation.set(hash01(seed + 2) * 3, hash01(seed + 3) * 6, hash01(seed + 4) * 3);
    coralDummy.scale.set(0.7 + hash01(seed + 5) * 1.4, 0.38 + hash01(seed + 6) * 0.6, 0.7 + hash01(seed + 7) * 1.4);
    coralDummy.updateMatrix();
    pebbleInst.setMatrixAt(i, coralDummy.matrix);
    coralTint.set(pebblePalette[i % pebblePalette.length]);
    pebbleInst.setColorAt(i, coralTint);
  }
  pebbleInst.instanceMatrix.needsUpdate = true;
  if (pebbleInst.instanceColor) pebbleInst.instanceColor.needsUpdate = true;
  env.add(pebbleInst);

  // Lush Seagrass Meadow on flatter sandy seabed patches (realistic knee-high 0.5-1.0m blades)
  const meadowCount = 560;
  const meadowGeo = new THREE.PlaneGeometry(0.95, 0.78);
  meadowGeo.translate(0, 0.32, 0);
  const meadowMat = new THREE.MeshStandardMaterial({
    map: seagrassTex,
    alphaTest: 0.35,
    transparent: false,
    side: THREE.DoubleSide,
    roughness: 0.84,
    metalness: 0.0,
  });
  if (uwUniforms) applyBeerLambertUnderwaterShader(meadowMat, uwUniforms, 0.2, 0.14, 0.16);
  const meadowInst = new THREE.InstancedMesh(meadowGeo, meadowMat, meadowCount);
  const meadowPalette = ['#23523a', '#2d6346', '#3a7250', '#4a6b3d', '#285e58'];
  let placedMeadow = 0;
  for (let i = 0; i < meadowCount * 2 && placedMeadow < meadowCount; i++) {
    const seed = 79000 + i;
    const ang = hash01(seed) * Math.PI * 2;
    const dist = 4.6 + Math.sqrt(hash01(seed + 1)) * 94;
    const mx = Math.cos(ang) * dist;
    const mz = Math.sin(ang) * dist;
    const hC = getSeabedHeight(mx, mz, site, entryMethod);
    const slope =
      Math.abs(getSeabedHeight(mx + 1.0, mz, site, entryMethod) - hC) +
      Math.abs(getSeabedHeight(mx, mz + 1.0, site, entryMethod) - hC);
    if (slope > 0.55) continue;
    const my = floorDepth + hC - 0.18;
    coralDummy.position.set(mx, my, mz);
    coralDummy.rotation.set((hash01(seed + 2) - 0.5) * 0.18, hash01(seed + 3) * Math.PI, (hash01(seed + 4) - 0.5) * 0.18);
    const s = 0.65 + hash01(seed + 5) * 0.58;
    coralDummy.scale.set(s, s * (0.78 + hash01(seed + 6) * 0.42), s);
    coralDummy.updateMatrix();
    meadowInst.setMatrixAt(placedMeadow, coralDummy.matrix);
    coralTint.set(meadowPalette[placedMeadow % meadowPalette.length]);
    meadowInst.setColorAt(placedMeadow, coralTint);
    placedMeadow++;
  }
  meadowInst.count = placedMeadow;
  meadowInst.instanceMatrix.needsUpdate = true;
  if (meadowInst.instanceColor) meadowInst.instanceColor.needsUpdate = true;
  env.add(meadowInst);

  // 2F. Massive Impassable Rock Monolith Plateau on EVERY dive site (-15, -18)
  tryInstantiateMarineGlb('seaRock2', 12.5, { groundAtZero: true }).then((loaded) => {
    if (!loaded) return;
    applyTerrainOptics(loaded.model, 0.24);
    const rx = -15;
    const rz = -18;
    const ry = floorDepth + getSeabedHeight(rx, rz, site, entryMethod) - 0.5;
    loaded.model.position.set(rx, ry, rz);
    loaded.model.rotation.y = 0.7;
    env.add(loaded.model);
  });

  // 2G. Easter Egg: Fluffy Furry Giant Teddy Bear (3.0m) on EVERY dive site seabed!
  tryInstantiateMarineGlb('teddyBear', 3.0, { groundAtZero: true }).then((loaded) => {
    if (!loaded) return;
    const furPbr = createPlushFurPbrSet(maxAniso);
    const tx = 6.5;
    const tz = -11.5;
    const ty = floorDepth + getSeabedHeight(tx, tz, site, entryMethod) - 0.1;

    // Collect target meshes first — NEVER call m.add() inside Object3D.traverse() (causes infinite recursion!)
    const furTargets: THREE.Mesh[] = [];
    loaded.model.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        const m = child as THREE.Mesh;
        const nameLower = (m.name || '').toLowerCase();
        const isDarkAccent = nameLower.includes('eye') || nameLower.includes('nose') || nameLower.includes('brow');
        if (!isDarkAccent) {
          furTargets.push(m);
        }
      }
    });

    const plushMat = new THREE.MeshStandardMaterial({
      map: furPbr.map,
      normalMap: furPbr.normalMap,
      normalScale: new THREE.Vector2(1.15, 1.15),
      roughnessMap: furPbr.roughnessMap,
      roughness: 0.94,
      metalness: 0.0,
    });
    if (uwUniforms) applyBeerLambertUnderwaterShader(plushMat, uwUniforms, 0.2, 0.0, 0.16);

    const haloMat = new THREE.MeshStandardMaterial({
      map: furPbr.map,
      color: '#b88656',
      roughness: 0.98,
      metalness: 0.0,
      transparent: true,
      opacity: 0.22,
      depthWrite: false,
      side: THREE.FrontSide,
    });

    for (const m of furTargets) {
      m.material = plushMat;
      const furHalo = new THREE.Mesh(m.geometry, haloMat);
      furHalo.scale.setScalar(1.045);
      furHalo.castShadow = false;
      m.add(furHalo);
    }

    loaded.model.position.set(tx, ty, tz);
    loaded.model.rotation.y = -0.45;
    env.add(loaded.model);
  });

  // Site-specific hero architectural formations (Swim-through Caves, Coral Arches, Sunken Wreck, or Kelp Forest)
  if (topoMode === 'coral-reef' || topoMode === 'steep-wall' || topoMode === 'cold-fjord') {
    const archPositions: [number, number, number, number][] =
      topoMode === 'steep-wall'
        ? [
            [-10, -14, 0.35, 5.2],
            [-14, 12, -0.45, 4.4],
          ]
        : topoMode === 'cold-fjord'
          ? [
              [0, -20, 0.12, 5.8],
              [6, 10, 0.8, 4.2],
            ]
          : [
              [-4, -15, 0.25, 4.8],
              [14, -24, -0.55, 4.0],
            ];
    archPositions.forEach(([ax, az, rotY, radius]) => {
      const archGeo = new THREE.TorusGeometry(radius, 1.35, 9, 18, Math.PI * 1.08);
      const aPos = archGeo.attributes.position as THREE.BufferAttribute;
      for (let v = 0; v < aPos.count; v++) {
        const vx = aPos.getX(v);
        const vy = aPos.getY(v);
        const vz = aPos.getZ(v);
        const n = Math.sin(vx * 1.4 + vy * 1.1) * 0.32 + Math.cos(vz * 1.8) * 0.22;
        aPos.setXYZ(v, vx + n, vy + n * 0.6, vz + n);
      }
      archGeo.computeVertexNormals();
      const archMesh = new THREE.Mesh(archGeo, rockBaseMat);
      const ay = floorDepth + getSeabedHeight(ax, az, site, entryMethod) - 0.5;
      archMesh.position.set(ax, ay, az);
      archMesh.rotation.y = rotY;
      env.add(archMesh);
    });
  }

  if (site.id === 'christ-of-the-abyss') {
    tryInstantiateMarineGlb('christAbyss', 8.8, { groundAtZero: true }).then((loaded) => {
      if (!loaded) return;
      applyTerrainOptics(loaded.model, 0.26);
      const cy = floorDepth + getSeabedHeight(0, -14, site, entryMethod) - 0.2;
      loaded.model.position.set(0, cy, -14);
      env.add(loaded.model);
    });
  }

  if (site.id === 'orchid-island-wreck') {
    // Faithful 1983 MV Korean Castle (堡壘號 / 昭博丸): split two-section vintage bulk cement carrier
    const rustHullMat = new THREE.MeshStandardMaterial({ color: '#5c3a28', roughness: 0.88, metalness: 0.32 });
    const darkOxideMat = new THREE.MeshStandardMaterial({ color: '#3b251c', roughness: 0.90, metalness: 0.25 });
    const algaeTrimMat = new THREE.MeshStandardMaterial({ color: '#3b5e4c', roughness: 0.92, metalness: 0.05 });
    const bronzePropMat = new THREE.MeshStandardMaterial({ color: '#92703a', roughness: 0.42, metalness: 0.72 });
    if (uwUniforms) {
      applyBeerLambertUnderwaterShader(rustHullMat, uwUniforms, 0.26);
      applyBeerLambertUnderwaterShader(darkOxideMat, uwUniforms, 0.26);
      applyBeerLambertUnderwaterShader(algaeTrimMat, uwUniforms, 0.22);
      applyBeerLambertUnderwaterShader(bronzePropMat, uwUniforms, 0.22);
    }

    // Section 1: Forward & Midships Bulk Carrier Hull (tilted 14° roll, open cargo holds & twin derrick masts)
    const fwdGrp = new THREE.Group();
    const fwdFloorY = floorDepth + getSeabedHeight(0, -25, site, entryMethod);
    const bowBottom = new THREE.Mesh(new THREE.BoxGeometry(9.2, 4.4, 21.0), rustHullMat);
    bowBottom.position.set(0, 2.2, 0);
    // Flared vintage bow stem + hawsepipes
    const bowStem = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 4.4, 7.2, 4), rustHullMat);
    bowStem.rotation.set(Math.PI / 2, Math.PI / 4, 0);
    bowStem.scale.set(1.05, 1.0, 0.62);
    bowStem.position.set(0, 2.6, 13.0);
    const bowBulwark = new THREE.Mesh(new THREE.BoxGeometry(9.5, 0.85, 4.2), darkOxideMat);
    bowBulwark.position.set(0, 4.8, 9.6);
    fwdGrp.add(bowBottom, bowStem, bowBulwark);

    // Two large open rectangular bulk-cement cargo holds with raised steel hatch coamings
    [-4.8, 3.2].forEach((hz) => {
      const holdVoid = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.6, 6.2), darkOxideMat);
      holdVoid.position.set(0, 4.22, hz);
      const coamFront = new THREE.Mesh(new THREE.BoxGeometry(6.8, 1.15, 0.42), rustHullMat);
      coamFront.position.set(0, 4.95, hz + 3.15);
      const coamBack = coamFront.clone();
      coamBack.position.z = hz - 3.15;
      const coamL = new THREE.Mesh(new THREE.BoxGeometry(0.42, 1.15, 6.7), algaeTrimMat);
      coamL.position.set(-3.2, 4.95, hz);
      const coamR = coamL.clone();
      coamR.position.x = 3.2;
      fwdGrp.add(holdVoid, coamFront, coamBack, coamL, coamR);
    });

    // Classic 1970s twin kingpost derrick masts & angled cargo booms
    [-2.4, 2.4].forEach((mx) => {
      const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.36, 9.2, 10), rustHullMat);
      mast.position.set(mx, 8.8, -0.8);
      const boom = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 8.4, 8), darkOxideMat);
      boom.rotation.set(0.68, mx < 0 ? 0.25 : -0.25, 0);
      boom.position.set(mx * 0.85, 8.4, 2.5);
      fwdGrp.add(mast, boom);
    });
    const crossBeam = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.36, 0.36), rustHullMat);
    crossBeam.position.set(0, 12.2, -0.8);
    // Deck bollards
    [-3.8, 3.8].forEach((bx) => {
      const bollard = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.24, 0.72, 8), darkOxideMat);
      bollard.position.set(bx, 4.76, 8.0);
      fwdGrp.add(bollard);
    });
    fwdGrp.add(crossBeam);
    fwdGrp.position.set(0, fwdFloorY - 0.35, -25);
    fwdGrp.rotation.set(0.04, 0.38, 0.24);
    env.add(fwdGrp);

    // Section 2: Fractured Aft Superstructure, 2-Tier Wheelhouse, Funnel & 4-Blade Bronze Propeller
    const aftGrp = new THREE.Group();
    const aftFloorY = floorDepth + getSeabedHeight(4, -45, site, entryMethod);
    const aftHull = new THREE.Mesh(new THREE.BoxGeometry(8.8, 4.2, 13.5), rustHullMat);
    aftHull.position.set(0, 2.1, 0);
    const bridgeL1 = new THREE.Mesh(new THREE.BoxGeometry(7.2, 2.8, 6.2), algaeTrimMat);
    bridgeL1.position.set(0, 5.5, 0.6);
    const bridgeL2 = new THREE.Mesh(new THREE.BoxGeometry(6.0, 2.2, 4.2), rustHullMat);
    bridgeL2.position.set(0, 7.9, 1.0);
    // Recessed dark wheelhouse bridge windows
    const winBand = new THREE.Mesh(new THREE.BoxGeometry(5.4, 0.78, 0.22), darkOxideMat);
    winBand.position.set(0, 8.15, 3.12);
    // Classic cylindrical weathered smokestack funnel
    const funnel = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.38, 4.2, 14), rustHullMat);
    funnel.rotation.x = -0.14;
    funnel.position.set(0, 9.2, -1.9);
    const funnelCap = new THREE.Mesh(new THREE.CylinderGeometry(1.02, 1.02, 0.45, 12), darkOxideMat);
    funnelCap.rotation.x = -0.14;
    funnelCap.position.set(0, 11.2, -2.18);
    // Stern rudder & 4-blade aged bronze propeller
    const rudder = new THREE.Mesh(new THREE.BoxGeometry(0.42, 3.4, 2.2), darkOxideMat);
    rudder.position.set(0, 1.9, -7.2);
    const propHub = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 1.0, 10), bronzePropMat);
    propHub.rotation.x = Math.PI / 2;
    propHub.position.set(0, 1.7, -5.8);
    for (let bi = 0; bi < 4; bi++) {
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.68, 1.9, 0.14), bronzePropMat);
      blade.position.set(0, 1.7, -5.8);
      blade.rotation.z = (bi * Math.PI) / 2;
      blade.translateY(1.1);
      aftGrp.add(blade);
    }
    aftGrp.add(aftHull, bridgeL1, bridgeL2, winBand, funnel, funnelCap, rudder, propHub);
    aftGrp.position.set(4.0, aftFloorY - 0.35, -45);
    aftGrp.rotation.set(-0.05, 0.18, -0.18);
    env.add(aftGrp);
  } else if (topoMode === 'shipwreck') {
    const isCargoWreck = site.id === 'suao-cargo-wreck' || site.id === 'truk-shipwreck';
    const wreckKey: MarineGlbKey = isCargoWreck ? 'cargoShipwreck' : 'shipwreck';
    const wreckScale = isCargoWreck ? 46.0 : 48.0;
    tryInstantiateMarineGlb(wreckKey, wreckScale, { groundAtZero: true }).then((loaded) => {
      if (!loaded) return;
      const wy = floorDepth + getSeabedHeight(0, -32, site, entryMethod) - 0.25;
      loaded.model.position.set(0, wy, -32);
      loaded.model.rotation.set(0.06, 0.52, -0.1);
      if (uwUniforms) {
        loaded.model.traverse((child) => {
          if ((child as THREE.Mesh).isMesh) {
            const m = (child as THREE.Mesh).material;
            if (m instanceof THREE.MeshStandardMaterial) {
              applyBeerLambertUnderwaterShader(m, uwUniforms, 0.25);
            }
          }
        });
      }
      env.add(loaded.model);
    });
  }

  // Signature Site Landmarks (Item 8): Green Island, Yonaguni, Tateyama, Silfra & Lake Motosu
  if (site.id === 'green-island-shihlang') {
    // 1. Giant 12m Mushroom Coral (大香菇微孔珊瑚)
    const mushGrp = new THREE.Group();
    const mushMat = new THREE.MeshStandardMaterial({
      map: coralPbrs[2].map,
      normalMap: coralPbrs[2].normalMap,
      roughness: 0.86,
      metalness: 0.0,
      color: '#b89f6d',
    });
    if (uwUniforms) applyBeerLambertUnderwaterShader(mushMat, uwUniforms, 0.22);
    const stalk = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 2.3, 4.2, 12), mushMat);
    stalk.position.y = 2.1;
    const cap = new THREE.Mesh(new THREE.SphereGeometry(3.8, 18, 12), mushMat);
    cap.scale.set(1.0, 0.58, 1.0);
    cap.position.y = 4.6;
    mushGrp.add(stalk, cap);
    mushGrp.position.set(-6, floorDepth + getSeabedHeight(-6, -14, site, entryMethod) - 0.3, -14);
    env.add(mushGrp);

    // 2. Green Island 3-Tier Open-Frame Steel Reef (鋼鐵礁)
    const steelMat = new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.82, metalness: 0.55 });
    if (uwUniforms) applyBeerLambertUnderwaterShader(steelMat, uwUniforms, 0.24);
    const steelGrp = new THREE.Group();
    [0, 2.4, 4.8].forEach((tierY, idx) => {
      const span = 5.6 - idx * 1.1;
      const half = span * 0.5;
      const postGeo = new THREE.BoxGeometry(0.28, 2.5, 0.28);
      [[-half, -half], [half, -half], [-half, half], [half, half]].forEach(([px, pz]) => {
        const post = new THREE.Mesh(postGeo, steelMat);
        post.position.set(px, tierY + 1.25, pz);
        steelGrp.add(post);
      });
      const beamX = new THREE.BoxGeometry(span + 0.28, 0.26, 0.26);
      const beamZ = new THREE.BoxGeometry(0.26, 0.26, span + 0.28);
      [-half, half].forEach((zOff) => {
        const bx = new THREE.Mesh(beamX, steelMat);
        bx.position.set(0, tierY + 2.45, zOff);
        steelGrp.add(bx);
      });
      [-half, half].forEach((xOff) => {
        const bz = new THREE.Mesh(beamZ, steelMat);
        bz.position.set(xOff, tierY + 2.45, 0);
        steelGrp.add(bz);
      });
    });
    steelGrp.position.set(12, floorDepth + getSeabedHeight(12, -16, site, entryMethod) - 0.2, -16);
    steelGrp.rotation.y = 0.28;
    env.add(steelGrp);

    // 3. Underwater Seahorse Mailbox (豆丁海馬郵筒)
    const mbGrp = new THREE.Group();
    const mbPlinth = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.65, 0.45, 10), rockBaseMat);
    mbPlinth.position.y = 0.22;
    const mbBody = new THREE.Mesh(
      new THREE.BoxGeometry(0.46, 0.92, 0.36),
      new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.42 })
    );
    mbBody.position.y = 0.92;
    const mbCap = new THREE.Mesh(
      new THREE.BoxGeometry(0.52, 0.22, 0.42),
      new THREE.MeshStandardMaterial({ color: '#0284c7', roughness: 0.35 })
    );
    mbCap.position.y = 1.46;
    mbGrp.add(mbPlinth, mbBody, mbCap);
    mbGrp.position.set(2.5, floorDepth + getSeabedHeight(2.5, -10.5, site, entryMethod) - 0.1, -10.5);
    env.add(mbGrp);
  }

  if (site.id === 'yonaguni-monument') {
    const yonGrp = new THREE.Group();
    const stoneMat = new THREE.MeshStandardMaterial({
      map: rockPbr.map,
      normalMap: rockPbr.normalMap,
      roughness: 0.88,
      metalness: 0.0,
      color: '#6b7280',
    });
    if (uwUniforms) applyBeerLambertUnderwaterShader(stoneMat, uwUniforms, 0.24);
    [
      { w: 18, d: 14, h: 1.8, y: 0.9 },
      { w: 14, d: 10.5, h: 1.7, y: 2.65 },
      { w: 10, d: 7.5, h: 1.6, y: 4.3 },
      { w: 6, d: 4.8, h: 1.5, y: 5.85 },
    ].forEach((tier) => {
      const slab = new THREE.Mesh(new THREE.BoxGeometry(tier.w, tier.h, tier.d), stoneMat);
      slab.position.set(0, tier.y, 0);
      yonGrp.add(slab);
    });
    [-7.5, 7.5].forEach((px) => {
      const pillar = new THREE.Mesh(new THREE.BoxGeometry(2.1, 6.2, 2.1), stoneMat);
      pillar.position.set(px, 3.1, 6.2);
      yonGrp.add(pillar);
    });
    yonGrp.position.set(0, floorDepth + getSeabedHeight(0, -18, site, entryMethod) - 0.4, -18);
    yonGrp.rotation.y = 0.22;
    env.add(yonGrp);
  }

  if (site.id === 'tateyama-shark-scramble') {
    // Iconic vermilion Underwater Shrine Torii Gate (海底鳥居)
    const toriiMat = new THREE.MeshStandardMaterial({ color: '#b91c1c', roughness: 0.62, metalness: 0.08 });
    if (uwUniforms) applyBeerLambertUnderwaterShader(toriiMat, uwUniforms, 0.22);
    const toriiGrp = new THREE.Group();
    [-1.8, 1.8].forEach((tx) => {
      const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, 0.65, 10), rockBaseMat);
      plinth.position.set(tx, 0.32, 0);
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.24, 4.8, 12), toriiMat);
      col.position.set(tx, 2.8, 0);
      toriiGrp.add(plinth, col);
    });
    const kasagi = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.34, 0.48), toriiMat);
    kasagi.position.set(0, 5.15, 0);
    const nuki = new THREE.Mesh(new THREE.BoxGeometry(4.5, 0.24, 0.22), toriiMat);
    nuki.position.set(0, 4.35, 0);
    const gakuzuka = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.72, 0.26), rockBaseMat);
    gakuzuka.position.set(0, 4.75, 0);
    toriiGrp.add(kasagi, nuki, gakuzuka);
    toriiGrp.position.set(0, floorDepth + getSeabedHeight(0, -14, site, entryMethod) - 0.15, -14);
    env.add(toriiGrp);
  }

  if (site.id === 'silfra-fissure') {
    // Twin towering columnar basalt volcanic rift canyon walls
    const basaltMat = new THREE.MeshStandardMaterial({
      color: '#1e293b',
      normalMap: rockPbr.normalMap,
      roughness: 0.90,
      metalness: 0.05,
    });
    if (uwUniforms) applyBeerLambertUnderwaterShader(basaltMat, uwUniforms, 0.20);
    for (let z = -4; z >= -46; z -= 4.2) {
      [-7.5, 7.5].forEach((sideX, sIdx) => {
        const hWall = 10.5 + ((Math.abs(z * 7 + sIdx * 13) % 5) * 1.1);
        const col = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.4, hWall, 6), basaltMat);
        col.position.set(
          sideX + (sIdx === 0 ? -0.4 : 0.4) * Math.sin(z * 0.3),
          floorDepth + getSeabedHeight(sideX, z, site, entryMethod) + hWall * 0.32 - 3.5,
          z
        );
        col.rotation.y = z * 0.17 + sIdx;
        env.add(col);
      });
    }
  }

  if (site.id === 'lake-motosu-altitude') {
    // Submerged Ancient Deadwood Forest along the Fuji volcanic lava slope
    const woodMat = new THREE.MeshStandardMaterial({ color: '#4b3d30', roughness: 0.92, metalness: 0.0 });
    if (uwUniforms) applyBeerLambertUnderwaterShader(woodMat, uwUniforms, 0.20);
    for (let ti = 0; ti < 10; ti++) {
      const tx = -14 + (ti % 5) * 7 + Math.sin(ti * 2.1) * 1.8;
      const tz = -8 - Math.floor(ti / 5) * 14 + Math.cos(ti * 1.7) * 2.2;
      const hLog = 4.2 + (ti % 4) * 1.4;
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.26, hLog, 7), woodMat);
      trunk.position.set(tx, floorDepth + getSeabedHeight(tx, tz, site, entryMethod) + hLog * 0.38, tz);
      trunk.rotation.set(0.18 + (ti % 3) * 0.12, ti * 0.9, -0.14 + (ti % 2) * 0.28);
      env.add(trunk);
    }
  }

  if (site.id === 'penghu-artificial-reef') {
    for (let rIdx = 0; rIdx < 10; rIdx++) {
      const ang = (rIdx / 10) * Math.PI * 2;
      const dist = 8 + (rIdx % 3) * 6;
      const ax = Math.cos(ang) * dist;
      const az = Math.sin(ang) * dist - 10;
      tryInstantiateMarineGlb('artificialReef', 3.8, { groundAtZero: true }).then((loaded) => {
        if (!loaded) return;
        const ay = floorDepth + getSeabedHeight(ax, az, site, entryMethod) - 0.15;
        loaded.model.position.set(ax, ay, az);
        loaded.model.rotation.y = ang;
        env.add(loaded.model);
      });
    }
  }

  if (topoMode === 'kelp-forest' || isTemperateOrCold) {
    // Towering 72 giant kelp spires filling temperate & cold-water terrain
    const kelpGeo = new THREE.CylinderGeometry(0.08, 0.26, 11.5, 6, 6);
    kelpGeo.translate(0, 5.2, 0);
    const kPos = kelpGeo.attributes.position as THREE.BufferAttribute;
    for (let v = 0; v < kPos.count; v++) {
      const vy = kPos.getY(v);
      kPos.setX(v, kPos.getX(v) + Math.sin(vy * 0.75) * 0.55);
      kPos.setZ(v, kPos.getZ(v) + Math.cos(vy * 0.6) * 0.45);
    }
    kelpGeo.computeVertexNormals();
    const kelpMat = new THREE.MeshStandardMaterial({
      color: '#4d7c0f',
      roughness: 0.65,
      emissive: '#1a2e05',
      emissiveIntensity: 0.25,
    });
    const kelpCount = isColdWaterSite ? 72 : 44;
    const kelpInst = new THREE.InstancedMesh(kelpGeo, kelpMat, kelpCount);
    for (let i = 0; i < kelpCount; i++) {
      const seed = 41000 + i;
      const ang = hash01(seed) * Math.PI * 2;
      const dist = 5 + hash01(seed + 1) * 62;
      const kx = Math.cos(ang) * dist;
      const kz = Math.sin(ang) * dist;
      const ky = floorDepth + getSeabedHeight(kx, kz, site, entryMethod) - 0.25;
      coralDummy.position.set(kx, ky, kz);
      coralDummy.rotation.set(0, hash01(seed + 2) * Math.PI * 2, 0);
      coralDummy.scale.setScalar(0.85 + hash01(seed + 3) * 0.65);
      coralDummy.updateMatrix();
      kelpInst.setMatrixAt(i, coralDummy.matrix);
    }
    kelpInst.instanceMatrix.needsUpdate = true;
    env.add(kelpInst);
  }

  // 3. Entry-method specific 3D GLB Props: Boat Cabin/Hull vs Shore Coastline + Animated Surface Ocean Waves
  if (entryMethod === 'boat') {
    const boatShadow = new THREE.Mesh(
      new THREE.CircleGeometry(3.2, 24),
      new THREE.MeshBasicMaterial({
        color: '#041c2c',
        transparent: true,
        opacity: 0.38,
        side: THREE.DoubleSide,
      })
    );
    boatShadow.rotation.x = -Math.PI / 2;
    boatShadow.scale.set(0.65, 1.85, 1);
    boatShadow.position.set(0, -0.12, -3.0);
    env.add(boatShadow);

    tryInstantiateMarineGlb('diveBoat', 12.0, { groundAtZero: false }).then((loaded) => {
      if (!loaded) return;
      loaded.model.position.set(0, 0.25, -3.5);
      env.add(loaded.model);
    });
  } else {
    tryInstantiateMarineGlb('shoreCoast', 24.0, { groundAtZero: true }).then((loaded) => {
      if (!loaded) return;
      loaded.model.position.set(0, floorDepth - 0.2, 22.0);
      env.add(loaded.model);
    });
  }

  return env;
}

/**
 * Builds an articulated 3D creature mesh (Sea Turtle, Manta Ray, or Reef Fish)
 */
function buildSpecies3DMesh(
  inst: SpawnedSpeciesInstance,
  site: DiveSite,
  uwUniforms?: UnderwaterOpticsUniforms,
  maxAniso = 8
): {
  group: THREE.Group;
  bodyMat: THREE.MeshStandardMaterial;
  animParts: THREE.Object3D[];
  mixerHolder: { mixer: THREE.AnimationMixer | null };
} {
  const spGroup = new THREE.Group();
  const animParts: THREE.Object3D[] = [];
  const mixerHolder: { mixer: THREE.AnimationMixer | null } = { mixer: null };
  const attachGlbWithAnim = (model: THREE.Object3D, animations: THREE.AnimationClip[]) => {
    if (uwUniforms) {
      model.traverse((child) => {
        if ((child as THREE.Mesh).isMesh) {
          const m = (child as THREE.Mesh).material;
          if (m instanceof THREE.MeshStandardMaterial) {
            m.roughness = Math.max(0.38, Math.min(m.roughness, 0.72));
            applyBeerLambertUnderwaterShader(m, uwUniforms, 0.26, 0.0, 0.34);
          }
        }
      });
    }
    spGroup.clear();
    animParts.length = 0;
    spGroup.add(model);
    if (animations.length > 0) {
      const mx = new THREE.AnimationMixer(model);
      const action = mx.clipAction(animations[0]);
      action.time = Math.random() * 1.5;
      action.play();
      mixerHolder.mixer = mx;
    }
  };
  const s = inst.species.sizeM;

  const bodyMat = new THREE.MeshStandardMaterial({
    color: inst.species.colorHex,
    roughness: 0.45,
    metalness: 0.1,
    emissive: inst.species.accentHex,
    emissiveIntensity: inst.species.requiresFlashlight ? 0.02 : 0.15,
    transparent: true,
    opacity: inst.species.requiresFlashlight ? 0.28 : 0.96,
  });

  const accentMat = new THREE.MeshStandardMaterial({
    color: inst.species.accentHex,
    roughness: 0.5,
  });

  if (inst.species.id === 'green-sea-turtle') {
    // Realistic Sea Turtle: teardrop scute carapace, tapered neck, elongated head, contoured paddle flippers
    const shellPbr = createProceduralPbrSet('organic-shell', '#3f6212', '#b47428', maxAniso);
    const shellMat = new THREE.MeshPhysicalMaterial({
      map: shellPbr.map,
      bumpMap: shellPbr.bumpMap,
      bumpScale: 0.16,
      roughnessMap: shellPbr.roughnessMap,
      roughness: 0.52,
      clearcoat: 0.35,
    });
    const skinMat = new THREE.MeshStandardMaterial({
      color: '#4d7c0f',
      roughness: 0.6,
    });

    // Teardrop carapace (narrower toward tail)
    const shellGeo = new THREE.SphereGeometry(s * 0.58, 22, 16);
    const sPos = shellGeo.attributes.position as THREE.BufferAttribute;
    for (let v = 0; v < sPos.count; v++) {
      const vx = sPos.getX(v);
      const vy = sPos.getY(v);
      const vz = sPos.getZ(v);
      const taper = vx < 0 ? 1 + vx * 0.38 : 1.0;
      sPos.setXYZ(v, vx * 1.28, vy * 0.34, vz * 0.92 * Math.max(0.45, taper));
    }
    shellGeo.computeVertexNormals();
    const shell = new THREE.Mesh(shellGeo, shellMat);
    spGroup.add(shell);

    // Tapered neck + elongated streamlined head (no ball head)
    const neck = new THREE.Mesh(new THREE.CapsuleGeometry(s * 0.1, s * 0.22, 6, 10), skinMat);
    neck.rotation.z = Math.PI / 2.2;
    neck.position.set(s * 0.66, 0.01, 0);
    spGroup.add(neck);

    const head = new THREE.Mesh(new THREE.SphereGeometry(s * 0.14, 14, 10), skinMat);
    head.scale.set(1.45, 0.85, 0.88);
    head.position.set(s * 0.86, 0.03, 0);
    spGroup.add(head);

    // Contoured Wing-like Front Paddle Flippers (animated up-and-down stroke)
    const frontGeo = new THREE.ConeGeometry(s * 0.16, s * 0.82, 8);
    frontGeo.rotateX(Math.PI / 2);
    frontGeo.scale(1.0, 0.16, 1.0);
    const fl = new THREE.Mesh(frontGeo, skinMat);
    fl.position.set(s * 0.28, -0.03, s * 0.58);
    fl.rotation.y = -0.32;
    const fr = fl.clone();
    fr.position.z = -s * 0.58;
    fr.rotation.y = Math.PI + 0.32;
    spGroup.add(fl, fr);
    animParts.push(fl, fr);

    // Compact Rear Flippers
    const rearGeo = new THREE.ConeGeometry(s * 0.1, s * 0.42, 6);
    rearGeo.rotateX(Math.PI / 2);
    rearGeo.scale(1.0, 0.16, 1.0);
    const rl = new THREE.Mesh(rearGeo, skinMat);
    rl.position.set(-s * 0.58, -0.04, s * 0.26);
    rl.rotation.y = -0.75;
    const rr = rl.clone();
    rr.position.z = -s * 0.26;
    rr.rotation.y = Math.PI + 0.75;
    spGroup.add(rl, rr);

    // Override with real turtle.glb (calibrated ~1.15m relative to 1.75m diver) & built-in Swim Cycle
    tryInstantiateMarineGlb('turtle', s * 1.05, { yawOffsetRad: -Math.PI / 2 }).then((loaded) => {
      if (!loaded) return;
      attachGlbWithAnim(loaded.model, loaded.animations);
      if (loaded.animations.length === 0) {
        const fl = loaded.model.getObjectByName('Flipper_FL');
        const fr = loaded.model.getObjectByName('Flipper_FR');
        if (fl) animParts.push(fl);
        if (fr) animParts.push(fr);
      }
    });
  } else if (inst.species.id === 'reef-manta') {
    // Sculpted 3D Spotted Eagle Ray / Reef Manta with curved pectoral wings, pale belly, cephalic lobes & whip tail
    const mantaTex = createMantaSpottedTexture(maxAniso);
    const mantaMat = new THREE.MeshPhysicalMaterial({
      map: mantaTex,
      roughness: 0.34,
      clearcoat: 0.48,
      side: THREE.DoubleSide,
    });
    const bellyMat = new THREE.MeshStandardMaterial({
      color: '#e2e8f0',
      roughness: 0.55,
    });

    // Streamlined diamond-arched central disc
    const body = new THREE.Mesh(new THREE.SphereGeometry(s * 0.44, 18, 14), mantaMat);
    body.scale.set(1.42, 0.24, 0.82);
    spGroup.add(body);

    const belly = new THREE.Mesh(new THREE.SphereGeometry(s * 0.38, 14, 10), bellyMat);
    belly.scale.set(1.32, 0.14, 0.75);
    belly.position.y = -s * 0.04;
    spGroup.add(belly);

    // Cephalic lobes (front manta horns)
    const lobeGeo = new THREE.ConeGeometry(s * 0.08, s * 0.34, 8);
    lobeGeo.rotateZ(-Math.PI / 2);
    const lobeL = new THREE.Mesh(lobeGeo, mantaMat);
    lobeL.position.set(s * 0.58, -s * 0.02, s * 0.14);
    lobeL.rotation.y = 0.18;
    const lobeR = lobeL.clone();
    lobeR.position.z = -s * 0.14;
    lobeR.rotation.y = -0.18;
    spGroup.add(lobeL, lobeR);

    // Custom swept, cambered pectoral wing geometry (built along +Z, mirrored for -Z)
    const buildRayWingGeo = (sideSign: 1 | -1) => {
      const spanSegs = 8;
      const chordSegs = 6;
      const positions: number[] = [];
      const uvs: number[] = [];
      const indices: number[] = [];
      for (let i = 0; i <= spanSegs; i++) {
        const u = i / spanSegs;
        const z = sideSign * (s * 0.22 + u * s * 1.28);
        const sweepBack = -Math.pow(u, 1.35) * s * 0.48;
        const chord = s * (0.72 * (1 - u * 0.78));
        const archY = Math.sin(u * Math.PI * 0.85) * s * 0.09;
        for (let j = 0; j <= chordSegs; j++) {
          const v = j / chordSegs;
          const x = sweepBack + (0.45 - v) * chord;
          const camber = Math.sin(v * Math.PI) * s * 0.06 * (1 - u * 0.6);
          positions.push(x, archY + camber, z);
          uvs.push(u, v);
        }
      }
      for (let i = 0; i < spanSegs; i++) {
        for (let j = 0; j < chordSegs; j++) {
          const a = i * (chordSegs + 1) + j;
          const b = a + chordSegs + 1;
          const c = a + 1;
          const d = b + 1;
          if (sideSign === 1) {
            indices.push(a, b, c, c, b, d);
          } else {
            indices.push(a, c, b, c, d, b);
          }
        }
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
      geo.setIndex(indices);
      geo.computeVertexNormals();
      return geo;
    };

    const wingL = new THREE.Mesh(buildRayWingGeo(1), mantaMat);
    const wingR = new THREE.Mesh(buildRayWingGeo(-1), mantaMat);
    spGroup.add(wingL, wingR);
    animParts.push(wingL, wingR);

    // Long slender whip tail
    const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.042, s * 1.65, 8), mantaMat);
    tail.rotation.z = Math.PI / 2;
    tail.position.set(-s * 1.12, -s * 0.02, 0);
    spGroup.add(tail);

    // Optional external manta_ray.glb override via MarineAssetRegistry (calibrated ~3.33m wingspan)
    tryInstantiateMarineGlb('mantaRay', s * 1.28).then((loaded) => {
      if (!loaded) return;
      attachGlbWithAnim(loaded.model, loaded.animations);
      const wL = loaded.model.getObjectByName('Wing_L');
      const wR = loaded.model.getObjectByName('Wing_R');
      if (wL) animParts.push(wL);
      if (wR) animParts.push(wR);
    });
  } else if (
    inst.species.id === 'emperor-angelfish' ||
    inst.species.id === 'threadfin-butterflyfish' ||
    inst.species.id === 'french-angelfish'
  ) {
    // Tall laterally compressed reef disc fish with dorsal/anal fins & forked tail
    const disc = new THREE.Mesh(new THREE.SphereGeometry(s * 0.52, 14, 12), bodyMat);
    disc.scale.set(1.25, 1.15, 0.28);
    spGroup.add(disc);

    const dorsal = new THREE.Mesh(new THREE.ConeGeometry(s * 0.32, s * 0.55, 4), accentMat);
    dorsal.position.set(-s * 0.12, s * 0.48, 0);
    dorsal.rotation.z = 0.4;
    spGroup.add(dorsal);

    const tail = new THREE.Mesh(new THREE.ConeGeometry(s * 0.36, s * 0.48, 3), accentMat);
    tail.rotation.z = Math.PI / 2;
    tail.position.x = -s * 0.72;
    spGroup.add(tail);
    animParts.push(tail);

    const fishSlot: MarineGlbKey =
      inst.species.id === 'threadfin-butterflyfish' ? 'fishButterfly' : 'fishAngelfish';
    tryInstantiateMarineGlb(fishSlot, s * 1.05).then((loaded) => {
      if (!loaded) return;
      attachGlbWithAnim(loaded.model, loaded.animations);
    });
  } else if (inst.species.id === 'giant-moray') {
    // Sinuous elongated moray eel emerging from reef crevices
    for (let seg = 0; seg < 6; seg++) {
      const r = s * (0.14 - seg * 0.015);
      const segMesh = new THREE.Mesh(new THREE.SphereGeometry(Math.max(0.05, r), 10, 8), bodyMat);
      segMesh.scale.set(1.7, 0.9, 0.8);
      segMesh.position.set(-seg * s * 0.24, Math.sin(seg * 0.8) * 0.08, 0);
      spGroup.add(segMesh);
      if (seg > 1) animParts.push(segMesh);
    }
    tryInstantiateMarineGlb('morayEel', s * 1.35).then((loaded) => {
      if (!loaded) return;
      attachGlbWithAnim(loaded.model, loaded.animations);
    });
  } else if (inst.species.id === 'lionfish') {
    // Ornate lionfish with fanned venomous dorsal/pectoral spines
    const body = new THREE.Mesh(new THREE.SphereGeometry(s * 0.42, 12, 10), bodyMat);
    body.scale.set(1.35, 0.85, 0.5);
    spGroup.add(body);
    for (let sp = 0; sp < 7; sp++) {
      const spine = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.025, s * 0.9, 5), accentMat);
      spine.position.set(-s * 0.05, s * 0.2, 0);
      spine.rotation.z = -0.6 + sp * 0.22;
      spine.rotation.x = (sp % 2 === 0 ? 1 : -1) * 0.35;
      spGroup.add(spine);
    }
    tryInstantiateMarineGlb('fishLionfish', s * 1.08).then((loaded) => {
      if (!loaded) return;
      attachGlbWithAnim(loaded.model, loaded.animations);
    });
  } else if (inst.species.id === 'annas-nudibranch' || inst.species.id === 'bullocks-nudibranch') {
    // Nudibranch (Sea Slug): elongated mantle + twin rhinophores + rear feathery gill plume
    const mantle = new THREE.Mesh(new THREE.CapsuleGeometry(s * 0.24, s * 0.85, 6, 12), bodyMat);
    mantle.rotation.z = Math.PI / 2;
    mantle.scale.set(1, 1.15, 0.72);
    spGroup.add(mantle);

    const rhinoL = new THREE.Mesh(new THREE.ConeGeometry(s * 0.06, s * 0.3, 6), accentMat);
    rhinoL.position.set(s * 0.45, s * 0.24, s * 0.1);
    const rhinoR = rhinoL.clone();
    rhinoR.position.z = -s * 0.1;
    const gillCrown = new THREE.Mesh(new THREE.TorusKnotGeometry(s * 0.16, s * 0.04, 16, 4), accentMat);
    gillCrown.position.set(-s * 0.38, s * 0.22, 0);
    spGroup.add(rhinoL, rhinoR, gillCrown);

    tryInstantiateMarineGlb('nudibranch', s * 1.15).then((loaded) => {
      if (!loaded || !loaded.isCustom) return;
      spGroup.clear();
      animParts.length = 0;
      spGroup.add(loaded.model);
    });
  } else if (inst.species.id === 'pygmy-seahorse') {
    // Pygmy Seahorse: upright curved body + snout + curled tail
    const torso = new THREE.Mesh(new THREE.SphereGeometry(s * 0.35, 10, 10), bodyMat);
    torso.scale.set(0.75, 1.35, 0.65);
    spGroup.add(torso);
    const head = new THREE.Mesh(new THREE.SphereGeometry(s * 0.22, 8, 8), accentMat);
    head.position.set(s * 0.14, s * 0.42, 0);
    const snout = new THREE.Mesh(new THREE.CylinderGeometry(s * 0.04, s * 0.06, s * 0.28, 6), accentMat);
    snout.rotation.z = -Math.PI / 2.2;
    snout.position.set(s * 0.35, s * 0.42, 0);
    const tail = new THREE.Mesh(new THREE.TorusGeometry(s * 0.2, s * 0.05, 6, 12, Math.PI * 1.4), bodyMat);
    tail.position.set(-s * 0.05, -s * 0.45, 0);
    spGroup.add(head, snout, tail);
  } else {
    // Standard Reef Fish / Shark / Chromis
    const body = new THREE.Mesh(new THREE.SphereGeometry(s * 0.45, 14, 12), bodyMat);
    body.scale.set(1.6, 0.72, 0.55);
    spGroup.add(body);

    const tail = new THREE.Mesh(new THREE.ConeGeometry(s * 0.38, s * 0.62, 4), accentMat);
    tail.rotation.z = Math.PI / 2;
    tail.position.x = -s * 0.78;
    spGroup.add(tail);
    animParts.push(tail);

    if (inst.species.id === 'scalloped-hammerhead') {
      tryInstantiateMarineGlb('hammerheadShark', s * 1.14).then((loaded) => {
        if (!loaded) return;
        attachGlbWithAnim(loaded.model, loaded.animations);
        const tailNode = loaded.model.getObjectByName('Tail');
        if (tailNode) animParts.push(tailNode);
      });
    } else if (inst.species.id === 'banded-houndshark') {
      tryInstantiateMarineGlb('reefShark', s * 1.05).then((loaded) => {
        if (!loaded) return;
        attachGlbWithAnim(loaded.model, loaded.animations);
        const tailNode = loaded.model.getObjectByName('Tail');
        if (tailNode) animParts.push(tailNode);
      });
    } else if (inst.species.id === 'gray-reef-shark') {
      const useHammerhead =
        site.id === 'mikomoto-hammerheads' ||
        site.id === 'palau-blue-corner' ||
        site.id === 'yonaguni-monument' ||
        site.id === 'guadalupe-wreck' ||
        site.id === 'orchid-island-wreck' ||
        Math.random() < 0.45;
      tryInstantiateMarineGlb(useHammerhead ? 'hammerheadShark' : 'reefShark', s * 1.08).then((loaded) => {
        if (!loaded) return;
        attachGlbWithAnim(loaded.model, loaded.animations);
        const tailNode = loaded.model.getObjectByName('Tail');
        if (tailNode) animParts.push(tailNode);
      });
    } else if (inst.species.id === 'sand-crab' || inst.species.id === 'freshwater-crayfish') {
      tryInstantiateMarineGlb('sandCrab', s * 1.1).then((loaded) => {
        if (!loaded) return;
        attachGlbWithAnim(loaded.model, loaded.animations);
      });
    } else {
      tryInstantiateMarineGlb('fishChromis', s * 1.05).then((loaded) => {
        if (!loaded) return;
        attachGlbWithAnim(loaded.model, loaded.animations);
      });
    }
  }

  return { group: spGroup, bodyMat, animParts, mixerHolder };
}

export const DiveSceneCanvas: React.FC<DiveSceneCanvasProps> = ({
  site,
  entryMethod,
  buddyCount,
  diverRole,
  qualityMode,
  physicsRef,
  controlsRef,
  headingRef,
  pitchRef,
  gpsTurnDeltaRef,
  gpsChunkCount,
  capturePhotoRequestRef,
  sandKickActiveRef,
  dsmbColor = 'none',
  photoFilter = 'natural',
  rescueVictimPos = null,
  remotePeersRef,
  speciesList,
  weather = 'sunny',
  gyroEnabled,
  batterySaver = false,
  thirdPerson = false,
  diverGender = 'male',
  wetsuitColorHex = '#0f172a',
  wetsuitPattern = 'pro-panel',
  finColorHex = '#facc15',
  equippedGear = [],
  trimTiltRatio = 0,
  onBuddyDistanceUpdate,
  onTurtleTouch,
  onTrashCollected,
  onRelicCollected,
  onSpeciesDiscovered,
  onSelectSpecies,
  onAutoHighlightCapture,
  activeSignalRef,
  suitId = 'wetsuit-3mm',
  lastEqualizeAtMsRef,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const onAutoHighlightCaptureRef = useRef(onAutoHighlightCapture);
  onAutoHighlightCaptureRef.current = onAutoHighlightCapture;
  const discoveredIdsRef = useRef<Set<string>>(new Set());
  const speciesListRef = useRef(speciesList);
  speciesListRef.current = speciesList;
  const gpsChunkCountRef = useRef(gpsChunkCount);
  gpsChunkCountRef.current = gpsChunkCount;
  const photoFilterRef = useRef<PhotoFilterMode>(photoFilter);
  photoFilterRef.current = photoFilter;
  const rescueBeaconRef = useRef<[number, number, number] | null>(rescueVictimPos);
  rescueBeaconRef.current = rescueVictimPos;
  const thirdPersonRef = useRef<boolean>(thirdPerson);
  thirdPersonRef.current = thirdPerson;
  const trimTiltRef = useRef<number>(trimTiltRatio);
  trimTiltRef.current = trimTiltRatio;
  const equippedGearSetRef = useRef<Set<string>>(new Set(equippedGear));
  equippedGearSetRef.current = new Set(equippedGear);
  const equippedGearBonusesRef = useRef(computeGearBonuses({ diveCoins: 0, unlockedLenses: ['standard'], equippedLens: 'standard', unlockedGear: equippedGear, equippedGear, wetsuitColorHex, finColorHex, bestDepthM: 0, bestScore: 0, bestSacLMin: null, examsPassed: [], trashCollectedTotal: 0 }));
  equippedGearBonusesRef.current = computeGearBonuses({ diveCoins: 0, unlockedLenses: ['standard'], equippedLens: 'standard', unlockedGear: equippedGear, equippedGear, wetsuitColorHex, finColorHex, bestDepthM: 0, bestScore: 0, bestSacLMin: null, examsPassed: [], trashCollectedTotal: 0 });
  const remotePeersInternalRef = useRef<RemoteDiverState[]>([]);
  const activePeersRef = remotePeersRef || remotePeersInternalRef;
  const gyroEnabledRef = useRef<boolean>(gyroEnabled);
  gyroEnabledRef.current = gyroEnabled;
  const weatherRef = useRef<WeatherType>(weather);
  weatherRef.current = weather;

  const [maskColdFog, setMaskColdFog] = useState(false);
  const [dropletWaveKey, setDropletWaveKey] = useState(0);
  const wasDeepForMaskRef = useRef(false);
  const maskColdFogRef = useRef(false);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(site.panorama.palette.deep, 0.02);

    const camera = new THREE.PerspectiveCamera(
      72,
      container.clientWidth / Math.max(1, container.clientHeight),
      0.2,
      260
    );
    camera.rotation.order = 'YXZ';

    const qCfg = QUALITY_PRESETS[qualityMode];

    const renderer = new THREE.WebGLRenderer({
      antialias: qCfg.antialias,
      alpha: false,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, Math.min(2.0, qCfg.maxPixelRatio)));
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.14;
    renderer.shadowMap.enabled = batterySaver ? false : qCfg.enableShadows;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    // P5: Throttle shadow map updates to every 2nd frame to cut mobile GPU load
    renderer.shadowMap.autoUpdate = false;
    renderer.shadowMap.needsUpdate = true;
    container.appendChild(renderer.domElement);

    const maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    setGlobalMaxAnisotropy(maxAniso);

    let composer: EffectComposer | null = null;
    let fxaaPass: ShaderPass | null = null;
    let lutPass: ShaderPass | null = null;
    if (qualityMode === 'high' && !batterySaver) {
      const initW = Math.max(1, container.clientWidth);
      const initH = Math.max(1, container.clientHeight);
      const initPr = renderer.getPixelRatio();
      const rt = new THREE.WebGLRenderTarget(
        Math.max(1, Math.round(initW * initPr)),
        Math.max(1, Math.round(initH * initPr)),
        {
          type: THREE.HalfFloatType,
          samples: qCfg.antialias ? 4 : 0,
        }
      );
      composer = new EffectComposer(renderer, rt);
      composer.setPixelRatio(initPr);
      composer.setSize(initW, initH);
      composer.addPass(new RenderPass(scene, camera));
      // Proposal 7: Depth-adaptive Underwater Color Grading LUT Pass
      lutPass = new ShaderPass(UnderwaterColorGradingShader);
      composer.addPass(lutPass);
      composer.addPass(new OutputPass());
      fxaaPass = new ShaderPass(FXAAShader);
      fxaaPass.material.uniforms['resolution'].value.set(1 / (initW * initPr), 1 / (initH * initPr));
      composer.addPass(fxaaPass);
    }

    // WebGL Context Loss & Restore handler + telemetry
    const onContextLost = (e: Event) => {
      e.preventDefault();
      recordTelemetryEvent({ webglContextLosses: 1, lastError: 'webglcontextlost' });
      cancelAnimationFrame(rafId);
    };
    const onContextRestored = () => {
      rafId = requestAnimationFrame(animate);
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    // 1. Custom GLSL Underwater Water Dome Shader (volumetric sunrays + Blender 360 blend)
    const blenderTexLoader = new THREE.TextureLoader();
    const blenderPanoTex = blenderTexLoader.load(blenderPanoUrl);
    configureTextureQuality(blenderPanoTex, true, maxAniso);
    blenderPanoTex.mapping = THREE.EquirectangularReflectionMapping;

    const panoGeo = new THREE.SphereGeometry(215, 48, 32);
    const panoMat = createUnderwaterDomeShaderMaterial(
      site.panorama.palette.surface,
      site.panorama.palette.midwater,
      site.panorama.palette.deep,
      blenderPanoTex
    );
    const panoSphere = new THREE.Mesh(panoGeo, panoMat);
    scene.add(panoSphere);

    // 2. Underwater PBR Lighting (Balanced sunlit Hemisphere + Sun + Shadow Anti-Acne Bias + Flashlight)
    const ambientLight = new THREE.HemisphereLight('#bae6fd', '#155e75', 1.72);
    scene.add(ambientLight);
    const sunLight = new THREE.DirectionalLight('#f8fafc', 2.45);
    sunLight.position.set(12, 42, 10);
    if (qCfg.enableShadows) {
      sunLight.castShadow = true;
      sunLight.shadow.mapSize.width = qCfg.shadowMapSize;
      sunLight.shadow.mapSize.height = qCfg.shadowMapSize;
      sunLight.shadow.radius = 3.0;
      sunLight.shadow.bias = -0.0006;
      sunLight.shadow.normalBias = 0.065;
      sunLight.shadow.camera.near = 5;
      sunLight.shadow.camera.far = 90;
      const d = 28;
      sunLight.shadow.camera.left = -d;
      sunLight.shadow.camera.right = d;
      sunLight.shadow.camera.top = d;
      sunLight.shadow.camera.bottom = -d;
    }
    scene.add(sunLight);

    // Thermocline refraction shimmer boundary disc
    const thermoclineMat = createThermoclineShimmerMaterial();
    const thermoclineVeil = new THREE.Mesh(new THREE.CircleGeometry(36, 36), thermoclineMat);
    thermoclineVeil.rotation.x = -Math.PI / 2;
    thermoclineVeil.position.y = -site.thermoclineDepthM;
    scene.add(thermoclineVeil);

    // Subtle Ocean Surface light/current layer overhead (removed anomalous floating particleWave polyhedra)
    let oceanSurfaceObj: THREE.Object3D | null = null;
    tryInstantiateMarineGlb('oceanSurface', 140.0, { groundAtZero: false }).then((loaded) => {
      if (!loaded || cancelled) return;
      loaded.model.traverse((child) => {
        if ((child as THREE.Mesh).isMesh) {
          (child as THREE.Mesh).material = new THREE.MeshBasicMaterial({
            color: site.panorama.palette.sunbeam,
            transparent: true,
            opacity: 0.14,
            side: THREE.DoubleSide,
            depthWrite: false,
            blending: THREE.AdditiveBlending,
          });
        }
      });
      loaded.model.position.set(0, -0.18, 0);
      oceanSurfaceObj = loaded.model;
      scene.add(loaded.model);
    });

    // High-CRI warm underwater dive flashlight + wide fill light (world-space so 3P shines from under diver)
    const flashlight = new THREE.SpotLight('#fde68a', 0, 105, Math.PI / 2.6, 0.72, 0.95);
    if (qualityMode === 'high' && !batterySaver) {
      // Proposal 10: Real-time soft PCF shadow on key dive torch for high-end devices
      flashlight.castShadow = true;
      flashlight.shadow.mapSize.set(512, 512);
      flashlight.shadow.camera.near = 0.5;
      flashlight.shadow.camera.far = 24;
      flashlight.shadow.bias = -0.0008;
    }
    const flashlightTarget = new THREE.Object3D();
    const torchFillLight = new THREE.PointLight('#fde68a', 0, 36, 1.05);
    scene.add(flashlight);
    scene.add(flashlightTarget);
    scene.add(torchFillLight);
    flashlight.target = flashlightTarget;

    // Volumetric Flashlight Beam Cone (larger & clearer)
    const beamConeMat = createVolumetricBeamShaderMaterial();
    const beamConeMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 3.8, 22, 18, 1, true),
      beamConeMat
    );
    beamConeMesh.visible = false;
    scene.add(beamConeMesh);
    scene.add(camera);
    const _torchPos = new THREE.Vector3();
    const _torchDir = new THREE.Vector3(0, 0, -1);
    const _torchRight = new THREE.Vector3(1, 0, 0);
    const _torchUp = new THREE.Vector3(0, 1, 0);
    const _coneAxis = new THREE.Vector3(0, -1, 0);

    // Proposal 3: Underwater Camera Dual Strobe Flash + Proposal 10: Surface Foam Ring
    const strobeLight = new THREE.PointLight('#fffbeb', 0, 26, 1.1);
    scene.add(strobeLight);
    let strobeFramesLeft = 0;
    let bankRoll = 0;
    let orbitDistSmooth = 3.42;

    const foamRing = new THREE.Mesh(
      new THREE.RingGeometry(2.4, 4.3, 28),
      new THREE.MeshBasicMaterial({
        color: '#e0f2fe',
        transparent: true,
        opacity: 0.24,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    foamRing.rotation.x = -Math.PI / 2;
    foamRing.position.set(0, -0.14, -4.5);
    scene.add(foamRing);

    // 2B. Dynamic Flowing Angel Light / Volumetric God-Ray Curtains (水中流光)
    const angelShafts: { mesh: THREE.Mesh; mat: THREE.ShaderMaterial; baseX: number; baseZ: number; phase: number }[] = [];
    const shaftGeo = new THREE.PlaneGeometry(8.5, 36);
    for (let r = 0; r < 14; r++) {
      const phase = r * 0.85;
      const mat = createFlowingLightShaftMaterial(site.panorama.palette.sunbeam, phase);
      const mesh = new THREE.Mesh(shaftGeo, mat);
      const ang = (r / 14) * Math.PI * 2;
      const dist = 6 + (r % 4) * 7.5;
      const bx = Math.cos(ang) * dist;
      const bz = Math.sin(ang) * dist - 4;
      mesh.position.set(bx, -11, bz);
      mesh.rotation.z = -0.18 + (r % 3) * 0.06;
      mesh.rotation.y = ang;
      scene.add(mesh);
      angelShafts.push({ mesh, mat, baseX: bx, baseZ: bz, phase });
    }

    // 2C. Optional 3D DSMB (Delayed Surface Marker Buoy) deployed during safety stop
    const dsmbGroup = new THREE.Group();
    const dsmbMat = new THREE.MeshStandardMaterial({
      color: dsmbColor === 'yellow' ? '#facc15' : '#f97316',
      emissive: dsmbColor === 'yellow' ? '#eab308' : '#ea580c',
      emissiveIntensity: 0.35,
      roughness: 0.35,
    });
    const dsmbBody = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 1.5, 12), dsmbMat);
    dsmbBody.position.y = 4.2;
    const dsmbLine = new THREE.Mesh(
      new THREE.CylinderGeometry(0.01, 0.01, 4.2, 6),
      new THREE.MeshBasicMaterial({ color: '#f8fafc' })
    );
    dsmbLine.position.y = 2.1;
    dsmbGroup.add(dsmbBody, dsmbLine);
    dsmbGroup.visible = dsmbColor !== 'none';
    scene.add(dsmbGroup);

    // 3. Seabed, Coral Garden & Boat/Shore Props (with Beer-Lambert optics + projected caustics)
    const _camForward = new THREE.Vector3();
    const uwUniforms = createUnderwaterOpticsUniforms();
    uwUniforms.uFogColor.value.set(site.panorama.palette.deep);
    const envGroup = buildOceanEnvironmentGroup(site, entryMethod, qCfg, uwUniforms, maxAniso);
    scene.add(envGroup);

    // 4. 5 Distinct InstancedMesh Fish Schools (5 draw calls total; subpolar sites use cold-water silver chromis schools)
    const fishSpecs =
      site.climate === 'subpolar'
        ? ([
            { kind: 'chromis', w: 0.42, h: 0.18, freq: 9.2, amp: 0.09, speedMult: 1.18 },
            { kind: 'chromis', w: 0.36, h: 0.15, freq: 10.2, amp: 0.09, speedMult: 1.3 },
            { kind: 'chromis', w: 0.48, h: 0.21, freq: 8.4, amp: 0.1, speedMult: 1.05 },
            { kind: 'chromis', w: 0.33, h: 0.14, freq: 10.8, amp: 0.08, speedMult: 1.34 },
            { kind: 'chromis', w: 0.45, h: 0.19, freq: 8.8, amp: 0.09, speedMult: 1.12 },
          ] as const)
        : ([
            { kind: 'butterfly', w: 0.50, h: 0.29, freq: 6.8, amp: 0.1, speedMult: 0.95 },
            { kind: 'chromis', w: 0.38, h: 0.17, freq: 9.8, amp: 0.09, speedMult: 1.28 },
            { kind: 'angelfish', w: 0.58, h: 0.35, freq: 5.4, amp: 0.12, speedMult: 0.78 },
            { kind: 'clownfish', w: 0.34, h: 0.19, freq: 8.4, amp: 0.11, speedMult: 0.88 },
            { kind: 'moorish', w: 0.54, h: 0.38, freq: 5.8, amp: 0.12, speedMult: 0.82 },
          ] as const);

    // 4B. Periodic Passing Regional School ("整片經過的魚群": 沙丁魚 / 雀鯛 / 飛魚群 / 寒帶銀鯡群)
    const passingCount = qualityMode === 'high' ? 220 : 120;
    const passingTex = createFishSpriteTexture('chromis', maxAniso);
    const passingGeo = new THREE.SphereGeometry(0.5, 12, 8);
    const pPosAttr = passingGeo.attributes.position as THREE.BufferAttribute;
    const pUvAttr = passingGeo.attributes.uv as THREE.BufferAttribute;
    for (let v = 0; v < pPosAttr.count; v++) {
      const vx = pPosAttr.getX(v);
      const vy = pPosAttr.getY(v);
      const vz = pPosAttr.getZ(v);
      const tScale = vx < -0.15 ? 0.14 : 0.25 * (1 - Math.max(0, vx) * 0.65);
      pPosAttr.setXYZ(v, vx * 0.56, vy * 0.22 * (vx < -0.25 ? 1.15 : 1.0), vz * 0.56 * tScale);
      pUvAttr.setXY(v, vx + 0.5, vy + 0.5);
    }
    passingGeo.computeVertexNormals();
    const pPhases = new Float32Array(passingCount);
    for (let i = 0; i < passingCount; i++) pPhases[i] = i * 0.37;
    passingGeo.setAttribute('aPhase', new THREE.InstancedBufferAttribute(pPhases, 1));
    const passingMat = createSwimmingFishShaderMaterial(passingTex, 10.5, 0.1);
    const passingInst = new THREE.InstancedMesh(passingGeo, passingMat, passingCount);
    passingInst.frustumCulled = false;
    scene.add(passingInst);
    const passingOffsets = Array.from({ length: passingCount }, (_, i) => ({
      dx: ((i * 19) % 41 - 20) * 0.65,
      dy: ((i * 13) % 15 - 7) * 0.45,
      dz: ((i * 23) % 29 - 14) * 0.85,
      scale: 0.35 + ((i * 7) % 10) * 0.03,
      phase: i * 0.53,
    }));

    const totalSchoolFish = qCfg.schoolFishCount;
    const perBatch = Math.floor(totalSchoolFish / fishSpecs.length);
    const fishDummy = new THREE.Object3D();

    const fishBatches = fishSpecs.map((spec, bIdx) => {
      const tex = createFishSpriteTexture(spec.kind, maxAniso);
      // 3D sculpted fusiform fish body (real Z thickness, no paper-thin flat plane!)
      const geo: THREE.BufferGeometry = new THREE.SphereGeometry(0.5, 14, 10);
      const posAttr = geo.attributes.position as THREE.BufferAttribute;
      const uvAttr = geo.attributes.uv as THREE.BufferAttribute;
      for (let v = 0; v < posAttr.count; v++) {
        const vx = posAttr.getX(v); // -0.5 .. +0.5
        const vy = posAttr.getY(v);
        const vz = posAttr.getZ(v);
        // Taper rear (-X) into narrow tail fin & front (+X) into snout
        const thicknessScale = vx < -0.15 ? 0.14 : 0.28 * (1 - Math.max(0, vx) * 0.65);
        const heightScale = vx < -0.25 ? 1.15 : 1.0;
        posAttr.setXYZ(v, vx * spec.w, vy * spec.h * heightScale, vz * spec.w * thicknessScale);
        // Project side-profile texture cleanly onto both 3D flanks
        uvAttr.setXY(v, vx + 0.5, vy + 0.5);
      }
      geo.computeVertexNormals();

      const phases = new Float32Array(perBatch);
      for (let i = 0; i < perBatch; i++) phases[i] = i * 0.47 + bIdx * 1.3;
      geo.setAttribute('aPhase', new THREE.InstancedBufferAttribute(phases, 1));

      const mat = createSwimmingFishShaderMaterial(tex, spec.freq, spec.amp);
      const instMesh = new THREE.InstancedMesh(geo, mat, perBatch);
      instMesh.frustumCulled = false;
      scene.add(instMesh);

      const items = Array.from({ length: perBatch }, (_, i) => {
        const globalIdx = bIdx * perBatch + i;
        const frac = globalIdx / Math.max(1, totalSchoolFish);
        // 85% form 6 fast-moving darting Fish Schools (衝來衝去), 15% dart along reef slopes
        const mode: 'orbit' | 'baitball' | 'reef' = frac < 0.85 ? 'baitball' : 'reef';
        const baitballId = globalIdx % 6;
        const vNorm = ((i * 37) % 100) / 100;
        return {
          mode,
          baitballId,
          // Tight, lively school radius so small fish pack together densely
          radius:
            mode === 'baitball'
              ? 1.1 + vNorm * 3.2 + (i % 4) * 0.35
              : 12 + (i % 10) * 4.5,
          baseSpeed:
            (mode === 'baitball' ? 1.65 + (i % 5) * 0.28 : 0.95 + (i % 5) * 0.18) * spec.speedMult,
          angle: (i / perBatch) * Math.PI * 2 + bIdx * 0.6,
          yOffset: mode === 'baitball' ? (vNorm - 0.5) * 5.2 : -3.5 - (i % 10) * 1.4,
          phase: i * 0.41 + bIdx,
          // Smaller realistic reef fish (0.28x .. 0.62x) for dense natural fish schools
          scale: (() => {
            const r = Math.random();
            return r < 0.35
              ? 0.28 + Math.random() * 0.14
              : r < 0.85
              ? 0.38 + Math.random() * 0.16
              : 0.52 + Math.random() * 0.18;
          })(),
          orbitDiver: false,
        };
      });

      return { instMesh, mat, tex, items, spec };
    });

    // Upgrade each of the 5 InstancedMesh fish species batches from MarineAssetRegistry
    const fishGlbKeys: MarineGlbKey[] = [
      'fishChromis',
      'fishAngelfish',
      'fishButterfly',
      'fishLionfish',
      'fishGlassfish',
    ];
    fishBatches.forEach(({ instMesh, spec }, bIdx) => {
      const slotKey = fishGlbKeys[bIdx % fishGlbKeys.length];
      tryExtractMarineGlbGeometry(slotKey).then((glbGeo) => {
        if (cancelled || !glbGeo) return;
        const g = glbGeo.clone();
        // Apply verified GLB-specific head-to-+X yaw alignment before normalizing & UV projection
        const headYaw = getMarineGlbHeadYawRad(slotKey);
        if (headYaw !== 0) {
          g.rotateY(headYaw);
        }
        g.computeBoundingBox();
        const bb = g.boundingBox;
        const bbSize = new THREE.Vector3();
        const bbCenter = new THREE.Vector3();
        if (bb) {
          bb.getSize(bbSize);
          bb.getCenter(bbCenter);
        }
        const maxExtent = Math.max(bbSize.x, bbSize.y, bbSize.z, 0.001);
        const posAttr = g.attributes.position as THREE.BufferAttribute;
        const uvAttr = g.attributes.uv as THREE.BufferAttribute;
        for (let v = 0; v < posAttr.count; v++) {
          const nx = (posAttr.getX(v) - bbCenter.x) / maxExtent;
          const ny = (posAttr.getY(v) - bbCenter.y) / maxExtent;
          const nz = (posAttr.getZ(v) - bbCenter.z) / maxExtent;
          posAttr.setXYZ(v, nx * spec.w, ny * spec.h * 1.4, nz * spec.w);
          if (uvAttr) uvAttr.setXY(v, nx + 0.5, ny + 0.5);
        }
        g.computeBoundingBox();
        g.computeVertexNormals();
        const phases = new Float32Array(perBatch);
        for (let i = 0; i < perBatch; i++) phases[i] = i * 0.47 + bIdx * 1.3;
        g.setAttribute('aPhase', new THREE.InstancedBufferAttribute(phases, 1));
        instMesh.geometry.dispose();
        instMesh.geometry = g;
      });
    });

    // 5. Backscatter Marine Snow & Shimmering Micro-Bubbles (Step 4)
    const particleCount = qCfg.marineSnowCount;
    const particlePositions = new Float32Array(particleCount * 3);
    const particleSeeds = new Float32Array(particleCount);
    for (let i = 0; i < particleCount; i++) {
      particlePositions[i * 3] = (Math.random() - 0.5) * 160;
      particlePositions[i * 3 + 1] = -Math.random() * site.maxDepthM;
      particlePositions[i * 3 + 2] = (Math.random() - 0.5) * 160;
      particleSeeds[i] = Math.random();
    }
    const particleGeo = new THREE.BufferGeometry();
    particleGeo.setAttribute('position', new THREE.BufferAttribute(particlePositions, 3));
    particleGeo.setAttribute('aSeed', new THREE.BufferAttribute(particleSeeds, 1));
    const softParticleTex = createSoftParticleTexture();
    const particleMat = createBackscatterParticleShaderMaterial(uwUniforms);
    particleMat.uniforms.uPixelRatio.value = Math.min(window.devicePixelRatio, qCfg.maxPixelRatio);
    const particles = new THREE.Points(particleGeo, particleMat);
    scene.add(particles);

    // Exhale 3D rising bubbles (smooth high-segment glossy glass spheres — zero hexagonal facets)
    const exhaleCount = 48;
    const fallbackExhaleGeo = new THREE.SphereGeometry(0.028, 20, 14);
    const exhaleMat = new THREE.MeshPhysicalMaterial({
      color: '#e0f2fe',
      emissive: '#38bdf8',
      emissiveIntensity: 0.1,
      roughness: 0.02,
      metalness: 0.12,
      clearcoat: 1.0,
      clearcoatRoughness: 0.02,
      transparent: true,
      opacity: 0.36,
      depthWrite: false,
    });
    const exhaleBubbles: { mesh: THREE.Mesh; life: number; vx: number; vy: number; vz: number }[] = [];
    for (let i = 0; i < exhaleCount; i++) {
      const m = new THREE.Mesh(fallbackExhaleGeo, exhaleMat);
      m.visible = false;
      scene.add(m);
      exhaleBubbles.push({ mesh: m, life: 0, vx: 0, vy: 0, vz: 0 });
    }

    // Wave-swept seabed sand wisps (底層隨海波揚起的砂石微粒)
    const sandWispCount = qualityMode === 'high' ? 95 : 48;
    const sandWispGeo = new THREE.BufferGeometry();
    const sandWispPos = new Float32Array(sandWispCount * 3);
    const sandWispBaseY = new Float32Array(sandWispCount);
    for (let i = 0; i < sandWispCount; i++) {
      const ang = (i / sandWispCount) * Math.PI * 2 + (i % 7) * 0.3;
      const r = 3 + Math.sqrt(((i * 37) % 100) / 100) * 48;
      const sx = Math.cos(ang) * r;
      const sz = Math.sin(ang) * r;
      const sy = -site.maxDepthM + 2 + getSeabedHeight(sx, sz, site, entryMethod) + 0.35 + (i % 4) * 0.22;
      sandWispPos[i * 3] = sx;
      sandWispPos[i * 3 + 1] = sy;
      sandWispPos[i * 3 + 2] = sz;
      sandWispBaseY[i] = sy;
    }
    sandWispGeo.setAttribute('position', new THREE.BufferAttribute(sandWispPos, 3));
    const sandWispMat = new THREE.PointsMaterial({
      color: '#e7d5b5',
      map: softParticleTex,
      size: 0.55,
      transparent: true,
      opacity: 0.32,
      depthWrite: false,
    });
    const sandWisps = new THREE.Points(sandWispGeo, sandWispMat);
    scene.add(sandWisps);

    // v4.7.0: Night Dive Bioluminescent Plankton Sparkles (藍眼淚 — flares on diver motion & shines brightest when torch is OFF)
    const bioCount = qualityMode === 'high' ? 220 : 120;
    const bioGeo = new THREE.BufferGeometry();
    const bioPos = new Float32Array(bioCount * 3);
    const bioSeeds = new Float32Array(bioCount);
    for (let i = 0; i < bioCount; i++) {
      const u = Math.random();
      const v = Math.random();
      const theta = u * Math.PI * 2;
      const phi = Math.acos(2 * v - 1);
      const r = 1.6 + Math.cbrt(Math.random()) * 14.5;
      bioPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      bioPos[i * 3 + 1] = r * Math.cos(phi) * 0.65;
      bioPos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
      bioSeeds[i] = Math.random() * Math.PI * 2;
    }
    bioGeo.setAttribute('position', new THREE.BufferAttribute(bioPos, 3));
    const bioMat = new THREE.PointsMaterial({
      color: '#22d3ee',
      map: softParticleTex,
      size: 0.28,
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const bioPoints = new THREE.Points(bioGeo, bioMat);
    bioPoints.visible = false;
    scene.add(bioPoints);

    // Soft billowing sand-kick silt cloud sprites (eliminates flat 6-sided hexagonal spheres)
    const sandCloudCount = 36;
    const sandCloudPool = Array.from({ length: sandCloudCount }, () => {
      const mat = new THREE.SpriteMaterial({
        map: softParticleTex,
        color: '#dfd0b4',
        transparent: true,
        opacity: 0.32,
        depthWrite: false,
      });
      const m = new THREE.Sprite(mat);
      m.visible = false;
      scene.add(m);
      return { mesh: m, mat, life: 0, vx: 0, vy: 0, vz: 0 };
    });
    let sandCursor = 0;
    let exhaleCursor = 0;
    let wasExhaling = false;

    // Cycle 2 (v12.0.0): Cached high-resolution procedural wetsuit pattern PBR textures
    const suitPatternPbrCache = new Map<string, PbrTextureSet>();
    const getSuitPatternPbr = (pattern: WetsuitPatternId, hex: string): PbrTextureSet => {
      const key = `${pattern}:${hex}`;
      let cached = suitPatternPbrCache.get(key);
      if (!cached) {
        cached = createWetsuitPatternPbrSet(pattern, hex, maxAniso);
        cached.map.repeat.set(3.2, 3.2);
        cached.normalMap.repeat.set(3.2, 3.2);
        cached.roughnessMap.repeat.set(3.2, 3.2);
        suitPatternPbrCache.set(key, cached);
      }
      return cached;
    };
    const buddyPatternPalette: { pattern: WetsuitPatternId; hex: string }[] = [
      { pattern: 'pro-panel', hex: '#0369a1' },
      { pattern: 'ocean-camo', hex: '#0f766e' },
      { pattern: 'manta-wave', hex: '#1e3a8a' },
      { pattern: 'reef-topo', hex: '#0f172a' },
      { pattern: 'carbon-hex', hex: '#334155' },
    ];
    // Cycle 3 (v12.1.0): Pre-allocated scratch colors for zero-GC depth-adaptive 3-point diver lighting
    const _shallowFillCol = new THREE.Color('#bae6fd');
    const _midFillCol = new THREE.Color('#38bdf8');
    const _deepFillCol = new THREE.Color('#1d4ed8');
    const _shallowRimCol = new THREE.Color('#67e8f9');
    const _midRimCol = new THREE.Color('#0ea5e9');
    const _deepRimCol = new THREE.Color('#1e40af');

    // Shared GUE/DIR Kit + Photorealistic Wet Material Enhancer (used for BOTH player & buddy divers!)
    const enhanceDiverVisuals = (
      h: DiverInstanceHandle,
      finLoadU: { value: number },
      suitPbr?: PbrTextureSet
    ) => {
      const activeSuitPbr = suitPbr ?? neoprenePbr;
      h.group.traverse((child) => {
        if ((child as THREE.Mesh).isMesh) {
          const m = (child as THREE.Mesh).material;
          if (m instanceof THREE.MeshStandardMaterial) {
            if (m.name.includes('MaskGlassMat')) {
              m.transparent = true;
              m.opacity = 0.14;
              m.roughness = 0.02;
              m.depthWrite = false;
            } else if (m.name.includes('WetsuitMat')) {
              m.color.set('#ffffff');
              m.map = activeSuitPbr.map;
              m.roughness = 0.60;
              m.metalness = 0.04;
              m.normalMap = activeSuitPbr.normalMap;
              m.normalScale.set(0.75, 0.75);
              m.roughnessMap = activeSuitPbr.roughnessMap;
              // Update 17/20 + Cycle 3: Enable live rippling underwater sun caustics & wet neoprene dual-lobe sheen
              applyBeerLambertUnderwaterShader(m, uwUniforms, 0.34, 0.24, 0.34);
            } else if (m.name === 'SkinMat') {
              m.roughness = 0.36;
              applyBeerLambertUnderwaterShader(m, uwUniforms, 0.28, 0.18, 0.28, true);
            } else if (m.name === 'FinMat') {
              m.roughness = Math.min(m.roughness, 0.28);
              m.metalness = Math.max(m.metalness, 0.06);
              applyFinFlexShader(m, uwUniforms, finLoadU);
            } else {
              m.roughness = Math.min(m.roughness, 0.46);
              applyBeerLambertUnderwaterShader(m, uwUniforms, 0.26, 0.0, 0.16);
            }
          }
        }
      });
      // Bone-parented wrist OLED dive computer with silicone strap & titanium bezel
      if (h.armL) {
        const compGrp = new THREE.Group();
        const wristStrap = new THREE.Mesh(
          new THREE.TorusGeometry(0.032, 0.006, 8, 16),
          new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.62, metalness: 0.04 })
        );
        wristStrap.rotation.y = Math.PI / 2;
        wristStrap.position.set(0, -0.022, 0);
        const compCase = new THREE.Mesh(
          new THREE.BoxGeometry(0.038, 0.012, 0.046),
          new THREE.MeshStandardMaterial({ color: '#334155', metalness: 0.72, roughness: 0.28 })
        );
        const compFaceMat = new THREE.MeshStandardMaterial({
          color: '#0891b2',
          emissive: '#22d3ee',
          emissiveIntensity: 0.86,
          roughness: 0.14,
          metalness: 0.15,
        });
        const compFace = new THREE.Mesh(
          new THREE.PlaneGeometry(0.028, 0.034),
          compFaceMat
        );
        compFace.rotation.x = -Math.PI / 2;
        compFace.position.set(0, 0.0066, 0);
        compGrp.add(wristStrap, compCase, compFace);
        compGrp.position.set(0.0, -0.02, 0.24);
        h.armL.add(compGrp);
        h.group.userData.compFaceMat = compFaceMat;
      }
      // Bone-parented sleek anodized handheld dive torch with Goodman bracket & knurled bezel
      const torchLensMat = new THREE.MeshStandardMaterial({
        color: '#fef08a',
        emissive: '#fbbf24',
        emissiveIntensity: 0.08,
        roughness: 0.12,
      });
      if (h.armR) {
        const torchGrp = new THREE.Group();
        const torchBody = new THREE.Mesh(
          new THREE.CylinderGeometry(0.012, 0.014, 0.10, 12),
          new THREE.MeshStandardMaterial({ color: '#1e293b', metalness: 0.82, roughness: 0.24 })
        );
        torchBody.rotation.x = Math.PI / 2;
        const torchBezel = new THREE.Mesh(
          new THREE.CylinderGeometry(0.0145, 0.0145, 0.014, 12),
          new THREE.MeshStandardMaterial({ color: '#475569', metalness: 0.90, roughness: 0.20 })
        );
        torchBezel.rotation.x = Math.PI / 2;
        torchBezel.position.set(0, 0, -0.048);
        const goodmanBracket = new THREE.Mesh(
          new THREE.BoxGeometry(0.032, 0.006, 0.048),
          new THREE.MeshStandardMaterial({ color: '#0f172a', metalness: 0.65, roughness: 0.35 })
        );
        goodmanBracket.position.set(0, -0.015, 0.004);
        const torchLens = new THREE.Mesh(new THREE.CircleGeometry(0.0115, 12), torchLensMat);
        torchLens.rotation.y = Math.PI;
        torchLens.position.set(0, 0, -0.056);
        torchGrp.add(torchBody, torchBezel, goodmanBracket, torchLens);
        torchGrp.position.set(0.0, -0.02, 0.28);
        h.armR.add(torchGrp);
      }
      // Bone-parented Submersible Pressure Gauge (SPG) clipped flush to left hip D-ring on Spine
      if (h.spine) {
        const spgGrp = new THREE.Group();
        const spgBoot = new THREE.Mesh(
          new THREE.CylinderGeometry(0.027, 0.027, 0.011, 14),
          new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.64, metalness: 0.05 })
        );
        const spgBezel = new THREE.Mesh(
          new THREE.CylinderGeometry(0.024, 0.024, 0.012, 14),
          new THREE.MeshStandardMaterial({ color: '#94a3b8', metalness: 0.88, roughness: 0.22 })
        );
        spgBezel.position.y = 0.001;
        const spgDialMat = new THREE.MeshStandardMaterial({
          color: '#ecfeff',
          emissive: '#38bdf8',
          emissiveIntensity: 0.34,
          roughness: 0.18,
        });
        const spgDial = new THREE.Mesh(
          new THREE.CircleGeometry(0.020, 14),
          spgDialMat
        );
        spgDial.rotation.x = -Math.PI / 2;
        spgDial.position.y = 0.0078;
        spgGrp.add(spgBoot, spgBezel, spgDial);
        spgGrp.position.set(-0.16, -0.04, 0.14);
        spgGrp.rotation.set(0.45, 0.25, -0.35);
        h.spine.add(spgGrp);
        h.group.userData.spgDialMat = spgDialMat;

        // DIN Tank Valve & 1st-Stage Regulator Turret (Update 3/20)
        const chromeMat = new THREE.MeshStandardMaterial({ color: '#cbd5e1', metalness: 0.90, roughness: 0.22 });
        const rubberMat = new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.72, metalness: 0.05 });
        const valveGrp = new THREE.Group();
        const valveNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.017, 0.042, 10), chromeMat);
        const handWheel = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.014, 10), rubberMat);
        handWheel.rotation.z = Math.PI / 2;
        handWheel.position.set(0.028, 0.01, 0);
        const firstStage = new THREE.Mesh(new THREE.CylinderGeometry(0.020, 0.020, 0.032, 10), chromeMat);
        firstStage.position.set(0, 0.014, -0.016);
        valveGrp.add(valveNeck, handWheel, firstStage);
        valveGrp.position.set(0, 0.16, 0.17);
        h.spine.add(valveGrp);

        // Snug Left-Shoulder Corrugated BCD Inflator Hose & LPI Mouthpiece (Update 3/20)
        const lpiCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(-0.10, 0.15, 0.14),
          new THREE.Vector3(-0.135, 0.165, 0.02),
          new THREE.Vector3(-0.145, 0.11, -0.09),
          new THREE.Vector3(-0.135, 0.03, -0.145),
        ]);
        const lpiHose = new THREE.Mesh(new THREE.TubeGeometry(lpiCurve, 16, 0.0115, 8, false), rubberMat);
        const lpiHead = new THREE.Mesh(
          new THREE.BoxGeometry(0.018, 0.044, 0.018),
          new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.56, metalness: 0.18 })
        );
        lpiHead.position.set(-0.135, 0.015, -0.148);
        h.spine.add(lpiHose, lpiHead);
        h.group.userData.lpiHeadNode = lpiHead;

        // Update 11/20: Back-Zip Spine Neoprene Flap, Neck Collar Seal & Trailing Zipper Pull Lanyard
        const neoDetailMat = new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.70, metalness: 0.04 });
        const backZipFlap = new THREE.Mesh(new THREE.BoxGeometry(0.020, 0.24, 0.008), neoDetailMat);
        backZipFlap.position.set(0, 0.02, 0.095);
        const neckSeal = new THREE.Mesh(new THREE.TorusGeometry(0.068, 0.011, 8, 18), neoDetailMat);
        neckSeal.rotation.x = Math.PI / 2;
        neckSeal.position.set(0, 0.145, -0.008);
        const zipLanyard = new THREE.Mesh(new THREE.CylinderGeometry(0.0025, 0.0025, 0.11, 6), rubberMat);
        zipLanyard.position.set(0, -0.06, 0.102);
        const zipTHandle = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.007, 0.007), rubberMat);
        zipTHandle.position.set(0, -0.116, 0.102);
        h.spine.add(backZipFlap, neckSeal, zipLanyard, zipTHandle);

        // Update 13/20: Sculpted Donut Wing Bladder, Tank Bottom Boot & Hydro-Inspection Neck Collar
        const wingBladderMat = new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.86, metalness: 0.05 });
        const wingBladder = new THREE.Mesh(new THREE.TorusGeometry(0.115, 0.032, 10, 20), wingBladderMat);
        wingBladder.scale.set(1.05, 1.38, 0.52);
        wingBladder.position.set(0, 0.0, 0.115);
        const tankBoot = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.090, 0.068, 16), rubberMat);
        tankBoot.position.set(0, -0.22, 0.16);
        const hydroCollar = new THREE.Mesh(
          new THREE.TorusGeometry(0.032, 0.0045, 6, 14),
          new THREE.MeshStandardMaterial({ color: '#0ea5e9', roughness: 0.36, metalness: 0.25 })
        );
        hydroCollar.rotation.x = Math.PI / 2;
        hydroCollar.position.set(0, 0.14, 0.16);
        h.spine.add(wingBladder, tankBoot, hydroCollar);
        h.group.userData.wingBladderMesh = wingBladder;

        // Update 14/20: Brushed 316L Stainless Backplate Spine, Wing-Bolt Studs, High-Vis Tank Shoulder Band & DIR Crotch-Strap D-Ring
        const backplate = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.29, 0.010), chromeMat);
        backplate.position.set(0, 0.01, 0.098);
        const boltTop = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.016, 8), chromeMat);
        boltTop.rotation.x = Math.PI / 2;
        boltTop.position.set(0, 0.08, 0.106);
        const boltBot = boltTop.clone();
        boltBot.position.set(0, -0.06, 0.106);
        const tankShoulderBand = new THREE.Mesh(
          new THREE.CylinderGeometry(0.086, 0.087, 0.034, 16),
          new THREE.MeshStandardMaterial({ color: '#facc15', roughness: 0.34, metalness: 0.18 })
        );
        tankShoulderBand.position.set(0, 0.095, 0.16);
        const crotchDRing = new THREE.Mesh(new THREE.TorusGeometry(0.015, 0.0028, 6, 14), chromeMat);
        crotchDRing.position.set(0, -0.145, -0.115);
        h.spine.add(backplate, boltTop, boltBot, tankShoulderBand, crotchDRing);

        // Waist Quick-Release Weight Belt Buckle & Twin Cordura Trim Pockets (Update 3/20)
        const waistBuckle = new THREE.Mesh(
          new THREE.BoxGeometry(0.054, 0.036, 0.010),
          chromeMat
        );
        waistBuckle.position.set(0, -0.10, -0.13);
        const corduraMat = new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.86, metalness: 0.04 });
        const pocketGeo = new THREE.BoxGeometry(0.042, 0.068, 0.088);
        const pocketL = new THREE.Mesh(pocketGeo, corduraMat);
        pocketL.position.set(-0.145, -0.08, 0.03);
        const pocketR = new THREE.Mesh(pocketGeo, corduraMat);
        pocketR.position.set(0.145, -0.08, 0.03);
        h.spine.add(waistBuckle, pocketL, pocketR);
      }
      // Bone-parented compact regulator second-stage purge cap locked to RegulatorMouth
      if (h.regMouth) {
        const regGrp = new THREE.Group();
        const regCap = new THREE.Mesh(
          new THREE.CylinderGeometry(0.022, 0.024, 0.014, 12),
          new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.48, metalness: 0.18 })
        );
        regCap.rotation.x = Math.PI / 2;
        const purgeRing = new THREE.Mesh(
          new THREE.TorusGeometry(0.012, 0.0022, 6, 14),
          new THREE.MeshStandardMaterial({ color: '#facc15', roughness: 0.35, metalness: 0.25 })
        );
        purgeRing.position.set(0, 0, -0.008);
        regGrp.add(regCap, purgeRing);
        // Update 12/20: Regulator Exhaust Tee Whiskers & Chrome 360° Hose Swivel Collar
        const exhaustTee = new THREE.Mesh(
          new THREE.BoxGeometry(0.056, 0.014, 0.016),
          new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.56, metalness: 0.12 })
        );
        exhaustTee.position.set(0, -0.006, -0.004);
        const swivelCollar = new THREE.Mesh(
          new THREE.CylinderGeometry(0.007, 0.007, 0.018, 8),
          new THREE.MeshStandardMaterial({ color: '#cbd5e1', metalness: 0.90, roughness: 0.22 })
        );
        swivelCollar.rotation.z = Math.PI / 2;
        swivelCollar.position.set(0.026, -0.002, -0.002);
        regGrp.add(exhaustTee, swivelCollar);
        h.regMouth.add(regGrp);
      }
      // Update 12/20: Glideskin Wetsuit Wrist Cuff Seals on Both Forearms
      const wristCuffMat = new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.50, metalness: 0.04 });
      [h.armL, h.armR].forEach((armBone) => {
        if (!armBone) return;
        const wristCuff = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.036, 0.036, 12), wristCuffMat);
        wristCuff.rotation.x = Math.PI / 2;
        wristCuff.position.set(0, -0.004, 0.225);
        armBone.add(wristCuff);
      });
      // Cycle 1 (v11.9.0): Removed rigid dark fin side-rail/vent bars (did not bend with applyFinFlexShader, causing erroneous black lines on blades)
      // Bone-parented primary LP hose, HP SPG hose & right-chest yellow octopus (Update 4/20)
      if (h.spine) {
        const hoseMat = new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.72, metalness: 0.05 });
        const lpCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(0.02, 0.17, 0.15),
          new THREE.Vector3(0.13, 0.16, 0.04),
          new THREE.Vector3(0.11, 0.11, -0.09),
          new THREE.Vector3(0.06, 0.07, -0.18),
        ]);
        const lpHose = new THREE.Mesh(new THREE.TubeGeometry(lpCurve, 16, 0.0068, 7, false), hoseMat);
        const hpCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(-0.02, 0.16, 0.15),
          new THREE.Vector3(-0.14, 0.11, 0.17),
          new THREE.Vector3(-0.16, 0.03, 0.16),
          new THREE.Vector3(-0.16, -0.04, 0.14),
        ]);
        const hpHose = new THREE.Mesh(new THREE.TubeGeometry(hpCurve, 14, 0.0056, 7, false), hoseMat);
        const octoGrp = new THREE.Group();
        const octoBody = new THREE.Mesh(
          new THREE.CylinderGeometry(0.024, 0.024, 0.015, 12),
          new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.50, metalness: 0.18 })
        );
        octoBody.rotation.x = Math.PI / 2;
        const octoCover = new THREE.Mesh(
          new THREE.CylinderGeometry(0.019, 0.019, 0.005, 12),
          new THREE.MeshStandardMaterial({ color: '#facc15', roughness: 0.34, metalness: 0.22 })
        );
        octoCover.rotation.x = Math.PI / 2;
        octoCover.position.set(0, 0, -0.009);
        octoGrp.add(octoBody, octoCover);
        octoGrp.position.set(0.10, 0.04, -0.14);
        h.spine.add(lpHose, hpHose, octoGrp);
      }
      // Bone-parented matte silicone rear mask strap (Update 4/20) + low-volume mask frame rim & nose pocket (Update 8/20)
      if (h.head) {
        const siliconeMat = new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.72, metalness: 0.04 });
        const maskStrap = new THREE.Mesh(
          new THREE.TorusGeometry(0.095, 0.009, 6, 16, Math.PI * 1.15),
          siliconeMat
        );
        maskStrap.position.set(0, 0.01, 0.01);
        maskStrap.rotation.set(Math.PI / 2, 0, -Math.PI * 0.075);
        const maskFrameRim = new THREE.Mesh(
          new THREE.TorusGeometry(0.052, 0.0065, 6, 18),
          new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.42, metalness: 0.28 })
        );
        maskFrameRim.scale.set(1.22, 0.68, 0.65);
        maskFrameRim.position.set(0, 0.018, -0.088);
        const nosePocket = new THREE.Mesh(
          new THREE.ConeGeometry(0.016, 0.028, 8),
          siliconeMat
        );
        nosePocket.rotation.x = -Math.PI * 0.35;
        nosePocket.position.set(0, -0.004, -0.098);
        h.head.add(maskStrap, maskFrameRim, nosePocket);
      }
      // Update 5/20: GUE/DIR Tank Cam-Bands, Stainless Cam Buckles & Harness D-Rings on Spine
      if (h.spine) {
        const camBandMat = new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.88, metalness: 0.04 });
        const buckleMat = new THREE.MeshStandardMaterial({ color: '#cbd5e1', metalness: 0.90, roughness: 0.22 });
        [0.06, -0.08].forEach((bandY) => {
          const band = new THREE.Mesh(new THREE.TorusGeometry(0.088, 0.0085, 6, 20), camBandMat);
          band.rotation.x = Math.PI / 2;
          band.position.set(0, bandY, 0.16);
          const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.022, 0.010), buckleMat);
          buckle.position.set(0, bandY, 0.245);
          h.spine!.add(band, buckle);
        });
        const dRingGeo = new THREE.TorusGeometry(0.016, 0.0028, 6, 14);
        const dChestL = new THREE.Mesh(dRingGeo, buckleMat);
        dChestL.position.set(-0.105, 0.075, -0.132);
        const dChestR = new THREE.Mesh(dRingGeo, buckleMat);
        dChestR.position.set(0.105, 0.075, -0.132);
        const dWaistL = new THREE.Mesh(dRingGeo, buckleMat);
        dWaistL.position.set(-0.155, -0.075, -0.045);
        dWaistL.rotation.y = Math.PI / 2;
        h.spine.add(dChestL, dChestR, dWaistL);

        // Update 7/20: Right-Shoulder BCD Over-Pressure Dump Cord + Toggle Ball & Rear-Left Compact Rolled Orange DSMB + Spool
        const dumpGrp = new THREE.Group();
        const dumpCord = new THREE.Mesh(
          new THREE.CylinderGeometry(0.0022, 0.0022, 0.075, 6),
          new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.72 })
        );
        const dumpBall = new THREE.Mesh(
          new THREE.SphereGeometry(0.011, 10, 8),
          new THREE.MeshStandardMaterial({ color: '#dc2626', roughness: 0.42, metalness: 0.08 })
        );
        dumpBall.position.y = -0.042;
        dumpGrp.add(dumpCord, dumpBall);
        dumpGrp.position.set(0.13, 0.06, -0.125);
        const dsmbRoll = new THREE.Mesh(
          new THREE.CylinderGeometry(0.022, 0.022, 0.13, 10),
          new THREE.MeshStandardMaterial({ color: '#f97316', roughness: 0.56, metalness: 0.04 })
        );
        dsmbRoll.rotation.z = Math.PI / 2.2;
        dsmbRoll.position.set(-0.14, -0.10, 0.165);
        const fingerSpool = new THREE.Mesh(
          new THREE.TorusGeometry(0.020, 0.007, 6, 14),
          new THREE.MeshStandardMaterial({ color: '#94a3b8', metalness: 0.85, roughness: 0.24 })
        );
        fingerSpool.rotation.x = Math.PI / 2.4;
        fingerSpool.position.set(-0.185, -0.10, 0.162);
        h.spine.add(dumpGrp, dsmbRoll, fingerSpool);
      }
      // Update 6/20: Stainless Steel Fin Spring Straps, Heel Pull Tabs & Neoprene Bootie Cuffs
      const bootieMat = new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.72, metalness: 0.04 });
      const springMat = new THREE.MeshStandardMaterial({ color: '#cbd5e1', metalness: 0.90, roughness: 0.22 });
      const tabMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.62, metalness: 0.08 });
      [h.ankleL, h.ankleR].forEach((ankleBone) => {
        if (!ankleBone) return;
        const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.048, 0.042, 12), bootieMat);
        cuff.position.set(0, 0.036, 0);
        const springStrap = new THREE.Mesh(new THREE.TorusGeometry(0.052, 0.0055, 6, 16, Math.PI * 1.12), springMat);
        springStrap.rotation.set(Math.PI / 2, 0, Math.PI * 0.94);
        springStrap.position.set(0, -0.012, 0.026);
        const heelTab = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.026, 0.010), tabMat);
        heelTab.position.set(0, -0.012, 0.076);
        ankleBone.add(cuff, springStrap, heelTab);
      });
      // Update 7/20: Right-Wrist Oil-Filled Dive Compass Pod
      if (h.armR) {
        const compassGrp = new THREE.Group();
        const compassBezel = new THREE.Mesh(
          new THREE.CylinderGeometry(0.022, 0.023, 0.012, 14),
          new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.45, metalness: 0.35 })
        );
        const compassDial = new THREE.Mesh(
          new THREE.CircleGeometry(0.0175, 14),
          new THREE.MeshStandardMaterial({ color: '#cffafe', emissive: '#67e8f9', emissiveIntensity: 0.35, roughness: 0.16 })
        );
        compassDial.rotation.x = -Math.PI / 2;
        compassDial.position.y = 0.0066;
        const northNeedle = new THREE.Mesh(
          new THREE.BoxGeometry(0.004, 0.002, 0.015),
          new THREE.MeshStandardMaterial({ color: '#ef4444', roughness: 0.25 })
        );
        northNeedle.position.set(0, 0.0076, -0.004);
        compassGrp.add(compassBezel, compassDial, northNeedle);
        compassGrp.position.set(0.0, 0.02, 0.21);
        h.armR.add(compassGrp);
      }
      // Update 8/20: Matte Kevlar Neoprene Knee Pads & Inner-Calf Titanium Line-Cutter Sheath
      const kevlarMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.88, metalness: 0.04 });
      [h.kneeL, h.kneeR].forEach((kneeBone) => {
        if (!kneeBone) return;
        const kneePad = new THREE.Mesh(
          new THREE.SphereGeometry(0.056, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.5),
          kevlarMat
        );
        kneePad.scale.set(0.86, 1.35, 0.42);
        kneePad.rotation.x = -Math.PI / 2;
        kneePad.position.set(0, -0.02, -0.052);
        kneeBone.add(kneePad);
      });
      if (h.kneeL) {
        const sheathGrp = new THREE.Group();
        const sheathBody = new THREE.Mesh(
          new THREE.BoxGeometry(0.014, 0.105, 0.026),
          new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.58, metalness: 0.18 })
        );
        const tiPommel = new THREE.Mesh(
          new THREE.BoxGeometry(0.012, 0.026, 0.022),
          new THREE.MeshStandardMaterial({ color: '#cbd5e1', metalness: 0.90, roughness: 0.22 })
        );
        tiPommel.position.y = 0.062;
        const calfStrapTop = new THREE.Mesh(
          new THREE.TorusGeometry(0.048, 0.004, 6, 14),
          new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.72 })
        );
        calfStrapTop.rotation.x = Math.PI / 2;
        calfStrapTop.position.set(-0.046, 0.028, 0);
        const calfStrapBot = calfStrapTop.clone();
        calfStrapBot.position.y = -0.028;
        sheathGrp.add(sheathBody, tiPommel, calfStrapTop, calfStrapBot);
        sheathGrp.position.set(0.052, -0.14, 0.0);
        h.kneeL.add(sheathGrp);
      }
      h.group.userData.torchLensMat = torchLensMat;
    };

    // 3D Buddy Divers loaded from Base64-inlined diver.glb (assigned Frog or Flutter kick)
    let cancelled = false;
    const buddies: (DiverInstanceHandle & {
      offsetX: number;
      offsetZ: number;
      offsetY: number;
      phase: number;
      kickStyle: 'frog' | 'flutter';
      wanderAngle: number;
      wanderRadius: number;
      wanderSpeed: number;
      headingYaw: number;
      finLoadU: { value: number };
    })[] = [];
    const safeBuddyCount = Math.max(1, Math.min(5, buddyCount));
    for (let i = 0; i < safeBuddyCount; i++) {
      const side = i % 2 === 0 ? 1 : -1;
      const rank = Math.floor(i / 2);
      const offsetZ = -(4.0 + rank * 1.8);
      const offsetX = side * (1.8 + rank * 1.2);
      const offsetY = (i % 3 - 1) * 0.45;
      const kickStyle = i % 2 === 0 ? 'frog' : 'flutter';
      const wanderAngle = Math.random() * Math.PI * 2;
      const wanderRadius = 3.8 + Math.random() * 4.2;
      const wanderSpeed = (i % 2 === 0 ? 1 : -1) * (0.14 + Math.random() * 0.14);

      createInlinedDiverInstance(i, 0).then((handle) => {
        if (cancelled) return;
        const finLoadU = { value: 0 };
        const bSpec = buddyPatternPalette[i % buddyPatternPalette.length];
        enhanceDiverVisuals(handle, finLoadU, getSuitPatternPbr(bSpec.pattern, bSpec.hex));
        // Start buddy nearby in the water so they are visible, then wander freely
        handle.group.position.set(
          offsetX,
          -(entryMethod === 'shore' ? 3.5 : 8.0) + offsetY,
          offsetZ
        );
        // Proposal 8: Lightweight transparent buddy torch cone for night/low-vis dives
        const bCone = new THREE.Mesh(
          new THREE.CylinderGeometry(0.10, 1.6, 8.5, 10, 1, true),
          new THREE.MeshBasicMaterial({
            color: '#fef3c7',
            transparent: true,
            opacity: 0.14,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
            side: THREE.DoubleSide,
          })
        );
        bCone.rotation.x = Math.PI / 2;
        bCone.position.set(0, -0.22, -4.6);
        bCone.visible = false;
        handle.group.add(bCone);
        handle.group.userData.torchCone = bCone;
        scene.add(handle.group);
        buddies.push({
          ...handle,
          offsetX,
          offsetZ,
          offsetY,
          phase: i * 1.4,
          kickStyle,
          wanderAngle,
          wanderRadius,
          wanderSpeed,
          headingYaw: wanderAngle + Math.PI / 2,
          finLoadU,
        });
      });
    }

    // 6. Load Blender `.glb` / Procedural 3D Landmarks (grounded onto seabed)
    const landmarkGroup = new THREE.Group();
    scene.add(landmarkGroup);
    site.landmarks.forEach((lm) => {
      loadBlenderAssetOrFallback(lm).then((obj) => {
        if (!cancelled) {
          const floorY =
            -site.maxDepthM + 2 + getSeabedHeight(lm.position[0], lm.position[2], site, entryMethod);
          obj.position.y = floorY;
          landmarkGroup.add(obj);
        }
      });
    });

    // 7. Spawn Interactive Marine Life 3D Meshes
    const speciesMeshes: {
      group: THREE.Group;
      instance: SpawnedSpeciesInstance;
      basePos: THREE.Vector3;
      phase: number;
      bodyMat: THREE.MeshStandardMaterial;
      animParts: THREE.Object3D[];
      mixerHolder: { mixer: THREE.AnimationMixer | null };
    }[] = [];

    speciesListRef.current.forEach((inst, i) => {
      const { group: spGroup, bodyMat, animParts, mixerHolder } = buildSpecies3DMesh(
        inst,
        site,
        uwUniforms,
        maxAniso
      );
      spGroup.traverse((child) => {
        if ((child as THREE.Mesh).isMesh) {
          const m = (child as THREE.Mesh).material;
          if (m instanceof THREE.MeshStandardMaterial) {
            m.roughness = Math.max(0.38, Math.min(m.roughness, 0.72));
            applyBeerLambertUnderwaterShader(m, uwUniforms, 0.26, 0.0, 0.34);
          }
        }
      });
      spGroup.position.set(...inst.position);
      spGroup.userData = { type: 'species', instance: inst };
      scene.add(spGroup);

      speciesMeshes.push({
        group: spGroup,
        instance: inst,
        basePos: new THREE.Vector3(...inst.position),
        phase: i * 1.37,
        bodyMat,
        animParts,
        mixerHolder,
      });
    });

    // 8. Touch-Drag + Mouse-Drag 360° Look + Two-Hand Left-Thumb Dampening + Pinch-to-Zoom + Tap Raycasting
    let yaw = 0;
    let pitch = -0.05;
    let yawVel = 0;
    let pitchVel = 0;
    let isDragging = false;
    let dragMoved = false;
    let lastX = 0;
    let lastY = 0;
    let activeLookPointerId: number | null = null;
    let lookStartedLeft = false;
    const activePointers = new Set<number>();
    let lastPinchDist: number | null = null;
    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();

    // Start continuous ocean current + background bubble ambience
    audioHaptics.startUnderwaterAmbience();
    audioHaptics.updateUnderwaterAmbience(site.baseCurrentSpeedMs);

    const onPointerDown = (e: PointerEvent) => {
      activePointers.add(e.pointerId);
      if (activeLookPointerId === null) {
        activeLookPointerId = e.pointerId;
        isDragging = true;
        dragMoved = false;
        yawVel = 0;
        pitchVel = 0;
        lastX = e.clientX;
        lastY = e.clientY;
        const rect = domEl.getBoundingClientRect();
        lookStartedLeft = e.clientX - rect.left < rect.width * 0.45;
      }
    };
    const onPointerMove = (e: PointerEvent) => {
      if (document.pointerLockElement === domEl) {
        yaw -= e.movementX * 0.004;
        pitch = Math.max(-Math.PI * 0.47, Math.min(Math.PI * 0.47, pitch - e.movementY * 0.004));
        return;
      }
      if (!isDragging || e.pointerId !== activeLookPointerId) return;
      const rawDx = e.clientX - lastX;
      const rawDy = e.clientY - lastY;
      if (Math.hypot(rawDx, rawDy) > 4) dragMoved = true;
      lastX = e.clientX;
      lastY = e.clientY;
      const dx = Math.max(-28, Math.min(28, rawDx));
      const dy = Math.max(-28, Math.min(28, rawDy));
      // Reduce sensitivity on left-hand touch or two-hand simultaneous operation
      const sens = lookStartedLeft || activePointers.size >= 2 ? 0.0024 : 0.0058;
      // Inverted intuitive touch/drag camera rotation
      const dYaw = dx * sens;
      const dPitch = dy * sens;
      yaw += dYaw;
      pitch = Math.max(-Math.PI * 0.47, Math.min(Math.PI * 0.47, pitch + dPitch));
      yawVel = dYaw;
      pitchVel = dPitch;
    };
    const onTouchMovePinch = (e: TouchEvent) => {
      if (e.touches.length === 2) {
        const d = Math.hypot(
          e.touches[0].clientX - e.touches[1].clientX,
          e.touches[0].clientY - e.touches[1].clientY
        );
        if (lastPinchDist !== null) {
          camera.fov = THREE.MathUtils.clamp(camera.fov - (d - lastPinchDist) * 0.09, 38, 76);
          camera.updateProjectionMatrix();
        }
        lastPinchDist = d;
      } else {
        lastPinchDist = null;
      }
    };
    const onTouchEndPinch = () => {
      lastPinchDist = null;
    };
    renderer.domElement.addEventListener('touchmove', onTouchMovePinch, { passive: true });
    renderer.domElement.addEventListener('touchend', onTouchEndPinch, { passive: true });
    const onDblClick = () => {
      if (document.pointerLockElement === domEl) {
        document.exitPointerLock?.();
      } else {
        domEl.requestPointerLock?.();
      }
    };
    const onWheel = (e: WheelEvent) => {
      const delta = e.deltaY < 0 ? 0.35 : -0.35;
      physicsRef.current.bcdAirLiters = Math.max(0, Math.min(20, physicsRef.current.bcdAirLiters + delta));
    };
    const onPointerUp = (e: PointerEvent) => {
      activePointers.delete(e.pointerId);
      if (isDragging && e.pointerId === activeLookPointerId && !dragMoved) {
        const rect = renderer.domElement.getBoundingClientRect();
        pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
        raycaster.setFromCamera(pointerNdc, camera);
        const hits = raycaster.intersectObjects(
          speciesMeshes.map((m) => m.group),
          true
        );
        if (hits.length > 0) {
          let obj: THREE.Object3D | null = hits[0].object;
          while (obj && !obj.userData?.instance) obj = obj.parent;
          if (obj?.userData?.instance) {
            onSelectSpecies(obj.userData.instance as SpawnedSpeciesInstance);
          }
        }
      }
      if (e.pointerId === activeLookPointerId) {
        activeLookPointerId = null;
        isDragging = false;
      }
    };
    const onPointerCancel = (e: PointerEvent) => {
      activePointers.delete(e.pointerId);
      if (e.pointerId === activeLookPointerId) {
        activeLookPointerId = null;
        isDragging = false;
      }
    };

    const domEl = renderer.domElement;
    domEl.addEventListener('pointerdown', onPointerDown);
    domEl.addEventListener('dblclick', onDblClick);
    domEl.addEventListener('wheel', onWheel, { passive: true });
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerCancel);

    // High-sensitivity 360° phone gyro rotation (1.65x pitch & yaw, camera-only rotation on land)
    let lastGyroAlpha: number | null = null;
    let lastGyroBeta: number | null = null;
    const GYRO_SENSITIVITY = 1.65;
    const onDeviceOrientation = (e: DeviceOrientationEvent) => {
      if (!gyroEnabledRef.current) {
        lastGyroAlpha = null;
        lastGyroBeta = null;
        return;
      }
      if (e.alpha == null || e.beta == null) return;
      if (lastGyroAlpha !== null && lastGyroBeta !== null) {
        let dAlpha = e.alpha - lastGyroAlpha;
        while (dAlpha > 180) dAlpha -= 360;
        while (dAlpha < -180) dAlpha += 360;
        const dBeta = e.beta - lastGyroBeta;
        if (Math.abs(dAlpha) < 45 && Math.abs(dBeta) < 45) {
          yaw += THREE.MathUtils.degToRad(dAlpha * GYRO_SENSITIVITY);
          pitch = THREE.MathUtils.clamp(
            pitch + THREE.MathUtils.degToRad(dBeta * GYRO_SENSITIVITY),
            -Math.PI * 0.47,
            Math.PI * 0.47
          );
        }
      }
      lastGyroAlpha = e.alpha;
      lastGyroBeta = e.beta;
    };
    window.addEventListener('deviceorientation', onDeviceOrientation);

    const onResize = () => {
      if (!container) return;
      const w = Math.max(1, container.clientWidth);
      const h = Math.max(1, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      if (composer) {
        const pr = renderer.getPixelRatio();
        composer.setPixelRatio(pr);
        composer.setSize(w, h);
        if (fxaaPass) {
          fxaaPass.material.uniforms['resolution'].value.set(1 / (w * pr), 1 / (h * pr));
        }
      }
    };
    window.addEventListener('resize', onResize);
    const resizeObserver =
      typeof ResizeObserver !== 'undefined' ? new ResizeObserver(onResize) : null;
    resizeObserver?.observe(container);

    // 9. Animation Loop
    let rafId = 0;
    let lastBuddyReportMs = 0;
    const camDir = new THREE.Vector3();
    const toSpecies = new THREE.Vector3();
    let spawnedChunks = 0;
    const dynamicChunks: THREE.Group[] = [];
    const MAX_DYNAMIC_CHUNKS = 6;
    const chunkColors = ['#b86d58', '#c4845e', '#bfa063', '#87678c', '#4d8a88', '#6e8f70'];

    const spawnDynamicChunk = (chunkIdx: number, px: number, pz: number, headingRad: number) => {
      const chunk = new THREE.Group();
      const fwdX = Math.sin(headingRad);
      const fwdZ = -Math.cos(headingRad);
      const cx = px + fwdX * 22 + (Math.random() - 0.5) * 10;
      const cz = pz + fwdZ * 22 + (Math.random() - 0.5) * 10;
      const floorDepth = -site.maxDepthM + 2;
      const cy = floorDepth + getSeabedHeight(cx, cz, site, entryMethod);

      tryInstantiateMarineGlb('seabedRock', 4.5 + Math.random() * 2.5, { groundAtZero: true }).then((res) => {
        if (!res || cancelled) return;
        res.model.position.set(cx, cy - 0.25, cz);
        res.model.rotation.y = Math.random() * Math.PI * 2;
        chunk.add(res.model);
      });

      const moundGeo = new THREE.SphereGeometry(0.75, 8, 6);
      for (let c = 0; c < 8; c++) {
        const ang = (c / 8) * Math.PI * 2;
        const dist = 2.0 + Math.random() * 5.5;
        const mx = cx + Math.cos(ang) * dist;
        const mz = cz + Math.sin(ang) * dist;
        const my = floorDepth + getSeabedHeight(mx, mz, site, entryMethod) - 0.08;
        const mat = new THREE.MeshStandardMaterial({
          color: chunkColors[(chunkIdx + c) % chunkColors.length],
          roughness: 0.7,
        });
        const m = new THREE.Mesh(moundGeo, mat);
        m.position.set(mx, my, mz);
        m.scale.set(1.2, 0.75, 1.1);
        chunk.add(m);
      }

      scene.add(chunk);
      dynamicChunks.push(chunk);
      if (dynamicChunks.length > MAX_DYNAMIC_CHUNKS) {
        const oldest = dynamicChunks.shift();
        if (oldest) {
          oldest.traverse((obj) => {
            if ((obj as THREE.Mesh).isMesh) {
              const mesh = obj as THREE.Mesh;
              mesh.geometry?.dispose();
              if (Array.isArray(mesh.material)) mesh.material.forEach((mm) => mm.dispose());
              else mesh.material?.dispose();
            }
          });
          scene.remove(oldest);
        }
      }
    };

    // 3rd-Person Player Diver + DPV Scooter Prop + Snell's Window + Grounded Debris Pickups
    const neoprenePbr = createProceduralPbrSet('neoprene', '#1e293b', '#334155', maxAniso);
    neoprenePbr.normalMap.repeat.set(5, 5);
    neoprenePbr.roughnessMap.repeat.set(5, 5);
    const playerFinLoadUniform = { value: 0 };

    // Proposal 6: Soft seabed contact shadow decal under diver
    const contactShadowTex = createSoftParticleTexture();
    const diverContactShadow = new THREE.Mesh(
      new THREE.PlaneGeometry(2.1, 2.1),
      new THREE.MeshBasicMaterial({
        map: contactShadowTex,
        color: '#010812',
        transparent: true,
        opacity: 0.42,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      })
    );
    diverContactShadow.rotation.x = -Math.PI / 2;
    diverContactShadow.visible = false;
    scene.add(diverContactShadow);

    let playerDiverHandle: DiverInstanceHandle | null = null;
    createInlinedDiverInstance(0, 0, {
      gender: diverGender,
      suitColorHex: wetsuitColorHex,
      finColorHex,
    })
      .then((h: DiverInstanceHandle) => {
        if (cancelled) return;
        h.group.visible = false;
        enhanceDiverVisuals(h, playerFinLoadUniform, getSuitPatternPbr(wetsuitPattern, wetsuitColorHex));

        // Bone-parented shop gear attached flush to diver Spine/tank valve
        const eq = equippedGearSetRef.current;
        const gearAnchor = h.spine ?? h.group;
        if (eq.has('beacon-strobe-mini')) {
          const strobeGrp = new THREE.Group();
          const strobeCollar = new THREE.Mesh(
            new THREE.CylinderGeometry(0.024, 0.028, 0.022, 10),
            new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.45, metalness: 0.55 })
          );
          const strobeMarker = new THREE.Mesh(
            new THREE.SphereGeometry(0.026, 12, 10),
            new THREE.MeshStandardMaterial({ color: '#ef4444', emissive: '#ef4444', emissiveIntensity: 1.6, roughness: 0.18 })
          );
          strobeMarker.position.set(0, 0.024, 0);
          strobeGrp.add(strobeCollar, strobeMarker);
          strobeGrp.position.set(0, 0.22, 0.14);
          gearAnchor.add(strobeGrp);
        }
        if (eq.has('camera-tray-arms') || eq.has('dome-port-6in') || eq.has('video-light-5000')) {
          const rigGroup = new THREE.Group();
          const housing = new THREE.Mesh(
            new THREE.BoxGeometry(0.15, 0.10, 0.09),
            new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.30, metalness: 0.60 })
          );
          const port = new THREE.Mesh(
            new THREE.SphereGeometry(0.05, 14, 10),
            new THREE.MeshStandardMaterial({ color: '#0ea5e9', roughness: 0.10, metalness: 0.20 })
          );
          port.position.set(0, 0, -0.052);
          const trayBar = new THREE.Mesh(
            new THREE.BoxGeometry(0.24, 0.014, 0.028),
            new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.32, metalness: 0.80 })
          );
          trayBar.position.set(0, -0.055, 0);
          const gripMat = new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.52, metalness: 0.35 });
          const gripGeo = new THREE.CylinderGeometry(0.014, 0.014, 0.11, 10);
          const gripL = new THREE.Mesh(gripGeo, gripMat);
          gripL.position.set(-0.11, 0, 0);
          const gripR = new THREE.Mesh(gripGeo, gripMat);
          gripR.position.set(0.11, 0, 0);
          rigGroup.add(housing, port, trayBar, gripL, gripR);
          rigGroup.position.set(0, -0.14, -0.44);
          gearAnchor.add(rigGroup);
        }
        // Update 16/20 + v12.5: Exposure Suit Authentic Seals, Valves & Reflective Piping
        if (suitId === 'drysuit') {
          const dryValveMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.36, metalness: 0.56 });
          const dryChromeMat = new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.20, metalness: 0.90 });
          const latexSealMat = new THREE.MeshPhysicalMaterial({
            color: '#0f172a',
            roughness: 0.22,
            metalness: 0.04,
            clearcoat: 0.72,
            clearcoatRoughness: 0.18,
          });
          // Center chest Si-Tech inflator valve + metallic push button + short LP hose collar
          const chestValve = new THREE.Group();
          const cvBase = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.025, 0.018, 14), dryValveMat);
          cvBase.rotation.x = Math.PI / 2;
          const cvBtn = new THREE.Mesh(new THREE.CylinderGeometry(0.010, 0.011, 0.012, 12), dryChromeMat);
          cvBtn.rotation.x = Math.PI / 2;
          cvBtn.position.z = -0.010;
          chestValve.add(cvBase, cvBtn);
          chestValve.position.set(0, 0.05, -0.140);

          // Left upper-arm automatic shoulder exhaust dump valve
          const shoulderValve = new THREE.Group();
          const svBase = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.027, 0.016, 14), dryValveMat);
          svBase.rotation.z = Math.PI / 2;
          const svCap = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.015, 0.010, 12), dryChromeMat);
          svCap.rotation.z = Math.PI / 2;
          svCap.position.x = -0.010;
          shoulderValve.add(svBase, svCap);
          shoulderValve.position.set(-0.145, 0.095, -0.02);

          // Latex neck seal ring (unmistakably distinguishes drysuit from neoprene wetsuit)
          const neckSeal = new THREE.Mesh(new THREE.TorusGeometry(0.072, 0.012, 8, 18), latexSealMat);
          neckSeal.rotation.x = Math.PI / 2;
          neckSeal.position.set(0, 0.165, -0.01);

          gearAnchor.add(chestValve, shoulderValve, neckSeal);
          h.group.userData.drysuitChestValve = chestValve;
          h.group.userData.drysuitDumpValve = shoulderValve;

          // Latex wrist seals on both forearms
          if (h.armL) {
            const cuffL = new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.008, 8, 14), latexSealMat);
            cuffL.position.set(0, 0, 0.18);
            h.armL.add(cuffL);
          }
          if (h.armR) {
            const cuffR = new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.008, 8, 14), latexSealMat);
            cuffR.position.set(0, 0, 0.18);
            h.armR.add(cuffR);
          }
        } else {
          // Sleek titanium-silver reflective safety piping along wetsuit shoulders
          const pipingMat = new THREE.MeshStandardMaterial({
            color: '#e2e8f0',
            emissive: '#38bdf8',
            emissiveIntensity: 0.12,
            roughness: 0.28,
            metalness: 0.65,
          });
          [-1, 1].forEach((side) => {
            const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.010, 0.15), pipingMat);
            stripe.position.set(side * 0.135, 0.125, -0.02);
            stripe.rotation.y = side * 0.22;
            gearAnchor.add(stripe);
          });
        }
        if (eq.has('canister-light')) {
          const canisterGrp = new THREE.Group();
          const canBody = new THREE.Mesh(
            new THREE.CylinderGeometry(0.026, 0.026, 0.14, 12),
            new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.36, metalness: 0.65 })
          );
          const canCap = new THREE.Mesh(
            new THREE.CylinderGeometry(0.028, 0.028, 0.018, 12),
            new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.25, metalness: 0.85 })
          );
          canCap.position.y = 0.072;
          canisterGrp.add(canBody, canCap);
          canisterGrp.position.set(0.155, -0.09, 0.08);
          gearAnchor.add(canisterGrp);
        }
        if (eq.has('reef-hook')) {
          const reefHookMesh = new THREE.Mesh(
            new THREE.TorusGeometry(0.018, 0.0032, 6, 12, Math.PI * 1.45),
            new THREE.MeshStandardMaterial({ color: '#cbd5e1', metalness: 0.90, roughness: 0.20 })
          );
          reefHookMesh.position.set(0.145, -0.08, -0.06);
          gearAnchor.add(reefHookMesh);
        }
        if (eq.has('slate-pencil') && h.armL) {
          const diveSlate = new THREE.Mesh(
            new THREE.BoxGeometry(0.044, 0.005, 0.062),
            new THREE.MeshStandardMaterial({ color: '#f1f5f9', roughness: 0.44, metalness: 0.06 })
          );
          diveSlate.position.set(0.0, 0.024, 0.19);
          h.armL.add(diveSlate);
        }
        // 3rd-person DPV Scooter prop attached ahead of diver's outstretched hands
        const playerDpv3p = new THREE.Group();
        const dpv3pBody = new THREE.Mesh(
          new THREE.CylinderGeometry(0.085, 0.105, 0.46, 12),
          new THREE.MeshStandardMaterial({ color: '#facc15', roughness: 0.34, metalness: 0.38 })
        );
        dpv3pBody.rotation.x = Math.PI / 2;
        const dpv3pNose = new THREE.Mesh(
          new THREE.SphereGeometry(0.105, 12, 10),
          new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.38 })
        );
        dpv3pNose.position.set(0, 0, -0.23);
        const dpv3pShroud = new THREE.Mesh(
          new THREE.CylinderGeometry(0.115, 0.10, 0.12, 12, 1, true),
          new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.45, side: THREE.DoubleSide })
        );
        dpv3pShroud.rotation.x = Math.PI / 2;
        dpv3pShroud.position.set(0, 0, 0.24);
        playerDpv3p.add(dpv3pBody, dpv3pNose, dpv3pShroud);
        playerDpv3p.position.set(0, -0.14, -0.78);
        playerDpv3p.visible = false;
        h.group.add(playerDpv3p);
        h.group.userData.playerDpv3p = playerDpv3p;
        scene.add(h.group);
        playerDiverHandle = h;
      })
      .catch(() => {});

    const dpvGroup = new THREE.Group();
    const dpvBody = new THREE.Mesh(
      new THREE.CylinderGeometry(0.08, 0.1, 0.44, 12),
      new THREE.MeshStandardMaterial({ color: '#facc15', roughness: 0.35, metalness: 0.4 })
    );
    dpvBody.rotation.x = Math.PI / 2;
    const dpvNose = new THREE.Mesh(
      new THREE.SphereGeometry(0.1, 10, 10),
      new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.4 })
    );
    dpvNose.position.set(0, 0, -0.22);
    dpvGroup.add(dpvBody, dpvNose);
    dpvGroup.position.set(0, -0.34, -0.68);
    dpvGroup.visible = false;
    camera.add(dpvGroup);

    const snellMat = createSnellsWindowShaderMaterial(site.panorama.palette.surface);
    const snellDisc = new THREE.Mesh(
      new THREE.CircleGeometry(42, 48),
      snellMat
    );
    snellDisc.rotation.x = Math.PI / 2;
    snellDisc.position.y = -0.18;
    scene.add(snellDisc);

    // v4.9.0: Stormy Weather Surface Raindrop Ripples (visible when looking up underwater during stormy weather)
    const rainRippleGeo = new THREE.RingGeometry(0.18, 0.28, 20);
    const rainRipplesGroup = new THREE.Group();
    const rainRipples = Array.from({ length: 14 }, (_, idx) => {
      const mat = new THREE.MeshBasicMaterial({
        color: '#bae6fd',
        transparent: true,
        opacity: 0.42,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(rainRippleGeo, mat);
      mesh.rotation.x = Math.PI / 2;
      const ang = (idx / 14) * Math.PI * 2 + (idx % 3) * 0.4;
      const rad = 1.4 + (idx % 5) * 2.1;
      const ox = Math.cos(ang) * rad;
      const oz = Math.sin(ang) * rad;
      mesh.position.set(ox, -0.22, oz);
      rainRipplesGroup.add(mesh);
      return { mesh, mat, ox, oz, phase: idx * 0.47 };
    });
    rainRipplesGroup.visible = false;
    scene.add(rainRipplesGroup);

    const trashPickups = Array.from({ length: 5 }, (_, idx) => {
      const ang = (idx / 5) * Math.PI * 2 + 0.4;
      const dist = 12 + idx * 8;
      const tx = Math.cos(ang) * dist;
      const tz = Math.sin(ang) * dist - 8;
      const ty = -site.maxDepthM + 2 + getSeabedHeight(tx, tz, site, entryMethod) + 0.14;
      const mesh = new THREE.Mesh(
        new THREE.CylinderGeometry(0.11, 0.11, 0.34, 12),
        new THREE.MeshStandardMaterial({
          color: '#94a3b8',
          emissive: '#38bdf8',
          emissiveIntensity: 0.18,
          roughness: 0.55,
          metalness: 0.45,
        })
      );
      mesh.rotation.z = Math.PI * 0.46;
      mesh.rotation.y = idx * 1.1;
      mesh.position.set(tx, ty, tz);
      scene.add(mesh);
      return { mesh, collected: false };
    });

    const relicLabels = ['🧭 古銅羅盤', '⌚ 航海懷錶', '🔔 沈船銅鐘'];
    const relicPickups = relicLabels.map((label, idx) => {
      const ang = (idx / 3) * Math.PI * 2 + 1.1;
      const dist = 16 + idx * 9;
      const rx = Math.cos(ang) * dist;
      const rz = Math.sin(ang) * dist - 18;
      const ry = -site.maxDepthM + 2 + getSeabedHeight(rx, rz, site, entryMethod) + 0.45;
      const mesh = new THREE.Mesh(
        new THREE.TorusKnotGeometry(0.28, 0.09, 28, 6),
        new THREE.MeshStandardMaterial({
          color: '#fde047',
          emissive: '#ca8a04',
          emissiveIntensity: 0.72,
          metalness: 0.75,
          roughness: 0.25,
        })
      );
      mesh.position.set(rx, ry, rz);
      scene.add(mesh);
      return { mesh, label, collected: false };
    });

    // v4.2.0: Interactive Garden Eel Colonies & Clownfish-Anemone Symbiosis (non-subpolar reefs)
    const gardenEels: {
      mesh: THREE.Mesh;
      baseX: number;
      baseY: number;
      baseZ: number;
      height: number;
      phase: number;
      retract: number;
    }[] = [];
    const anemoneClusters: {
      center: THREE.Vector3;
      tentacles: THREE.Mesh[];
      clownfish: { group: THREE.Group; phase: number; orbitR: number; hideRatio: number }[];
    }[] = [];

    if (site.climate !== 'subpolar') {
      const eelFloorBase = -site.maxDepthM + 2;
      const eelGeo = new THREE.CylinderGeometry(0.016, 0.024, 0.72, 6, 4);
      eelGeo.translate(0, 0.36, 0);
      const eelMat = new THREE.MeshStandardMaterial({
        color: '#d6d3d1',
        emissive: '#334155',
        emissiveIntensity: 0.08,
        roughness: 0.72,
      });
      applyBeerLambertUnderwaterShader(eelMat, uwUniforms, 0.25);

      const eelColonyCenters: [number, number][] = [
        [9.5, -8.5],
        [-10.5, -12.0],
      ];
      eelColonyCenters.forEach(([cx, cz], colIdx) => {
        for (let e = 0; e < 12; e++) {
          const ang = (e / 12) * Math.PI * 2 + colIdx * 0.7;
          const dist = 0.55 + (e % 4) * 0.52;
          const ex = cx + Math.cos(ang) * dist;
          const ez = cz + Math.sin(ang) * dist;
          const ey = eelFloorBase + getSeabedHeight(ex, ez, site, entryMethod) - 0.04;
          const mesh = new THREE.Mesh(eelGeo, eelMat);
          const hScale = 0.78 + (e % 5) * 0.11;
          mesh.scale.set(1, hScale, 1);
          mesh.position.set(ex, ey, ez);
          envGroup.add(mesh);
          gardenEels.push({
            mesh,
            baseX: ex,
            baseY: ey,
            baseZ: ez,
            height: 0.72 * hScale,
            phase: e * 0.63 + colIdx * 2.1,
            retract: 0,
          });
        }
      });

      // Symbiotic Sea Anemones + Clownfish pairs
      const anemoneBaseGeo = new THREE.SphereGeometry(0.46, 12, 8);
      anemoneBaseGeo.scale(1.2, 0.45, 1.2);
      const anemoneBaseMat = new THREE.MeshStandardMaterial({
        color: '#9f4a54',
        roughness: 0.78,
      });
      applyBeerLambertUnderwaterShader(anemoneBaseMat, uwUniforms, 0.22);

      const tentacleGeo = new THREE.ConeGeometry(0.036, 0.36, 6);
      tentacleGeo.translate(0, 0.18, 0);
      const tentacleMat = new THREE.MeshStandardMaterial({
        color: '#d89b78',
        emissive: '#7c2d12',
        emissiveIntensity: 0.14,
        roughness: 0.62,
      });
      applyBeerLambertUnderwaterShader(tentacleMat, uwUniforms, 0.24);

      const clownBodyGeo = new THREE.SphereGeometry(0.085, 10, 8);
      clownBodyGeo.scale(1.55, 0.92, 0.55);
      const clownBodyMat = new THREE.MeshStandardMaterial({
        color: '#ea580c',
        emissive: '#9a3412',
        emissiveIntensity: 0.16,
        roughness: 0.48,
      });
      const clownStripeGeo = new THREE.CylinderGeometry(0.068, 0.068, 0.035, 8);
      clownStripeGeo.rotateZ(Math.PI / 2);
      const clownStripeMat = new THREE.MeshStandardMaterial({
        color: '#f8fafc',
        roughness: 0.5,
      });

      const anemoneSpots: [number, number][] = [
        [5.2, -6.4],
        [-6.4, -9.2],
      ];
      anemoneSpots.forEach(([ax, az], aIdx) => {
        const ay = eelFloorBase + getSeabedHeight(ax, az, site, entryMethod) - 0.06;
        const clusterGrp = new THREE.Group();
        clusterGrp.position.set(ax, ay, az);
        const baseMesh = new THREE.Mesh(anemoneBaseGeo, anemoneBaseMat);
        clusterGrp.add(baseMesh);

        const tentacles: THREE.Mesh[] = [];
        for (let k = 0; k < 14; k++) {
          const tAng = (k / 14) * Math.PI * 2;
          const tRad = 0.1 + (k % 3) * 0.14;
          const tm = new THREE.Mesh(tentacleGeo, tentacleMat);
          tm.position.set(Math.cos(tAng) * tRad, 0.12, Math.sin(tAng) * tRad);
          tm.rotation.set(Math.sin(tAng) * 0.35, 0, -Math.cos(tAng) * 0.35);
          clusterGrp.add(tm);
          tentacles.push(tm);
        }

        const clownfish: { group: THREE.Group; phase: number; orbitR: number; hideRatio: number }[] = [];
        for (let c = 0; c < 3; c++) {
          const cf = new THREE.Group();
          const body = new THREE.Mesh(clownBodyGeo, clownBodyMat);
          const stripe = new THREE.Mesh(clownStripeGeo, clownStripeMat);
          cf.add(body, stripe);
          cf.scale.setScalar(0.85 + c * 0.16);
          clusterGrp.add(cf);
          clownfish.push({
            group: cf,
            phase: c * 2.1 + aIdx * 1.4,
            orbitR: 0.36 + c * 0.14,
            hideRatio: 0,
          });
        }

        envGroup.add(clusterGrp);
        anemoneClusters.push({
          center: new THREE.Vector3(ax, ay, az),
          tentacles,
          clownfish,
        });
      });
    }

    let prevDiverPosX = physicsRef.current.posX;
    let prevDiverPosZ = physicsRef.current.posZ;
    let prevDiverDepth = physicsRef.current.depthM;
    let prevAnimMs = performance.now();
    let smoothedDiverSpeedMs = 0;

    // P2: Lightweight inline Web Worker for off-thread fish-school orbit phase computation
    let fishWorker: Worker | null = null;
    let workerOrbitOffsets: Float32Array | null = null;
    try {
      const wCode = `self.onmessage = function(e) {
        const t = e.data.t, count = e.data.count;
        const out = new Float32Array(count * 2);
        for (let i = 0; i < count; i++) {
          out[i * 2] = Math.cos(t * 0.22 + i * 0.7) * 1.4;
          out[i * 2 + 1] = Math.sin(t * 0.22 + i * 0.7) * 1.4;
        }
        self.postMessage(out, [out.buffer]);
      };`;
      const blob = new Blob([wCode], { type: 'application/javascript' });
      fishWorker = new Worker(URL.createObjectURL(blob));
      fishWorker.onmessage = (ev) => {
        workerOrbitOffsets = ev.data as Float32Array;
      };
    } catch {
      fishWorker = null;
    }

    // Rescue Diver Stationary Unconscious Victim + Beacon Ring (visible only in Rescue Mode)
    const rescueGroup = new THREE.Group();
    const rescueBeacon = new THREE.Mesh(
      new THREE.TorusGeometry(1.1, 0.12, 8, 24),
      new THREE.MeshBasicMaterial({ color: '#fb923c', transparent: true, opacity: 0.85 })
    );
    rescueBeacon.rotation.x = Math.PI / 2;
    rescueGroup.add(rescueBeacon);
    rescueGroup.visible = false;
    scene.add(rescueGroup);

    createInlinedDiverInstance(99, 0)
      .then((victimHandle: DiverInstanceHandle) => {
        if (cancelled) return;
        // Motionless horizontal unconscious diver resting near seabed
        victimHandle.group.rotation.z = Math.PI * 0.15;
        victimHandle.group.position.set(0, 0.35, 0);
        rescueGroup.add(victimHandle.group);
      })
      .catch(() => {});

    // Remote Multiplayer Friends (Firebase RTDB peers, smooth Lerp + Frog/Flutter sync)
    const remoteMap = new Map<
      string,
      {
        handle: DiverInstanceHandle;
        labelTex: THREE.CanvasTexture;
        labelMat: THREE.SpriteMaterial;
        targetPos: THREE.Vector3;
        targetYaw: number;
        currentYaw: number;
        kickStyle: 'frog' | 'flutter';
        phase: number;
        finLoadU: { value: number };
      }
    >();
    const spawningRemoteIds = new Set<string>();

    const makeNameTag = (name: string) => {
      const c = document.createElement('canvas');
      c.width = 256;
      c.height = 64;
      const cx = c.getContext('2d')!;
      cx.fillStyle = 'rgba(2, 16, 28, 0.78)';
      cx.fillRect(8, 10, 240, 44);
      cx.strokeStyle = '#38bdf8';
      cx.lineWidth = 3;
      cx.strokeRect(8, 10, 240, 44);
      cx.fillStyle = '#e0f2fe';
      cx.font = 'bold 24px sans-serif';
      cx.textAlign = 'center';
      cx.textBaseline = 'middle';
      cx.fillText(name.slice(0, 14), 128, 32);
      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
      const sp = new THREE.Sprite(mat);
      sp.position.set(0, 1.35, 0);
      sp.scale.set(2.0, 0.5, 1);
      return { tex, mat, sp };
    };

    let dynFrameCount = 0;
    let dynWindowStart = performance.now();
    let currentPixelRatio = Math.min(window.devicePixelRatio, batterySaver ? 1.0 : qCfg.maxPixelRatio);
    let lastBatteryRenderMs = 0;
    let shaderPrecompileDone = false;
    let autoHighlightCount = 0;
    let lastHighlightAtSec = -15;
    let pendingHighlightLabel: string | null = null;

    const _regWorldPos = new THREE.Vector3();
    const playerDiverFillLight = new THREE.PointLight('#cfeffd', 0, 7.2, 1.35);
    const playerDiverRimLight = new THREE.PointLight('#38bdf8', 0, 6.2, 1.5);
    const playerDiverBounceLight = new THREE.PointLight('#dfd0b4', 0, 5.2, 1.6);
    scene.add(playerDiverFillLight);
    scene.add(playerDiverRimLight);
    scene.add(playerDiverBounceLight);

    // Circling 14-Shark Vortex for iconic shark sites (Update 4/20)
    const isHammerheadVortex = /mikomoto|palau-blue-corner|yonaguni|galapagos|cocos|hammerhead|鎚頭鯊|雙髻鯊/i.test(
      `${site.id} ${site.name}`
    );
    const isHoundsharkSwarm =
      !isHammerheadVortex &&
      /tateyama|shark-scramble|皺唇鯊|鯊魚風暴|shark/i.test(`${site.id} ${site.name}`);
    const sharkVortexItems: {
      group: THREE.Group;
      angle: number;
      radius: number;
      yOffset: number;
      speed: number;
      phase: number;
    }[] = [];
    const vortexCenterY =
      site.id === 'tateyama-shark-scramble'
        ? -site.maxDepthM + 2 + getSeabedHeight(0, -14, site, entryMethod) + 2.5
        : -10;
    const vortexCenterZ = site.id === 'tateyama-shark-scramble' ? -14 : -18;
    if (isHammerheadVortex || isHoundsharkSwarm) {
      const sCount = 14;
      const glbSlot: MarineGlbKey = isHammerheadVortex ? 'hammerheadShark' : 'reefShark';
      const fallbackMat = new THREE.MeshStandardMaterial({
        color: isHammerheadVortex ? '#64748b' : '#6b7280',
        roughness: 0.45,
        metalness: 0.12,
      });
      for (let i = 0; i < sCount; i++) {
        const sGrp = new THREE.Group();
        const sizeM = isHammerheadVortex ? 2.4 + (i % 4) * 0.16 : 1.25 + (i % 4) * 0.11;
        // Clean shark fallback silhouette while GLB loads
        const body = new THREE.Mesh(new THREE.SphereGeometry(sizeM * 0.25, 10, 8), fallbackMat);
        body.scale.set(2.1, 0.55, 0.52);
        const dorsal = new THREE.Mesh(new THREE.ConeGeometry(sizeM * 0.08, sizeM * 0.26, 4), fallbackMat);
        dorsal.position.set(0, sizeM * 0.16, 0);
        sGrp.add(body, dorsal);
        scene.add(sGrp);
        tryInstantiateMarineGlb(glbSlot, sizeM).then((loaded) => {
          if (!loaded || cancelled) return;
          sGrp.clear();
          sGrp.add(loaded.model);
        });
        sharkVortexItems.push({
          group: sGrp,
          angle: (i / sCount) * Math.PI * 2,
          radius: 7.5 + (i % 4) * 2.4,
          yOffset: ((i % 5) - 2) * 1.1,
          speed: (isHammerheadVortex ? 0.34 : 0.42) + (i % 3) * 0.05,
          phase: i * 0.65,
        });
      }
    }

    const animate = (nowMs: number) => {
      rafId = requestAnimationFrame(animate);
      if (!shaderPrecompileDone) {
        shaderPrecompileDone = true;
        try {
          renderer.compile(scene, camera);
        } catch {
          // ignore if shader precompile unsupported
        }
      }
      if (batterySaver && nowMs - lastBatteryRenderMs < 32) {
        return; // Cap at ~30fps in Battery Saver mode
      }
      lastBatteryRenderMs = nowMs;

      // P5: Shadow map update throttling & Item 47 periodic renderList cleanup
      if (renderer.shadowMap.enabled && dynFrameCount % 2 === 0) {
        renderer.shadowMap.needsUpdate = true;
      }
      if (dynFrameCount % 600 === 0 && dynFrameCount > 0) {
        renderer.renderLists.dispose();
      }
      if (fishWorker && dynFrameCount % 4 === 0) {
        fishWorker.postMessage({ t: nowMs * 0.001, count: 16 });
      }
      if (workerOrbitOffsets && angelShafts.length > 0) {
        angelShafts[0].mesh.position.y = -11 + (workerOrbitOffsets[0] || 0) * 0.05;
      }

      // Dynamic Resolution Scaling (14.1): monitor FPS every 2s
      dynFrameCount++;
      if (!batterySaver && nowMs - dynWindowStart > 2000) {
        const fps = (dynFrameCount * 1000) / (nowMs - dynWindowStart);
        dynFrameCount = 0;
        dynWindowStart = nowMs;
        if (fps < 34 && currentPixelRatio > 1.0) {
          currentPixelRatio = 1.0;
          renderer.setPixelRatio(1.0);
          if (composer && container) {
            const cw = Math.max(1, container.clientWidth);
            const ch = Math.max(1, container.clientHeight);
            composer.setPixelRatio(1.0);
            composer.setSize(cw, ch);
            if (fxaaPass) fxaaPass.material.uniforms['resolution'].value.set(1 / cw, 1 / ch);
          }
        } else if (fps > 52 && currentPixelRatio < Math.min(window.devicePixelRatio, qCfg.maxPixelRatio)) {
          currentPixelRatio = Math.min(window.devicePixelRatio, qCfg.maxPixelRatio);
          renderer.setPixelRatio(currentPixelRatio);
          if (composer && container) {
            const cw = Math.max(1, container.clientWidth);
            const ch = Math.max(1, container.clientHeight);
            composer.setPixelRatio(currentPixelRatio);
            composer.setSize(cw, ch);
            if (fxaaPass) {
              fxaaPass.material.uniforms['resolution'].value.set(
                1 / (cw * currentPixelRatio),
                1 / (ch * currentPixelRatio)
              );
            }
          }
        }
      }
      const t = nowMs * 0.001;
      const dtAnim = Math.max(0.008, Math.min(0.1, (nowMs - prevAnimMs) * 0.001));
      prevAnimMs = nowMs;
      const phys = physicsRef.current;
      const ctrl = controlsRef.current;

      // Track instantaneous 3D diver approach speed for Boids & shy reef fauna
      const rawSpeedMs =
        Math.hypot(
          phys.posX - prevDiverPosX,
          phys.depthM - prevDiverDepth,
          phys.posZ - prevDiverPosZ
        ) / dtAnim;
      smoothedDiverSpeedMs += (Math.min(8.0, rawSpeedMs) - smoothedDiverSpeedMs) * 0.15;
      prevDiverPosX = phys.posX;
      prevDiverPosZ = phys.posZ;
      prevDiverDepth = phys.depthM;

      if (gpsTurnDeltaRef.current !== 0) {
        yaw -= gpsTurnDeltaRef.current;
        gpsTurnDeltaRef.current = 0;
      }

      if (gpsChunkCountRef.current > spawnedChunks) {
        spawnedChunks = gpsChunkCountRef.current;
        spawnDynamicChunk(spawnedChunks, phys.posX, phys.posZ, -yaw);
      }

      if (rescueBeaconRef.current) {
        rescueGroup.visible = true;
        rescueGroup.position.set(
          rescueBeaconRef.current[0],
          rescueBeaconRef.current[1],
          rescueBeaconRef.current[2]
        );
        rescueBeacon.position.y = 0.8 + Math.sin(t * 2.5) * 0.15;
        rescueBeacon.scale.setScalar(1 + 0.14 * Math.sin(t * 3.5));
      } else {
        rescueGroup.visible = false;
      }

      if (!isDragging && (Math.abs(yawVel) > 0.0002 || Math.abs(pitchVel) > 0.0002)) {
        yaw += yawVel;
        pitch = Math.max(-Math.PI * 0.47, Math.min(Math.PI * 0.47, pitch + pitchVel));
        yawVel *= 0.88;
        pitchVel *= 0.88;
      }
      if (ctrl.turnLeft) yaw += 0.024 * (equippedGearBonusesRef.current.turnRateMult || 1.0);
      if (ctrl.turnRight) yaw -= 0.024 * (equippedGearBonusesRef.current.turnRateMult || 1.0);

      // Subtle breathing vertical oscillation while hovering (inhale rises, exhale settles)
      const hoverFactor = Math.abs(phys.verticalVelocityMs) < 0.4 ? 0.14 : 0.05;
      const breathBobY = Math.sin(phys.breathPhaseRad) * hoverFactor;

      let currentDiverY = -phys.depthM + breathBobY;
      if (thirdPersonRef.current && playerDiverHandle) {
        playerDiverHandle.group.visible = true;
        // 1s Entry Cutscene offset (boat giant stride / shore wade-in)
        const entryT = Math.min(1, phys.elapsedSeconds / 1.0);
        const entryDropY = entryMethod === 'boat' && entryT < 1 ? (1 - entryT) * 1.8 : 0;
        currentDiverY = -phys.depthM + breathBobY + entryDropY;
        playerDiverHandle.group.position.set(phys.posX, currentDiverY, phys.posZ);
        // Align 3rd-person diver facing forward along camera travel direction
        playerDiverHandle.group.rotation.y = yaw;
        // v4.2.0: Realistic horizontal Trim silhouette — dynamic glide pitch + breathing micro-trim
        const horizSpeedEst = ctrl.moveForward || ctrl.moveBackward ? (ctrl.dpvEnabled ? 2.4 : 1.15) : 0.35;
        const glidePitch = THREE.MathUtils.clamp(
          Math.atan2(-phys.verticalVelocityMs * 0.65, horizSpeedEst),
          -0.34,
          0.34
        );
        const breathTrimMicro = Math.sin(phys.breathPhaseRad) * 0.042;
        const targetSurfPitch =
          phys.depthM <= 1.3
            ? Math.PI / 2
            : trimTiltRef.current * 0.48 + glidePitch + breathTrimMicro;
        playerDiverHandle.group.rotation.x += (targetSurfPitch - playerDiverHandle.group.rotation.x) * 0.12;
        // Smooth banking roll when turning left/right + subtle fin-stroke hip sway
        const targetBank = ctrl.turnLeft ? 0.26 : ctrl.turnRight ? -0.26 : 0;
        bankRoll += (targetBank - bankRoll) * 0.15;
        const finHipSway =
          (ctrl.moveForward || ctrl.moveBackward) && ctrl.kickStyle === 'flutter'
            ? Math.sin(t * 7.5) * 0.045
            : 0;
        playerDiverHandle.group.rotation.z = trimTiltRef.current * 0.34 + bankRoll + finHipSway;

        // v7.8.0: Full Biomechanical GUE/PADI 4-Phase Frog Kick + Back-Kick + DPV Tow + Gender Nuance + Camera Hold
        const hasCamRig =
          equippedGearSetRef.current.has('camera-tray-arms') ||
          equippedGearSetRef.current.has('dome-port-6in') ||
          equippedGearSetRef.current.has('video-light-5000');
        const activeSig = activeSignalRef?.current ?? null;
        const activeSignalAgeSec = activeSig ? (performance.now() - activeSig.atMs) / 1000 : 99;
        const eqAgeSec =
          lastEqualizeAtMsRef && lastEqualizeAtMsRef.current > 0
            ? (performance.now() - lastEqualizeAtMsRef.current) / 1000
            : 99;
        const animTel = animateDiverBiomechanics(playerDiverHandle, {
          t,
          phaseOffset: 0,
          kickStyle: ctrl.kickStyle,
          isMoving: ctrl.moveForward || ctrl.moveBackward,
          isReversing: ctrl.moveBackward && !ctrl.moveForward,
          breathPhaseRad: phys.breathPhaseRad,
          flashlightOn: ctrl.flashlightMode !== 'off',
          turnDir: ctrl.turnLeft ? 1 : ctrl.turnRight ? -1 : 0,
          drysuitLegGasHigh: trimTiltRef.current > 0.75,
          lookPitchRad: pitch,
          verticalVelocityMs: phys.verticalVelocityMs,
          dpvEnabled: ctrl.dpvEnabled,
          gender: diverGender,
          hasCameraRig: hasCamRig,
          currentAlongHeadingMs: phys.effectiveCurrentAlongHeadingMs,
          isExhaling: phys.isExhaling,
          buoyancyState: phys.buoyancyState,
          depthM: phys.depthM,
          inLowVis: phys.lowVisibilityActive || phys.isNightDive,
          tankPressureBar: phys.tankPressureBar,
          allowComputerGlance: true,
          activeSignalId: activeSig?.id ?? null,
          activeSignalAgeSec,
          isAdjustingBcd:
            ctrl.bcdInflate || ctrl.bcdDeflate || (suitId === 'drysuit' && (ctrl.drysuitInflate || ctrl.drysuitDeflate)),
          equalizeAgeSec: eqAgeSec,
        });
        // Update 13/20: Live Donut Wing Bladder inflation volume scaled smoothly by bcdAirLiters
        const pWingBladder = playerDiverHandle.group.userData.wingBladderMesh as THREE.Mesh | undefined;
        if (pWingBladder) {
          const bcdRatio = THREE.MathUtils.clamp(phys.bcdAirLiters / Math.max(1, phys.bcdMaxLiters), 0, 1);
          const targetWingZ = 0.38 + bcdRatio * 0.40;
          pWingBladder.scale.z += (targetWingZ - pWingBladder.scale.z) * 0.12;
        }
        const pTorchLens = playerDiverHandle.group.userData.torchLensMat as THREE.MeshStandardMaterial | undefined;
        if (pTorchLens) {
          pTorchLens.emissiveIntensity = ctrl.flashlightMode === 'high' ? 2.6 : ctrl.flashlightMode === 'low' ? 1.35 : 0.08;
        }
        // Update 10/20: Live 3P SPG dial emissive color & OLED wrist computer brightness
        const pSpgDial = playerDiverHandle.group.userData.spgDialMat as THREE.MeshStandardMaterial | undefined;
        if (pSpgDial) {
          if (phys.tankPressureBar < 50) {
            pSpgDial.emissive.set('#ef4444');
            pSpgDial.emissiveIntensity = 0.95 + 0.55 * Math.sin(t * 7.0);
          } else if (phys.tankPressureBar <= 100) {
            pSpgDial.emissive.set('#fbbf24');
            pSpgDial.emissiveIntensity = 0.75;
          } else {
            pSpgDial.emissive.set('#38bdf8');
            pSpgDial.emissiveIntensity = phys.isNightDive || phys.lowVisibilityActive ? 0.78 : 0.34;
          }
        }
        const pCompFace = playerDiverHandle.group.userData.compFaceMat as THREE.MeshStandardMaterial | undefined;
        if (pCompFace) {
          pCompFace.emissiveIntensity = phys.isNightDive || phys.lowVisibilityActive ? 1.45 : 0.86;
        }
        const pDpv3p = playerDiverHandle.group.userData.playerDpv3p as THREE.Group | undefined;
        if (pDpv3p) pDpv3p.visible = ctrl.dpvEnabled && phys.dpvBattery > 0;
        // DPV propeller-wash micro-bubble stream flowing back along diver's flanks
        if (ctrl.dpvEnabled && phys.dpvBattery > 0 && Math.random() < 0.35) {
          const pw = exhaleBubbles[exhaleCursor % exhaleCount];
          exhaleCursor++;
          pw.life = 0.52;
          pw.mesh.visible = true;
          const sideOff = (Math.random() - 0.5) * 0.36;
          pw.mesh.position.set(
            phys.posX - Math.sin(yaw) * 0.52 + Math.cos(yaw) * sideOff,
            currentDiverY - 0.14 + (Math.random() - 0.5) * 0.14,
            phys.posZ - Math.cos(yaw) * 0.52 - Math.sin(yaw) * sideOff
          );
          pw.vx = Math.sin(yaw) * 0.028 + (Math.random() - 0.5) * 0.012;
          pw.vy = 0.010 + Math.random() * 0.012;
          pw.vz = Math.cos(yaw) * 0.028 + (Math.random() - 0.5) * 0.012;
        }
        playerFinLoadUniform.value = animTel.finFlexLoad;
        playerDiverHandle.group.rotation.x += animTel.bodyPitchOffsetRad * 0.25;
        playerDiverHandle.group.rotation.z += animTel.pelvicRollRad;
        // Apply living hydrodynamic forward/reverse surge pulse on each kick
        playerDiverHandle.group.position.x -= Math.sin(yaw) * animTel.surgeOffsetZ;
        playerDiverHandle.group.position.z -= Math.cos(yaw) * animTel.surgeOffsetZ;

        // Fin-tip hydrodynamic micro-vortex shimmer bubbles (flips forward on GUE Back-Kick!)
        if (animTel.isPowerStroke && playerDiverHandle.finL && playerDiverHandle.finR && Math.random() < 0.36) {
          const finNode = exhaleCursor % 2 === 0 ? playerDiverHandle.finL : playerDiverHandle.finR;
          finNode.getWorldPosition(_regWorldPos);
          const vb = exhaleBubbles[exhaleCursor % exhaleCount];
          exhaleCursor++;
          vb.life = 0.58;
          vb.mesh.visible = true;
          vb.mesh.position.set(
            _regWorldPos.x + (Math.random() - 0.5) * 0.10,
            _regWorldPos.y + (Math.random() - 0.5) * 0.08,
            _regWorldPos.z + (Math.random() - 0.5) * 0.10
          );
          const vDir = animTel.reverseSurge ? -1 : 1;
          vb.vx = Math.sin(yaw) * 0.018 * vDir + (Math.random() - 0.5) * 0.012;
          vb.vy = 0.014 + Math.random() * 0.012;
          vb.vz = Math.cos(yaw) * 0.018 * vDir + (Math.random() - 0.5) * 0.012;
        }

        // Emit balanced left/right regulator whisker exhaust bubbles straight from 3P diver's 2nd-stage regulator
        if (playerDiverHandle.regMouth && Math.sin(phys.breathPhaseRad) < -0.35 && Math.random() < 0.38) {
          playerDiverHandle.regMouth.getWorldPosition(_regWorldPos);
          const whiskerSide = exhaleCursor % 2 === 0 ? -0.07 : 0.07;
          const bb = exhaleBubbles[exhaleCursor % exhaleCount];
          exhaleCursor++;
          bb.life = 1.0;
          bb.mesh.visible = true;
          bb.mesh.position.set(
            _regWorldPos.x + Math.cos(yaw) * whiskerSide + (Math.random() - 0.5) * 0.04,
            _regWorldPos.y + 0.03,
            _regWorldPos.z - Math.sin(yaw) * whiskerSide + (Math.random() - 0.5) * 0.04
          );
          bb.vx = Math.cos(yaw) * whiskerSide * 0.08 + (Math.random() - 0.5) * 0.008;
          bb.vy = 0.036 + Math.random() * 0.022;
          bb.vz = -Math.sin(yaw) * whiskerSide * 0.08 + (Math.random() - 0.5) * 0.008;
        }

        // Update 20/20 + v12.5: Exact LPI Inflator Mouthpiece / Drysuit Chest & Shoulder Dump Bubble Trail
        const isDrysuitInflating = suitId === 'drysuit' && ctrl.drysuitInflate;
        const isDrysuitDeflating = suitId === 'drysuit' && ctrl.drysuitDeflate;
        if (suitId === 'drysuit') {
          if (isDrysuitInflating && playerDiverHandle.armR) {
            playerDiverHandle.armR.rotation.x += (-0.52 - playerDiverHandle.armR.rotation.x) * 0.18;
            playerDiverHandle.armR.rotation.z += (0.45 - playerDiverHandle.armR.rotation.z) * 0.18;
          }
          if (isDrysuitDeflating && playerDiverHandle.armL) {
            playerDiverHandle.armL.rotation.x += (-0.38 - playerDiverHandle.armL.rotation.x) * 0.18;
            playerDiverHandle.armL.rotation.z += (-0.36 - playerDiverHandle.armL.rotation.z) * 0.18;
          }
        }
        if (isDrysuitInflating && Math.random() < 0.28) {
          const cvNode = playerDiverHandle.group.userData.drysuitChestValve as THREE.Object3D | undefined;
          if (cvNode) {
            const cb = exhaleBubbles[exhaleCursor % exhaleCount];
            exhaleCursor++;
            cb.life = 0.48;
            cb.mesh.visible = true;
            cvNode.getWorldPosition(_regWorldPos);
            cb.mesh.position.set(_regWorldPos.x + (Math.random() - 0.5) * 0.03, _regWorldPos.y + 0.02, _regWorldPos.z + (Math.random() - 0.5) * 0.03);
            cb.vx = (Math.random() - 0.5) * 0.01;
            cb.vy = 0.034 + Math.random() * 0.018;
            cb.vz = (Math.random() - 0.5) * 0.01;
          }
        }
        const isVentingAir = ctrl.bcdDeflate || isDrysuitDeflating;
        if ((isVentingAir || phys.verticalVelocityMs < -0.35) && Math.random() < (isVentingAir ? 0.45 : 0.22)) {
          const dv = exhaleBubbles[exhaleCursor % exhaleCount];
          exhaleCursor++;
          dv.life = 0.62;
          dv.mesh.visible = true;
          const lpiNode = (
            isDrysuitDeflating
              ? playerDiverHandle.group.userData.drysuitDumpValve
              : playerDiverHandle.group.userData.lpiHeadNode
          ) as THREE.Object3D | undefined;
          if (lpiNode) {
            lpiNode.getWorldPosition(_regWorldPos);
            dv.mesh.position.set(
              _regWorldPos.x + (Math.random() - 0.5) * 0.04,
              _regWorldPos.y + 0.02,
              _regWorldPos.z + (Math.random() - 0.5) * 0.04
            );
          } else {
            const dumpX = -Math.cos(yaw) * 0.20 - Math.sin(yaw) * 0.06;
            const dumpZ = Math.sin(yaw) * 0.20 - Math.cos(yaw) * 0.06;
            dv.mesh.position.set(
              phys.posX + dumpX + (Math.random() - 0.5) * 0.05,
              currentDiverY + 0.19,
              phys.posZ + dumpZ + (Math.random() - 0.5) * 0.05
            );
          }
          dv.vx = -Math.cos(yaw) * 0.012 + (Math.random() - 0.5) * 0.008;
          dv.vy = 0.032 + Math.random() * 0.020;
          dv.vz = Math.sin(yaw) * 0.012 + (Math.random() - 0.5) * 0.008;
        }

        // Subtle valve/seam micro-bubble detachment when ascending or banking turns
        if ((phys.verticalVelocityMs < -0.25 || ctrl.turnLeft || ctrl.turnRight) && Math.random() < 0.14) {
          const mb = exhaleBubbles[exhaleCursor % exhaleCount];
          exhaleCursor++;
          mb.life = 0.48;
          mb.mesh.visible = true;
          mb.mesh.position.set(
            phys.posX + (Math.random() - 0.5) * 0.24,
            currentDiverY + 0.22,
            phys.posZ + Math.cos(yaw) * 0.22 + (Math.random() - 0.5) * 0.18
          );
          mb.vx = (Math.random() - 0.5) * 0.008;
          mb.vy = 0.022 + Math.random() * 0.016;
          mb.vz = (Math.random() - 0.5) * 0.008;
        }

        // Cycle 3 (v12.1.0): Documentary-grade zero-GC depth-adaptive 3-point underwater lighting
        const depthFrac = THREE.MathUtils.clamp(phys.depthM / 30, 0, 1);
        if (depthFrac < 0.5) {
          playerDiverFillLight.color.copy(_shallowFillCol).lerp(_midFillCol, depthFrac * 2);
          playerDiverRimLight.color.copy(_shallowRimCol).lerp(_midRimCol, depthFrac * 2);
        } else {
          playerDiverFillLight.color.copy(_midFillCol).lerp(_deepFillCol, (depthFrac - 0.5) * 2);
          playerDiverRimLight.color.copy(_midRimCol).lerp(_deepRimCol, (depthFrac - 0.5) * 2);
        }
        const diverCausticShimmer = 0.94 + 0.12 * Math.sin(t * 2.1) + 0.06 * Math.cos(t * 3.3);
        playerDiverFillLight.intensity = phys.isNightDive ? 1.15 : 2.65 * Math.max(0.42, phys.ambientLight) * diverCausticShimmer;
        playerDiverFillLight.position.set(
          phys.posX + Math.sin(yaw + 0.55) * 1.55,
          currentDiverY + 1.55,
          phys.posZ + Math.cos(yaw + 0.55) * 1.55
        );
        playerDiverRimLight.intensity = phys.isNightDive ? 0.85 : 1.90 * Math.max(0.38, phys.ambientLight) * diverCausticShimmer;
        playerDiverRimLight.position.set(
          phys.posX - Math.sin(yaw) * 1.95,
          currentDiverY + 0.95,
          phys.posZ - Math.cos(yaw) * 1.95
        );
        const sbY = -site.maxDepthM + 2 + getSeabedHeight(phys.posX, phys.posZ, site, entryMethod);
        const sbClear = Math.max(0, currentDiverY - sbY);
        playerDiverBounceLight.intensity =
          phys.isNightDive || sbClear > 5.5 ? 0 : (1 - sbClear / 5.5) * 1.35 * Math.max(0.38, phys.ambientLight);
        playerDiverBounceLight.position.set(phys.posX, currentDiverY - 1.15, phys.posZ);

        // Smooth documentary 3P camera orbit framing (3.32m close hover -> 3.68m DPV sprint)
        const targetOrbit = ctrl.dpvEnabled && phys.dpvBattery > 0 ? 3.68 : ctrl.moveForward || ctrl.moveBackward ? 3.48 : 3.32;
        orbitDistSmooth += (targetOrbit - orbitDistSmooth) * 0.06;
        const elev = THREE.MathUtils.clamp(0.38 - pitch * 0.72, 0.08, 1.15);
        const camY = phys.depthM <= 0.35
          ? Math.min(0.28, currentDiverY + 0.28)
          : Math.min(-0.45, currentDiverY + Math.sin(elev) * orbitDistSmooth);
        const horizDist = Math.cos(elev) * orbitDistSmooth;
        camera.position.set(
          phys.posX + Math.sin(yaw) * horizDist,
          camY,
          phys.posZ + Math.cos(yaw) * horizDist
        );
        camera.lookAt(phys.posX, currentDiverY, phys.posZ);
      } else {
        playerDiverFillLight.intensity = 0;
        playerDiverRimLight.intensity = 0;
        playerDiverBounceLight.intensity = 0;
        if (playerDiverHandle) playerDiverHandle.group.visible = false;
        const surfEyeY = phys.depthM <= 0.35 ? 0.28 - phys.depthM * 0.4 : -phys.depthM + breathBobY;
        camera.position.set(phys.posX, Math.min(0.28, surfEyeY), phys.posZ);
      }
      dpvGroup.visible = !thirdPersonRef.current && ctrl.dpvEnabled && phys.dpvBattery > 0;
      snellDisc.position.set(phys.posX, -0.18, phys.posZ);
      snellDisc.visible = !phys.isNightDive && phys.depthM < 28;
      const snellScale = Math.max(0.65, Math.min(2.2, 0.72 + phys.depthM * 0.075));
      snellDisc.scale.setScalar(snellScale);
      snellMat.uniforms.uTime.value = t;
      snellMat.uniforms.uAmbientLight.value = phys.ambientLight;
      // v4.9.0: Animate Stormy Surface Raindrop Ripples & subtle distant lightning sky pulse
      const isStormy = weatherRef.current === 'stormy';
      if (isStormy && phys.depthM < 15) {
        rainRipplesGroup.visible = true;
        rainRipplesGroup.position.set(phys.posX, 0, phys.posZ);
        for (let r = 0; r < rainRipples.length; r++) {
          const rp = rainRipples[r];
          const life = (t * 0.95 + rp.phase) % 1.0;
          rp.mesh.scale.setScalar(0.35 + life * 2.6);
          rp.mat.opacity = (1 - life) * (1 - phys.depthM / 16) * 0.52;
        }
        const flashGate = Math.sin(t * 0.41) * Math.sin(t * 1.93);
        if (flashGate > 0.965) {
          ambientLight.intensity = Math.min(2.6, ambientLight.intensity + 0.45);
        }
      } else {
        rainRipplesGroup.visible = false;
      }
      trashPickups.forEach((tp) => {
        if (tp.collected) return;
        tp.mesh.rotation.y += 0.006;
        if (Math.hypot(tp.mesh.position.x - phys.posX, tp.mesh.position.y + phys.depthM, tp.mesh.position.z - phys.posZ) < 2.5) {
          tp.collected = true;
          tp.mesh.visible = false;
          onTrashCollected?.();
        }
      });
      relicPickups.forEach((rp) => {
        if (rp.collected) return;
        rp.mesh.rotation.y = t * 2.1;
        rp.mesh.rotation.x = Math.sin(t * 1.5) * 0.35;
        if (Math.hypot(rp.mesh.position.x - phys.posX, rp.mesh.position.y + phys.depthM, rp.mesh.position.z - phys.posZ) < 2.8) {
          rp.collected = true;
          rp.mesh.visible = false;
          onRelicCollected?.(rp.label);
        }
      });

      if (!thirdPersonRef.current) {
        camera.rotation.y = yaw;
        camera.rotation.z = trimTiltRef.current * 0.18;
        camera.rotation.x = pitch;
      }
      headingRef.current = -yaw;
      pitchRef.current = pitch;
      panoSphere.position.copy(camera.position);

      // Position flashlight: in 3rd-person shine from underneath diver's chest forward (never illuminating top/back)
      if (thirdPersonRef.current && playerDiverHandle) {
        const fwdX = -Math.sin(yaw);
        const fwdZ = -Math.cos(yaw);
        _torchPos.set(phys.posX + fwdX * 0.48, currentDiverY - 0.38, phys.posZ + fwdZ * 0.48);
        _torchDir.set(fwdX, Math.sin(pitch) * 0.45 - 0.12, fwdZ).normalize();
      } else {
        camera.getWorldDirection(_torchDir);
        _torchRight.set(1, 0, 0).applyQuaternion(camera.quaternion);
        _torchUp.set(0, 1, 0).applyQuaternion(camera.quaternion);
        _torchPos.copy(camera.position).addScaledVector(_torchRight, 0.22).addScaledVector(_torchUp, -0.18);
      }
      flashlight.position.copy(_torchPos);
      flashlightTarget.position.copy(_torchPos).addScaledVector(_torchDir, 12);
      torchFillLight.position.copy(_torchPos).addScaledVector(_torchDir, 3.2);
      beamConeMesh.position.copy(_torchPos).addScaledVector(_torchDir, 11.2);
      beamConeMesh.quaternion.setFromUnitVectors(_coneAxis, _torchDir);

      if (lutPass) {
        lutPass.uniforms['uDepthRatio'].value = THREE.MathUtils.clamp(phys.depthM / Math.max(10, site.maxDepthM), 0, 1);
        lutPass.uniforms['uFilterMode'].value =
          photoFilterRef.current === 'red-filter' ? 1.0 : photoFilterRef.current === 'vivid' ? 2.0 : 0.0;
      }

      // Grounded contact shadow under diver smoothly fading with depth & ambient light
      const floorUnderDiver = -site.maxDepthM + 2 + getSeabedHeight(phys.posX, phys.posZ, site, entryMethod);
      const diverClearance = currentDiverY - floorUnderDiver;
      if (thirdPersonRef.current && diverClearance > 0.05 && diverClearance < 3.2) {
        diverContactShadow.visible = true;
        diverContactShadow.position.set(phys.posX, floorUnderDiver + 0.06, phys.posZ);
        const shadowScale = 0.82 + diverClearance * 0.28;
        diverContactShadow.scale.setScalar(shadowScale);
        const ambFactor = phys.isNightDive ? 0.22 : Math.max(0.35, phys.ambientLight);
        (diverContactShadow.material as THREE.MeshBasicMaterial).opacity =
          Math.max(0.04, (1 - diverClearance / 3.2) * 0.46 * ambFactor);
      } else {
        diverContactShadow.visible = false;
      }

      // Proposal 7: Adaptive ACES Filmic exposure by depth & photo filter
      const baseExp = Math.max(1.06, Math.min(1.24, 1.24 - phys.depthM * 0.006));
      renderer.toneMappingExposure =
        photoFilterRef.current === 'red-filter'
          ? baseExp + 0.08
          : photoFilterRef.current === 'vivid'
            ? baseExp + 0.05
            : baseExp;

      // Proposal 10: Cold-water mask condensation & surfacing water droplets (Anti-fog gear prevents fogging!)
      const hasAntiFog =
        equippedGearSetRef.current.has('anti-fog-gel') ||
        equippedGearSetRef.current.has('anti-fog-spray-pro') ||
        equippedGearSetRef.current.has('anti-fog-film-insert') ||
        equippedGearSetRef.current.has('heated-anti-fog-mask');
      const isCold = !hasAntiFog && phys.waterTempC < 18;
      if (isCold !== maskColdFogRef.current) {
        maskColdFogRef.current = isCold;
        setMaskColdFog(isCold);
      }
      if (phys.depthM > 2.6) {
        wasDeepForMaskRef.current = true;
      } else if (phys.depthM <= 1.2 && wasDeepForMaskRef.current) {
        wasDeepForMaskRef.current = false;
        setDropletWaveKey((k) => k + 1);
      }

      // Item 19: Dim ambient light inside sea caves (except glowing Okinawa Blue Cave)
      const caveDist = Math.hypot(phys.posX - 12, phys.posZ + 20);
      const inDarkCave = site.id !== 'okinawa-blue-cave' && caveDist < 6.5 && phys.depthM > site.maxDepthM - 6;
      const caveShade = inDarkCave ? 0.38 : 1.0;

      // Night dive, dynamic weather lighting, angel light shimmer & random 5m-50m visibility fog
      const lightLvl = phys.ambientLight * caveShade;
      const waveShimmer = 0.96 + 0.08 * Math.sin(t * 1.45) + 0.04 * Math.cos(t * 2.3);
      ambientLight.intensity = phys.isNightDive ? 0.08 : (0.95 + lightLvl * 1.25) * waveShimmer;
      sunLight.intensity = phys.isNightDive ? 0.04 : (0.72 + lightLvl * 1.72) * waveShimmer;
      if (oceanSurfaceObj) {
        oceanSurfaceObj.position.x = phys.posX * 0.9;
        oceanSurfaceObj.position.z = phys.posZ * 0.9;
        oceanSurfaceObj.position.y = -0.18 + Math.cos(t * 0.9) * 0.08;
        oceanSurfaceObj.rotation.y = Math.sin(t * 0.15) * 0.06;
      }

      // V1: Animate subtle slanted volumetric God Rays (水中流光) with distance culling & cave occlusion
      if (inDarkCave) snellDisc.visible = false;
      angelShafts.forEach((s) => {
        const distFromCam = Math.hypot(s.mesh.position.x - phys.posX, s.mesh.position.z - phys.posZ);
        s.mesh.visible = !phys.isNightDive && !phys.lowVisibilityActive && !inDarkCave && distFromCam < 58;
        if (!s.mesh.visible) return;
        s.mesh.position.x = phys.posX * 0.65 + s.baseX + Math.sin(t * 0.55 + s.phase) * 2.4;
        s.mesh.position.z = phys.posZ * 0.65 + s.baseZ + Math.cos(t * 0.48 + s.phase) * 2.4;
        s.mesh.rotation.z = -0.16 + Math.sin(t * 0.62 + s.phase) * 0.08;
        const depthFade = Math.max(0.06, 1 - phys.depthM / (site.maxDepthM * 1.15));
        s.mat.uniforms.uTime.value = t;
        s.mat.uniforms.uOpacity.value = lightLvl * depthFade * (0.20 + 0.09 * Math.sin(t * 1.45 + s.phase));
      });

      // Keep DSMB buoy floating in front of diver when deployed
      if (dsmbGroup.visible) {
        dsmbGroup.position.set(
          phys.posX - Math.sin(yaw) * 2.2,
          -phys.depthM - 0.5 + Math.sin(t * 1.8) * 0.08,
          phys.posZ - Math.cos(yaw) * 2.2
        );
      }

      const fogObj = scene.fog as THREE.FogExp2;
      fogObj.color.set(
        phys.isNightDive ? '#020617' : phys.lowVisibilityActive ? '#164e63' : site.panorama.palette.deep
      );
      const depthFogScale = 1.0 + Math.min(0.45, phys.depthM / 45);
      const baseVisFog = THREE.MathUtils.clamp((0.88 / Math.max(5, site.visibilityM)) * depthFogScale, 0.013, 0.048);
      const targetFog = phys.lowVisibilityActive ? 0.095 : baseVisFog;
      fogObj.density += (targetFog - fogObj.density) * 0.05;
      uwUniforms.uFogColor.value.copy(fogObj.color);
      uwUniforms.uFogDensity.value = fogObj.density;

      // Low beam stays gentle & warm; High beam shines noticeably brighter & farther (UV / Video Light gear reflected)
      const hasVideoLight = equippedGearSetRef.current.has('video-light-5000');
      const hasUvLight = equippedGearSetRef.current.has('uv-fluoro-light');
      const beamPower: Record<FlashlightMode, number> = {
        off: 0,
        low: hasVideoLight ? 62 : 45,
        high: hasVideoLight ? 210 : 165,
      };
      flashlight.intensity = beamPower[ctrl.flashlightMode];
      flashlight.distance = ctrl.flashlightMode === 'high' ? 115 : 85;
      flashlight.color.set(hasUvLight && phys.isNightDive ? '#c084fc' : '#fde68a');
      flashlight.penumbra = ctrl.flashlightMode === 'high' ? 0.65 : 0.78;
      torchFillLight.intensity = ctrl.flashlightMode === 'off' ? 0 : ctrl.flashlightMode === 'low' ? 4.5 : 18.0;
      torchFillLight.distance = ctrl.flashlightMode === 'high' ? 38 : 26;
      torchFillLight.color.set('#fde68a');

      // Volumetric Flashlight Beam & Thermocline Shimmer updates
      beamConeMesh.visible = ctrl.flashlightMode !== 'off';
      beamConeMat.uniforms.uTime.value = t;
      beamConeMat.uniforms.uOpacity.value =
        ctrl.flashlightMode === 'high' ? 0.36 : ctrl.flashlightMode === 'low' ? 0.18 : 0;

      const thermoDist = Math.abs(phys.depthM - site.thermoclineDepthM);
      thermoclineVeil.visible = thermoDist < 4.5 && !phys.isNightDive;
      thermoclineVeil.position.x = phys.posX;
      thermoclineVeil.position.z = phys.posZ;
      thermoclineMat.uniforms.uTime.value = t;
      thermoclineMat.uniforms.uOpacity.value = Math.max(0, 1 - thermoDist / 4.5) * 0.24;

      // Trigger regulator exhale bubble sound + spawn rising 3D bubbles
      if (phys.isExhaling && !wasExhaling) {
        audioHaptics.playExhaleBubbles();
      }
      wasExhaling = phys.isExhaling;

      const exhaleSpawnProb = Math.min(0.62, 0.42 + phys.depthM * 0.006);
      if (phys.isExhaling && Math.random() < exhaleSpawnProb) {
        const b = exhaleBubbles[exhaleCursor % exhaleCount];
        exhaleCursor++;
        b.life = 1.0;
        b.mesh.visible = true;
        if (thirdPersonRef.current && playerDiverHandle) {
          // Step 17: Emit bubbles directly from RegulatorMouth node in world space
          if (playerDiverHandle.regMouth) {
            playerDiverHandle.regMouth.getWorldPosition(b.mesh.position);
            const whiskerSide = exhaleCursor % 2 === 0 ? -0.06 : 0.06;
            b.mesh.position.x += Math.cos(yaw) * whiskerSide + (Math.random() - 0.5) * 0.05;
            b.mesh.position.z += -Math.sin(yaw) * whiskerSide + (Math.random() - 0.5) * 0.05;
          } else {
            const whiskerSide = exhaleCursor % 2 === 0 ? -0.14 : 0.14;
            const rightX = Math.cos(yaw) * whiskerSide;
            const rightZ = -Math.sin(yaw) * whiskerSide;
            b.mesh.position.set(
              phys.posX - Math.sin(yaw) * 0.85 + rightX + (Math.random() - 0.5) * 0.1,
              -phys.depthM + breathBobY + 0.16,
              phys.posZ - Math.cos(yaw) * 0.85 + rightZ + (Math.random() - 0.5) * 0.1
            );
          }
        } else {
          camera.getWorldDirection(camDir);
          b.mesh.position
            .copy(camera.position)
            .addScaledVector(camDir, 1.05)
            .add(new THREE.Vector3((Math.random() - 0.5) * 0.42, -0.34, (Math.random() - 0.5) * 0.42));
        }
        b.vx = (Math.random() - 0.5) * 0.01;
        b.vy = 0.035 + Math.random() * 0.025;
        b.vz = (Math.random() - 0.5) * 0.01;
      }

      // Proposal 10: Animate surface foam ring around boat/shore entry
      foamRing.visible = phys.depthM < 18 && !phys.isNightDive;
      foamRing.scale.setScalar(1.0 + Math.sin(t * 1.6) * 0.08);
      (foamRing.material as THREE.MeshBasicMaterial).opacity =
        Math.max(0.04, (1 - phys.depthM / 18) * (0.18 + 0.08 * Math.sin(t * 2.1)));

      // Proposal 3: Decay camera strobe flash
      if (strobeFramesLeft > 0) {
        strobeFramesLeft--;
        strobeLight.position.copy(camera.position);
        strobeLight.intensity = (strobeFramesLeft / 8) * 48;
      } else {
        strobeLight.intensity = 0;
      }

      // Boyle's Law depth-pressure bubble expansion + oblate spheroid wobble rising toward surface
      exhaleBubbles.forEach((b) => {
        if (b.life > 0) {
          b.life -= 0.014;
          b.mesh.position.x += b.vx + Math.sin(t * 5.4 + b.life * 10) * 0.011;
          b.mesh.position.y += b.vy;
          b.mesh.position.z += b.vz + Math.cos(t * 4.6 + b.life * 8) * 0.007;
          const boyleExpand = Math.min(1.38, 1 + Math.max(0, 12 + b.mesh.position.y) * 0.025);
          const bScale = (0.34 + (1 - b.life) * 0.50) * boyleExpand;
          b.mesh.scale.set(bScale * 1.12, bScale * 0.88, bScale * 1.12);
          // Item 25: Dissolve bubbles cleanly at water surface (y >= -0.05)
          if (b.life <= 0 || b.mesh.position.y >= -0.05) {
            b.life = 0;
            b.mesh.visible = false;
          }
        }
      });

      // Emit sand-kick cloud when stirring up seabed with flutter kick
      if (sandKickActiveRef.current && Math.random() < 0.55) {
        const sp = sandCloudPool[sandCursor % sandCloudCount];
        sandCursor++;
        sp.life = 1.0;
        sp.mesh.visible = true;
        sp.mesh.position.set(
          phys.posX + (Math.random() - 0.5) * 0.9,
          -phys.depthM - 0.65,
          phys.posZ + (Math.random() - 0.5) * 0.9
        );
        sp.vx = (Math.random() - 0.5) * 0.03;
        sp.vy = 0.02 + Math.random() * 0.025;
        sp.vz = (Math.random() - 0.5) * 0.03;
      }
      sandCloudPool.forEach((sp) => {
        if (sp.life > 0) {
          sp.life -= 0.02;
          sp.mesh.position.x += sp.vx;
          sp.mesh.position.y += sp.vy;
          sp.mesh.position.z += sp.vz;
          const sz = 0.45 + (1 - sp.life) * 1.15;
          sp.mesh.scale.set(sz, sz, 1);
          sp.mat.opacity = Math.max(0, sp.life * 0.36);
          if (sp.life <= 0) sp.mesh.visible = false;
        }
      });

      // Item 26 + Proposal 8 + LOD + 1.8m Boids Separation:
      buddies.forEach((b, idx) => {
        const distCam = b.group.position.distanceTo(camera.position);
        b.group.visible = distCam < 34;
        if (!b.group.visible) return;
        // 1.8m buddy separation to prevent inter-buddy clipping
        for (let j = 0; j < buddies.length; j++) {
          if (j === idx) continue;
          const ox = b.group.position.x - buddies[j].group.position.x;
          const oz = b.group.position.z - buddies[j].group.position.z;
          const od = Math.hypot(ox, oz);
          if (od > 0.01 && od < 1.8) {
            const push = (1.8 - od) * 0.015;
            b.group.position.x += (ox / od) * push;
            b.group.position.z += (oz / od) * push;
          }
        }
        const torchOn = phys.isNightDive || phys.lowVisibilityActive;
        b.torchLight.intensity = torchOn ? 5.5 : 0;
        const bCone = b.group.userData.torchCone as THREE.Mesh | undefined;
        if (bCone) bCone.visible = torchOn;
        if (Math.sin(t * 1.8 + b.phase) > 0.72 && Math.random() < 0.24) {
          const bb = exhaleBubbles[exhaleCursor % exhaleCount];
          exhaleCursor++;
          bb.life = 1.0;
          bb.mesh.visible = true;
          if (b.regMouth) {
            b.regMouth.getWorldPosition(_regWorldPos);
            bb.mesh.position.set(
              _regWorldPos.x + (Math.random() - 0.5) * 0.04,
              _regWorldPos.y + 0.03,
              _regWorldPos.z + (Math.random() - 0.5) * 0.04
            );
          } else {
            bb.mesh.position.set(
              b.group.position.x + Math.sin(b.headingYaw) * 0.45,
              b.group.position.y + 0.15,
              b.group.position.z + Math.cos(b.headingYaw) * 0.45
            );
          }
          bb.vx = (Math.random() - 0.5) * 0.008;
          bb.vy = 0.035 + Math.random() * 0.02;
          bb.vz = (Math.random() - 0.5) * 0.008;
        }
        b.wanderAngle += b.wanderSpeed * 0.0018 + Math.sin(t * 0.12 + b.phase) * 0.0004;
        const targetX =
          phys.posX +
          Math.cos(b.wanderAngle) * b.wanderRadius +
          Math.sin(t * 0.1 + b.phase) * 0.8;
        const targetZ =
          phys.posZ +
          Math.sin(b.wanderAngle) * b.wanderRadius +
          Math.cos(t * 0.1 + b.phase) * 0.8 -
          2.0;
        const minBuddyY = -site.maxDepthM + 2 + getSeabedHeight(targetX, targetZ, site, entryMethod) + 1.2;
        const targetY = Math.max(
          minBuddyY,
          -phys.depthM + b.offsetY + Math.cos(t * 0.25 + b.phase) * 0.35
        );

        const dx = targetX - b.group.position.x;
        const dy = targetY - b.group.position.y;
        const dz = targetZ - b.group.position.z;
        // Clamp buddy world speed to max ~0.55 m/s so they never outswim DPV
        const distToTarget = Math.hypot(dx, dy, dz);
        if (distToTarget > 0.01) {
          const maxStep = Math.min(distToTarget * 0.012, 0.0095);
          const scale = maxStep / distToTarget;
          b.group.position.x += dx * scale;
          b.group.position.y += dy * scale;
          b.group.position.z += dz * scale;
        }

        let yawDiff = 0;
        if (dx * dx + dz * dz > 0.0004) {
          const desiredYaw = Math.atan2(dx, dz);
          let diff = desiredYaw - b.headingYaw;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          yawDiff = diff;
          b.headingYaw += diff * 0.025;
        }
        b.group.rotation.y = b.headingYaw;
        const buddyPitch = THREE.MathUtils.clamp(-dy * 0.14, -0.22, 0.22);
        b.group.rotation.x += (buddyPitch - 0.04 + Math.sin(t * 0.8 + b.phase) * 0.025 - b.group.rotation.x) * 0.12;
        const buddyBank = THREE.MathUtils.clamp(-yawDiff * 1.4, -0.24, 0.24);

        const activeKick = idx === 0 ? ctrl.kickStyle : b.kickStyle;
        if (b.kneeL && b.kneeR) {
          // Update 19/20: Responsive AI Buddy hand-signal reply when player signals nearby (< 14m)
          const pSig = activeSignalRef?.current ?? null;
          const pSigAge = pSig ? (performance.now() - pSig.atMs) / 1000 : 99;
          const buddyShouldReply = pSig && distCam < 14 && pSigAge >= 0.5 && pSigAge <= 2.7;
          const buddyReplyId = buddyShouldReply
            ? pSig.id === 'air-check' || pSig.id === 'up' || pSig.id === 'down'
              ? pSig.id
              : 'ok'
            : null;
          const bTel = animateDiverBiomechanics(b, {
            t,
            phaseOffset: b.phase,
            kickStyle: activeKick,
            isMoving: true,
            breathPhaseRad: t * 1.25 + b.phase,
            turnDir: THREE.MathUtils.clamp(yawDiff * 2.5, -1, 1),
            flashlightOn: phys.isNightDive,
            gender: idx % 2 === 0 ? 'male' : 'female',
            depthM: Math.max(0.5, -b.group.position.y),
            inLowVis: phys.lowVisibilityActive || phys.isNightDive,
            activeSignalId: buddyReplyId,
            activeSignalAgeSec: buddyShouldReply ? pSigAge - 0.5 : 99,
          });
          const bWing = b.group.userData.wingBladderMesh as THREE.Mesh | undefined;
          if (bWing) bWing.scale.z = 0.52 + Math.sin(t * 1.1 + b.phase) * 0.06;
          const bSpg = b.group.userData.spgDialMat as THREE.MeshStandardMaterial | undefined;
          if (bSpg) bSpg.emissiveIntensity = phys.isNightDive || phys.lowVisibilityActive ? 0.78 : 0.34;
          // Subtle social awareness: when buddy swims close (< 7.5m), glance gently toward player
          if (b.head && distCam < 7.5) {
            const toPlayerYaw = Math.atan2(phys.posX - b.group.position.x, phys.posZ - b.group.position.z) - b.headingYaw;
            let relYaw = toPlayerYaw;
            while (relYaw > Math.PI) relYaw -= Math.PI * 2;
            while (relYaw < -Math.PI) relYaw += Math.PI * 2;
            b.head.rotation.y += THREE.MathUtils.clamp(relYaw * 0.38, -0.35, 0.35);
          }
          b.finLoadU.value = bTel.finFlexLoad;
          b.group.rotation.z += ((activeKick === 'flutter' ? bTel.pelvicRollRad : 0) + buddyBank - b.group.rotation.z) * 0.14;
          // Buddy fin-tip micro-vortex bubbles on Frog-Kick power sweep
          if (bTel.isPowerStroke && distCam < 16 && b.finL && b.finR && Math.random() < 0.22) {
            const fNode = exhaleCursor % 2 === 0 ? b.finL : b.finR;
            fNode.getWorldPosition(_regWorldPos);
            const bvb = exhaleBubbles[exhaleCursor % exhaleCount];
            exhaleCursor++;
            bvb.life = 0.48;
            bvb.mesh.visible = true;
            bvb.mesh.position.copy(_regWorldPos);
            bvb.vx = (Math.random() - 0.5) * 0.012;
            bvb.vy = 0.014 + Math.random() * 0.010;
            bvb.vz = (Math.random() - 0.5) * 0.012;
          }
        } else if (b.mixer) {
          b.mixer.update(0.016 * (activeKick === 'flutter' ? 0.85 : 0.48));
        }
        b.torchLight.intensity = torchOn ? 18 : 0;
        const bTorchLens = b.group.userData.torchLensMat as THREE.MeshStandardMaterial | undefined;
        if (bTorchLens) bTorchLens.emissiveIntensity = torchOn ? 2.1 : 0.08;
      });

      if (onBuddyDistanceUpdate && buddies.length > 0 && nowMs - lastBuddyReportMs > 480) {
        lastBuddyReportMs = nowMs;
        let minD = Infinity;
        for (const b of buddies) {
          const d = b.group.position.distanceTo(camera.position);
          if (d < minD) minD = d;
        }
        if (Number.isFinite(minD)) onBuddyDistanceUpdate(minD);
      }

      // Sync & Smoothly Lerp Remote Multiplayer Friends
      const livePeers = activePeersRef.current;
      const liveIds = new Set(livePeers.map((p) => p.id));
      for (const [pid, entry] of remoteMap.entries()) {
        if (!liveIds.has(pid)) {
          scene.remove(entry.handle.group);
          entry.labelTex.dispose();
          entry.labelMat.dispose();
          remoteMap.delete(pid);
        }
      }
      livePeers.forEach((peer, pIdx) => {
        const existing = remoteMap.get(peer.id);
        if (existing) {
          existing.targetPos.set(peer.x, peer.y, peer.z);
          existing.targetYaw = -peer.headingRad + Math.PI;
          existing.kickStyle = peer.kickStyle;
        } else if (!spawningRemoteIds.has(peer.id)) {
          spawningRemoteIds.add(peer.id);
          createInlinedDiverInstance(pIdx, 0, { suitColorHex: wetsuitColorHex, finColorHex }).then((handle: DiverInstanceHandle) => {
            spawningRemoteIds.delete(peer.id);
            if (cancelled) return;
            const finLoadU = { value: 0 };
            enhanceDiverVisuals(handle, finLoadU);
            const { tex, mat, sp } = makeNameTag(peer.name);
            handle.group.add(sp);
            handle.group.position.set(peer.x, peer.y, peer.z);
            scene.add(handle.group);
            remoteMap.set(peer.id, {
              handle,
              labelTex: tex,
              labelMat: mat,
              targetPos: new THREE.Vector3(peer.x, peer.y, peer.z),
              targetYaw: -peer.headingRad + Math.PI,
              currentYaw: -peer.headingRad + Math.PI,
              kickStyle: peer.kickStyle,
              phase: pIdx * 1.1,
              finLoadU,
            });
          });
        }
      });
      remoteMap.forEach((entry) => {
        const peerDy = entry.targetPos.y - entry.handle.group.position.y;
        const peerDist = entry.targetPos.distanceTo(entry.handle.group.position);
        entry.handle.group.position.lerp(entry.targetPos, 0.14);
        let diff = entry.targetYaw - entry.currentYaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        entry.currentYaw += diff * 0.16;
        entry.handle.group.rotation.y = entry.currentYaw;
        const peerPitch = THREE.MathUtils.clamp(-peerDy * 0.25, -0.22, 0.22) - 0.04;
        entry.handle.group.rotation.x += (peerPitch - entry.handle.group.rotation.x) * 0.12;
        const peerTorchOn = phys.isNightDive || phys.lowVisibilityActive;
        entry.handle.torchLight.intensity = peerTorchOn ? 14 : 0;
        const rTorchLens = entry.handle.group.userData.torchLensMat as THREE.MeshStandardMaterial | undefined;
        if (rTorchLens) rTorchLens.emissiveIntensity = peerTorchOn ? 2.1 : 0.08;
        if (entry.handle.kneeL && entry.handle.kneeR) {
          const rTel = animateDiverBiomechanics(entry.handle, {
            t,
            phaseOffset: entry.phase,
            kickStyle: entry.kickStyle,
            isMoving: peerDist > 0.06,
            breathPhaseRad: t * 1.2 + entry.phase,
            turnDir: THREE.MathUtils.clamp(diff * 2.0, -1, 1),
            flashlightOn: peerTorchOn,
            gender: Math.round(entry.phase / 1.1) % 2 === 0 ? 'male' : 'female',
            depthM: Math.max(0.5, -entry.handle.group.position.y),
            inLowVis: peerTorchOn,
          });
          entry.finLoadU.value = rTel.finFlexLoad;
          entry.handle.group.rotation.z +=
            ((entry.kickStyle === 'flutter' ? rTel.pelvicRollRad : 0) +
              THREE.MathUtils.clamp(-diff * 1.2, -0.22, 0.22) -
              entry.handle.group.rotation.z) *
            0.14;
        } else {
          entry.handle.group.rotation.z +=
            (THREE.MathUtils.clamp(-diff * 1.2, -0.22, 0.22) - entry.handle.group.rotation.z) * 0.14;
        }
      });

      // Animate 6 fast-moving, darting Fish Schools (衝來衝去) across the reef (never orbiting diver)
      const baitCenters = [
        {
          x: Math.sin(t * 0.24) * 34 + Math.cos(t * 0.41) * 10,
          y: -8.5 + Math.sin(t * 0.38) * 2.2,
          z: Math.cos(t * 0.21) * 30 - 16,
          pulse: 1 + 0.18 * Math.sin(t * 2.1),
        },
        {
          x: Math.cos(t * 0.22 + 1.2) * 38 - 10,
          y: -11.0 + Math.cos(t * 0.34) * 2.4,
          z: Math.sin(t * 0.27 + 1.2) * 32 - 8,
          pulse: 1 + 0.18 * Math.sin(t * 2.1 + 1.4),
        },
        {
          x: Math.sin(t * 0.26 + 2.5) * 40 + 8,
          y: -12.5 + Math.sin(t * 0.36 + 1.0) * 2.0,
          z: Math.cos(t * 0.24 + 2.5) * 36 + 10,
          pulse: 1 + 0.18 * Math.sin(t * 2.1 + 2.8),
        },
        {
          x: Math.cos(t * 0.19 + 4.0) * 44 - 16,
          y: -9.5 + Math.cos(t * 0.29 + 2.0) * 2.1,
          z: Math.sin(t * 0.23 + 4.0) * 38 + 4,
          pulse: 1 + 0.18 * Math.sin(t * 2.1 + 4.2),
        },
        {
          x: Math.sin(t * 0.28 + 5.1) * 30 - 4,
          y: -7.5 + Math.sin(t * 0.42 + 0.7) * 1.8,
          z: Math.cos(t * 0.25 + 5.1) * 34 - 22,
          pulse: 1 + 0.18 * Math.sin(t * 2.1 + 5.4),
        },
        {
          x: Math.cos(t * 0.25 + 0.6) * 36 + 18,
          y: -13.5 + Math.cos(t * 0.31 + 1.5) * 2.2,
          z: Math.sin(t * 0.22 + 0.6) * 30 + 18,
          pulse: 1 + 0.18 * Math.sin(t * 2.1 + 0.9),
        },
      ];
      // Update Beer-Lambert underwater optics & flashlight warm-color restoration uniforms
      _camForward.copy(_torchDir);
      uwUniforms.uTime.value = t;
      uwUniforms.uCamPos.value.copy(camera.position);
      uwUniforms.uFlashlightPos.value.copy(_torchPos);
      uwUniforms.uFlashlightDir.value.copy(_torchDir);
      uwUniforms.uFlashlightPower.value =
        ctrl.flashlightMode === 'off' ? 0 : ctrl.flashlightMode === 'low' ? 0.55 : 1.0;
      uwUniforms.uNightMode.value = phys.isNightDive ? 1.0 : 0.0;
      uwUniforms.uAmbientLight.value = phys.ambientLight;

      // Animate Periodic Passing Regional Fish School (sweeps across reef every ~30s)
      passingMat.uniforms.uTime.value = t;
      passingMat.uniforms.uFogColor.value.copy(fogObj.color);
      passingMat.uniforms.uFogDensity.value = fogObj.density;
      passingMat.uniforms.uLightLevel.value = phys.isNightDive ? 0.22 : 0.65 + lightLvl * 0.75;
      passingMat.uniforms.uCamPos.value.copy(camera.position);
      passingMat.uniforms.uFlashlightPos.value.copy(camera.position);
      passingMat.uniforms.uFlashlightDir.value.copy(_camForward);
      passingMat.uniforms.uFlashlightPower.value = uwUniforms.uFlashlightPower.value;
      const passCycle = (t % 30) / 30; // 0..1 every 30s
      const streamCenterX = -75 + passCycle * 150;
      const streamCenterZ = -14 + Math.sin(t * 0.18) * 12;
      const streamCenterY = -6.5 + Math.cos(t * 0.22) * 2.2;
      const streamVx = 150 / 30;
      const streamVz = Math.cos(t * 0.18) * 12 * 0.18;
      const streamYaw = Math.atan2(-streamVz, streamVx);
      for (let i = 0; i < passingCount; i++) {
        const po = passingOffsets[i];
        fishDummy.position.set(
          streamCenterX + po.dx + Math.sin(t * 1.4 + po.phase) * 0.8,
          streamCenterY + po.dy + Math.sin(t * 2.2 + po.phase) * 0.45,
          streamCenterZ + po.dz + Math.cos(t * 1.1 + po.phase) * 0.7
        );
        const fVx = streamVx + Math.cos(t * 1.4 + po.phase) * 0.8 * 1.4;
        const fVz = streamVz - Math.sin(t * 1.1 + po.phase) * 0.7 * 1.1;
        fishDummy.rotation.set(0, fVx * fVx + fVz * fVz > 1e-4 ? Math.atan2(-fVz, fVx) : streamYaw, Math.sin(t * 1.8 + po.phase) * 0.06);
        fishDummy.scale.setScalar(po.scale);
        fishDummy.updateMatrix();
        passingInst.setMatrixAt(i, fishDummy.matrix);
      }
      passingInst.instanceMatrix.needsUpdate = true;

      // Proposal 5 (Round 2): Animate wave-swept seabed sand wisps with 4s back-and-forth ocean surge
      const surgeAmp = weatherRef.current === 'stormy' ? 0.042 : 0.025;
      const surgeWave = Math.sin(t * 1.55) * surgeAmp;
      const swAttr = sandWispGeo.getAttribute('position') as THREE.BufferAttribute;
      const swArr = swAttr.array as Float32Array;
      for (let i = 0; i < sandWispCount; i++) {
        swArr[i * 3] += surgeWave + Math.sin(t * 1.2 + i) * 0.012;
        swArr[i * 3 + 1] = sandWispBaseY[i] + Math.abs(Math.sin(t * 1.6 + i * 0.7)) * 0.55;
        swArr[i * 3 + 2] += Math.cos(t * 1.1 + i) * 0.014;
      }
      swAttr.needsUpdate = true;

      fishBatches.forEach(({ instMesh, mat, items }) => {
        mat.uniforms.uTime.value = t;
        mat.uniforms.uFogColor.value.copy(fogObj.color);
        mat.uniforms.uFogDensity.value = fogObj.density;
        mat.uniforms.uLightLevel.value = phys.isNightDive ? 0.22 : 0.65 + lightLvl * 0.75;
        mat.uniforms.uCamPos.value.copy(camera.position);
        mat.uniforms.uFlashlightPos.value.copy(camera.position);
        mat.uniforms.uFlashlightDir.value.copy(_camForward);
        mat.uniforms.uFlashlightPower.value = uwUniforms.uFlashlightPower.value;

        for (let i = 0; i < items.length; i++) {
          const f = items[i];
          // Synchronized darting burst waves (衝來衝去)
          const surge = 1.0 + 0.65 * Math.pow(Math.sin(t * 1.35 + f.baitballId * 1.1 + f.phase * 0.15), 2);
          const instSpeed = f.baseSpeed * surge;
          f.angle += instSpeed * 0.022;

          let centerX = 0;
          let centerZ = -10;
          let baseY = f.yOffset;
          let r = f.radius;

          if (f.mode === 'baitball') {
            const bc = baitCenters[f.baitballId];
            centerX = bc.x + Math.sin(t * 0.9 + f.phase * 0.3) * 1.4;
            centerZ = bc.z + Math.cos(t * 0.85 + f.phase * 0.3) * 1.4;
            baseY = bc.y + f.yOffset * bc.pulse;
            r = f.radius * bc.pulse;
          }

          const nx0 = centerX + Math.cos(f.angle) * r;
          const nz0 = centerZ + Math.sin(f.angle) * r;
          let ny = baseY + Math.sin(t * 3.1 + f.phase) * (f.mode === 'baitball' ? 0.65 : 0.45);
          // v4.2.0: Boids rapid-approach reaction — calm hovering lets schools glide close; fast approach or DPV splits baitball radially & vertically
          const dxDiv = nx0 - phys.posX;
          const dyDiv = ny + phys.depthM;
          const dzDiv = nz0 - phys.posZ;
          const dDiv = Math.hypot(dxDiv, dyDiv, dzDiv);
          const approachAlert = ctrl.dpvEnabled
            ? 2.2
            : Math.max(0, (smoothedDiverSpeedMs - 0.55) * 1.35);
          const stealthMult = equippedGearBonusesRef.current.fishStealthMult || 1.0;
          const scatterRadius = ((ctrl.flashlightMode === 'high' ? 6.2 : 3.8) + Math.min(4.8, approachAlert * 1.45)) * stealthMult;
          let nx = nx0;
          let nz = nz0;
          if (dDiv < scatterRadius && dDiv > 0.05) {
            const proximity = (scatterRadius - dDiv) / scatterRadius;
            const push = proximity * (1.85 + Math.min(2.6, approachAlert * 0.95));
            nx += (dxDiv / dDiv) * push;
            nz += (dzDiv / dDiv) * push;
            // Baitball vertical split when diver surges rapidly through center
            if (approachAlert > 0.6) {
              ny += (dyDiv >= 0 ? 1 : -1) * proximity * Math.min(1.6, approachAlert * 0.55);
            }
            f.angle += 0.035 + Math.min(0.065, approachAlert * 0.022);
          }
          const tx = -Math.sin(f.angle);
          const tz = Math.cos(f.angle);

          fishDummy.position.set(nx, ny, nz);
          // Align local +X (fish head) strictly with instantaneous swimming velocity (tx, tz)
          fishDummy.rotation.set(
            f.mode === 'baitball' ? Math.sin(t * 2.2 + f.phase) * 0.16 : 0,
            Math.atan2(-tz, tx),
            0
          );
          fishDummy.scale.setScalar(f.scale);
          fishDummy.updateMatrix();
          instMesh.setMatrixAt(i, fishDummy.matrix);
        }
        instMesh.instanceMatrix.needsUpdate = true;
      });

      // v4.2.0: Animate Garden Eel Colonies (retract into sand burrows when diver approaches)
      if (gardenEels.length > 0) {
        const eelSenseDist = 6.2 + Math.min(3.5, smoothedDiverSpeedMs * 1.1);
        for (let i = 0; i < gardenEels.length; i++) {
          const eel = gardenEels[i];
          const dEel = Math.hypot(
            eel.baseX - phys.posX,
            eel.baseY + phys.depthM,
            eel.baseZ - phys.posZ
          );
          const targetRetract = dEel < eelSenseDist ? Math.min(1, (eelSenseDist - dEel) / 2.2) : 0;
          const lerpRate = targetRetract > eel.retract ? 0.16 : 0.035; // Duck quickly, peek slowly
          eel.retract += (targetRetract - eel.retract) * lerpRate;
          eel.mesh.position.y = eel.baseY - eel.retract * (eel.height * 0.92);
          eel.mesh.rotation.z = Math.sin(t * 1.9 + eel.phase) * 0.22 * (1 - eel.retract * 0.7);
          eel.mesh.rotation.x = Math.cos(t * 1.4 + eel.phase) * 0.14 * (1 - eel.retract * 0.7);
        }
      }

      // v4.2.0: Animate Sea Anemones & Symbiotic Clownfish (dart into tentacles when approached)
      if (anemoneClusters.length > 0) {
        for (let a = 0; a < anemoneClusters.length; a++) {
          const cl = anemoneClusters[a];
          const dAnem = Math.hypot(
            cl.center.x - phys.posX,
            cl.center.y + phys.depthM,
            cl.center.z - phys.posZ
          );
          const threat = dAnem < 3.8 ? Math.min(1, (3.8 - dAnem) / 1.8) : 0;
          for (let k = 0; k < cl.tentacles.length; k++) {
            const tm = cl.tentacles[k];
            const tAng = (k / cl.tentacles.length) * Math.PI * 2;
            const sway = Math.sin(t * 2.4 + k * 0.7 + a) * 0.18;
            tm.rotation.x = Math.sin(tAng) * 0.35 + sway;
            tm.rotation.z = -Math.cos(tAng) * 0.35 + sway * 0.7;
          }
          for (let c = 0; c < cl.clownfish.length; c++) {
            const cf = cl.clownfish[c];
            cf.hideRatio += (threat - cf.hideRatio) * (threat > cf.hideRatio ? 0.14 : 0.05);
            const ang = t * (1.8 + c * 0.35) + cf.phase;
            const r = cf.orbitR * (1 - cf.hideRatio * 0.72);
            const yHover = 0.42 + Math.sin(t * 3.2 + cf.phase) * 0.08 - cf.hideRatio * 0.28;
            cf.group.position.set(Math.cos(ang) * r, yHover, Math.sin(ang) * r);
            // Fix 180-deg backwards swim: tangent is (-sin(ang), cos(ang)), +X forward yaw = atan2(-tz, tx)
            cf.group.rotation.y = Math.atan2(-Math.cos(ang), -Math.sin(ang));
          }
        }
      }

      // Animate marine snow & micro-bubbles drifting with ocean current direction
      if (phys.isNightDive) {
        bioPoints.visible = true;
        bioPoints.position.set(phys.posX, Math.min(-1.0, -phys.depthM), phys.posZ);
        const torchDim = ctrl.flashlightMode === 'off' ? 1.0 : ctrl.flashlightMode === 'low' ? 0.48 : 0.28;
        const motionFlare = Math.min(0.38, smoothedDiverSpeedMs * 0.14);
        const twinkle = 0.55 + 0.15 * Math.sin(t * 2.7);
        bioMat.opacity = Math.min(0.95, (twinkle + motionFlare) * torchDim);
        bioMat.size = 0.24 + motionFlare * 0.32;
        const bAttr = bioGeo.getAttribute('position') as THREE.BufferAttribute;
        const bArr = bAttr.array as Float32Array;
        const swirlSpeed = 0.008 + Math.min(0.024, smoothedDiverSpeedMs * 0.007);
        for (let i = 0; i < bioCount; i++) {
          const seed = bioSeeds[i];
          bArr[i * 3] += Math.sin(t * 1.1 + seed) * swirlSpeed;
          bArr[i * 3 + 1] += Math.cos(t * 0.9 + seed) * swirlSpeed * 0.7;
          bArr[i * 3 + 2] += Math.cos(t * 1.2 + seed) * swirlSpeed;
          if (Math.abs(bArr[i * 3]) > 16) bArr[i * 3] *= -0.8;
          if (Math.abs(bArr[i * 3 + 1]) > 10) bArr[i * 3 + 1] *= -0.8;
          if (Math.abs(bArr[i * 3 + 2]) > 16) bArr[i * 3 + 2] *= -0.8;
        }
        bAttr.needsUpdate = true;
      } else {
        bioPoints.visible = false;
      }

      if (phys.depthM > 8.5 && Math.sin(t * 0.17) > 0.996) {
        audioHaptics.playDistantWhaleCall(Math.sin(t * 0.31) * 0.75);
      }
      const curRad = (site.currentDirectionDeg * Math.PI) / 180;
      const driftX = Math.sin(curRad) * site.baseCurrentSpeedMs * 0.018;
      const driftZ = -Math.cos(curRad) * site.baseCurrentSpeedMs * 0.018;
      const posAttr = particleGeo.getAttribute('position') as THREE.BufferAttribute;
      const arr = posAttr.array as Float32Array;
      for (let i = 0; i < particleCount; i++) {
        arr[i * 3] += driftX;
        arr[i * 3 + 1] += 0.012;
        arr[i * 3 + 2] += driftZ;
        if (arr[i * 3] > 80) arr[i * 3] = -80;
        if (arr[i * 3] < -80) arr[i * 3] = 80;
        if (arr[i * 3 + 1] > 0) arr[i * 3 + 1] = -site.maxDepthM;
        if (arr[i * 3 + 2] > 80) arr[i * 3 + 2] = -80;
        if (arr[i * 3 + 2] < -80) arr[i * 3 + 2] = 80;
      }
      posAttr.needsUpdate = true;

      // Animate interactive species + flipper/tail motion + discovery
      camera.getWorldDirection(camDir);
      speciesMeshes.forEach((item) => {
        const { group, instance, basePos, phase, bodyMat, animParts, mixerHolder } = item;
        if (mixerHolder.mixer) mixerHolder.mixer.update(0.016);
        if (instance.species.behavior === 'cruising') {
          const prevX = group.position.x;
          const prevZ = group.position.z;
          const nextX = basePos.x + Math.sin(t * 0.35 + phase) * 6.5;
          const nextZ = basePos.z + Math.cos(t * 0.35 + phase) * 6.5;
          group.position.x = nextX;
          group.position.z = nextZ;
          const rawY = basePos.y + Math.sin(t * 0.7 + phase) * 0.6;
          // Turtles, Manta Rays, and Reef Sharks glide cleanly above coral canopy (never clipping reef)
          const clearanceM = instance.species.id === 'reef-manta' ? 3.4 : 2.9;
          const minPelagicY =
            -site.maxDepthM + 2 + getSeabedHeight(nextX, nextZ, site, entryMethod) + clearanceM;
          group.position.y = Math.max(minPelagicY, rawY);
          const vx = nextX - prevX;
          const vz = nextZ - prevZ;
          if (vx * vx + vz * vz > 1e-7) {
            group.rotation.y = Math.atan2(-vz, vx);
          }
        } else if (instance.species.behavior === 'schooling') {
          const prevX = group.position.x;
          const prevZ = group.position.z;
          const loopAng = t * 0.65 + phase;
          const nextX = basePos.x + Math.sin(loopAng) * 2.8;
          const nextZ = basePos.z + Math.sin(loopAng * 2) * 1.35;
          group.position.x = nextX;
          group.position.z = nextZ;
          group.position.y = basePos.y + Math.cos(t * 0.9 + phase) * 0.7;
          const vx = nextX - prevX;
          const vz = nextZ - prevZ;
          if (vx * vx + vz * vz > 1e-7) {
            group.rotation.y = Math.atan2(-vz, vx);
          }
        } else {
          group.position.y = basePos.y + Math.sin(t * 1.1 + phase) * 0.25;
        }

        // Flap flippers/wings or wag tail
        animParts.forEach((part, idx) => {
          part.rotation.x = Math.sin(t * 3.5 + phase + idx * Math.PI) * 0.35;
        });

        toSpecies.copy(group.position).sub(camera.position);
        const dist = toSpecies.length();
        if (instance.species.id === 'green-sea-turtle' && dist < 2.25 && onTurtleTouch) {
          onTurtleTouch();
        }
        // v4.4.0: Spatial hydrodynamic whoosh when large pelagics pass close
        if (
          dist < 6.8 &&
          (instance.species.id === 'reef-manta' ||
            instance.species.id === 'gray-reef-shark' ||
            instance.species.id === 'green-sea-turtle')
        ) {
          _torchRight.set(1, 0, 0).applyQuaternion(camera.quaternion);
          const stereoPan = THREE.MathUtils.clamp(toSpecies.clone().normalize().dot(_torchRight), -1, 1);
          audioHaptics.playPelagicWhoosh(stereoPan);
        }
        const align = toSpecies.normalize().dot(camDir);
        const isLitByBeam = ctrl.flashlightMode !== 'off' && dist < 24 && align > 0.88;

        if (instance.species.requiresFlashlight) {
          bodyMat.opacity = isLitByBeam ? 0.98 : 0.22;
          bodyMat.emissiveIntensity = isLitByBeam ? 0.55 : 0.02;
        } else {
          bodyMat.emissiveIntensity = isLitByBeam ? 0.35 : 0.15;
        }

        const canDiscover =
          dist < 16 &&
          align > 0.92 &&
          (!instance.species.requiresFlashlight || isLitByBeam);

        if (canDiscover && !discoveredIdsRef.current.has(instance.instanceId)) {
          discoveredIdsRef.current.add(instance.instanceId);
          audioHaptics.playDiscoveryChime();
          if (autoHighlightCount < 6 && phys.elapsedSeconds - lastHighlightAtSec >= 8) {
            pendingHighlightLabel = instance.species.scientificName;
          }
          onSpeciesDiscovered(instance);
        }
      });

      // Animate circling 14-shark vortex
      if (sharkVortexItems.length > 0) {
        for (let si = 0; si < sharkVortexItems.length; si++) {
          const sk = sharkVortexItems[si];
          const ang = sk.angle + t * sk.speed;
          const sx = Math.cos(ang) * sk.radius;
          const sz = vortexCenterZ + Math.sin(ang) * sk.radius;
          const sy = vortexCenterY + sk.yOffset + Math.sin(t * 1.2 + sk.phase) * 0.65;
          sk.group.position.set(sx, sy, sz);
          const tx = -Math.sin(ang);
          const tz = Math.cos(ang);
          sk.group.rotation.set(0, Math.atan2(-tz, tx), Math.sin(t * 3.8 + sk.phase) * 0.05);
        }
      }

      if (composer && !batterySaver) {
        composer.render();
      } else {
        renderer.render(scene, camera);
      }

      // Silent automatic dive highlight side-capture (max 6 frames, 640x360)
      if (
        onAutoHighlightCaptureRef.current &&
        !capturePhotoRequestRef.current &&
        autoHighlightCount < 6 &&
        (pendingHighlightLabel !== null ||
          (phys.elapsedSeconds >= 10 && phys.elapsedSeconds - lastHighlightAtSec >= 28))
      ) {
        try {
          const hlCanvas = document.createElement('canvas');
          hlCanvas.width = 640;
          hlCanvas.height = 360;
          const hctx = hlCanvas.getContext('2d');
          if (hctx) {
            const srcW = renderer.domElement.width;
            const srcH = renderer.domElement.height;
            const srcAspect = srcW / Math.max(1, srcH);
            const dstAspect = 640 / 360;
            let sx = 0;
            let sy = 0;
            let sw = srcW;
            let sh = srcH;
            if (srcAspect > dstAspect) {
              sw = Math.round(srcH * dstAspect);
              sx = Math.round((srcW - sw) / 2);
            } else {
              sh = Math.round(srcW / dstAspect);
              sy = Math.round((srcH - sh) / 2);
            }
            hctx.drawImage(renderer.domElement, sx, sy, sw, sh, 0, 0, 640, 360);
            const mm = String(Math.floor(phys.elapsedSeconds / 60)).padStart(2, '0');
            const ss = String(Math.floor(phys.elapsedSeconds % 60)).padStart(2, '0');
            hctx.fillStyle = 'rgba(2, 16, 28, 0.72)';
            hctx.fillRect(10, 10, 164, 24);
            hctx.fillStyle = '#ef4444';
            hctx.beginPath();
            hctx.arc(22, 22, 4, 0, Math.PI * 2);
            hctx.fill();
            hctx.fillStyle = '#f8fafc';
            hctx.font = 'bold 12px sans-serif';
            hctx.fillText(`REC ${mm}:${ss} · ${phys.depthM.toFixed(1)}m`, 32, 26);

            const capLabel = pendingHighlightLabel || site.name.slice(0, 24);
            hctx.fillStyle = 'rgba(2, 16, 28, 0.68)';
            hctx.fillRect(10, 326, 300, 24);
            hctx.fillStyle = '#bae6fd';
            hctx.font = 'bold 12px sans-serif';
            hctx.fillText(capLabel, 18, 342);

            const dataUrl = hlCanvas.toDataURL('image/jpeg', 0.80);
            autoHighlightCount++;
            lastHighlightAtSec = phys.elapsedSeconds;
            pendingHighlightLabel = null;
            onAutoHighlightCaptureRef.current({
              dataUrl,
              timestampSec: Math.round(phys.elapsedSeconds),
              depthM: Math.round(phys.depthM * 10) / 10,
              label: capLabel,
            });
          }
        } catch {
          pendingHighlightLabel = null;
        }
      }

      if (capturePhotoRequestRef.current) {
        const cb = capturePhotoRequestRef.current;
        capturePhotoRequestRef.current = null;
        // Proposal 3: Fire Dual Underwater Strobe Flash for crisp shot illumination
        strobeFramesLeft = 8;
        strobeLight.position.copy(camera.position);
        strobeLight.intensity = 45;
        if (composer) composer.render();
        else renderer.render(scene, camera);
        try {
          let dataUrl = renderer.domElement.toDataURL('image/jpeg', 0.92);
          // Apply Pro Photo filter + PolarBearDiving Watermark stamp
          const w = renderer.domElement.width;
          const h = renderer.domElement.height;
          const stampCanvas = document.createElement('canvas');
          stampCanvas.width = w;
          stampCanvas.height = h;
          const sctx = stampCanvas.getContext('2d');
          if (sctx) {
            if (photoFilterRef.current === 'red-filter') {
              sctx.filter = 'sepia(0.45) saturate(1.85) hue-rotate(-22deg) contrast(1.08) brightness(1.08)';
            } else if (photoFilterRef.current === 'vivid') {
              sctx.filter = 'saturate(1.95) contrast(1.22) brightness(1.12)';
            }
            sctx.drawImage(renderer.domElement, 0, 0, w, h);
            sctx.filter = 'none';
            const barH = Math.max(28, Math.round(h * 0.055));
            sctx.fillStyle = 'rgba(2, 16, 28, 0.72)';
            sctx.fillRect(0, h - barH, w, barH);
            sctx.fillStyle = '#e0f2fe';
            sctx.font = `700 ${Math.max(12, Math.round(barH * 0.48))}px sans-serif`;
            const wm = `PolarBearDiving · ${site.name.slice(0, 26)} · ${phys.depthM.toFixed(1)}m · ${phys.waterTempC.toFixed(1)}°C`;
            sctx.fillText(wm, 14, h - Math.round(barH * 0.32));
            dataUrl = stampCanvas.toDataURL('image/jpeg', 0.92);
          }
          camera.getWorldDirection(camDir);
          let bestInst: SpawnedSpeciesInstance | null = null;
          let bestAlign = 0.86;
          let bestDist = 25;
          for (const item of speciesMeshes) {
            toSpecies.copy(item.group.position).sub(camera.position);
            const d = toSpecies.length();
            if (d > 24) continue;
            const align = toSpecies.normalize().dot(camDir);
            if (align > bestAlign) {
              bestAlign = align;
              bestDist = d;
              bestInst = item.instance;
            }
          }

          const floorDepth = -site.maxDepthM + 2;
          const teddyPos = new THREE.Vector3(6.5, floorDepth + getSeabedHeight(6.5, -11.5, site, entryMethod) + 1.5, -11.5);
          const toTeddy = teddyPos.sub(camera.position);
          const teddyDist = toTeddy.length();
          const hitTeddyBear = teddyDist < 22 && toTeddy.normalize().dot(camDir) > 0.82;

          const christPos = new THREE.Vector3(0, floorDepth + getSeabedHeight(0, -14, site, entryMethod) + 3.0, -14);
          const toChrist = christPos.sub(camera.position);
          const hitChristStatue =
            site.id === 'christ-of-the-abyss' && toChrist.length() < 24 && toChrist.normalize().dot(camDir) > 0.82;

          let photoScore = 25;
          let framingNote = '蔚藍海底風景照 (+25 分)';
          if (bestInst) {
            const centerBonus = Math.round((bestAlign - 0.85) * 400);
            const distBonus = bestDist < 10 ? 35 : 15;
            const lightBonus = ctrl.flashlightMode !== 'off' ? 25 : 0;
            photoScore = bestInst.species.baseScore + centerBonus + distBonus + lightBonus;
            framingNote = `成功構圖拍到 ${bestInst.species.commonName}！(+${photoScore} 分)`;
          } else if (hitTeddyBear) {
            photoScore = 200;
            framingNote = '🧸 惡搞彩蛋！首次拍到海底巨型泰迪熊！(+200 分)';
          } else if (hitChristStatue) {
            photoScore = 130;
            framingNote = '✝️ 拍到深淵耶穌聖像！(+130 分)';
          }

          cb({
            dataUrl,
            spottedSpecies: bestInst,
            photoScore,
            framingNote,
            hitTeddyBear,
            hitChristStatue,
          });
        } catch {
          // ignore if WebGL readback fails
        }
      }
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      cancelled = true;
      cancelAnimationFrame(rafId);
      domEl.removeEventListener('webglcontextlost', onContextLost);
      domEl.removeEventListener('webglcontextrestored', onContextRestored);
      domEl.removeEventListener('pointerdown', onPointerDown);
      domEl.removeEventListener('dblclick', onDblClick);
      domEl.removeEventListener('wheel', onWheel);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerCancel);
      audioHaptics.stopUnderwaterAmbience();
      window.removeEventListener('deviceorientation', onDeviceOrientation);
      window.removeEventListener('resize', onResize);
      resizeObserver?.disconnect();
      softParticleTex.dispose();
      bioGeo.dispose();
      bioMat.dispose();
      rainRippleGeo.dispose();
      rainRipples.forEach((rp) => rp.mat.dispose());
      blenderPanoTex.dispose();
      fishBatches.forEach((b) => {
        b.tex.dispose();
        b.mat.dispose();
      });
      envGroup.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const mesh = obj as THREE.Mesh;
          mesh.geometry?.dispose();
          if (Array.isArray(mesh.material)) mesh.material.forEach((mm) => mm.dispose());
          else mesh.material?.dispose();
        }
      });
      remoteMap.forEach((entry) => {
        scene.remove(entry.handle.group);
        entry.labelTex.dispose();
        entry.labelMat.dispose();
      });
      remoteMap.clear();
      fishWorker?.terminate();
      suitPatternPbrCache.forEach((p) => p.dispose());
      suitPatternPbrCache.clear();
      neoprenePbr.dispose();
      composer?.dispose();
      renderer.dispose();
      if (domEl.parentNode === container) container.removeChild(domEl);
    };
  }, [site, entryMethod, buddyCount, diverRole, qualityMode]);

  const liveCssFilter =
    photoFilter === 'red-filter'
      ? 'sepia(0.45) saturate(1.85) hue-rotate(-22deg) contrast(1.08) brightness(1.08)'
      : photoFilter === 'vivid'
        ? 'saturate(1.95) contrast(1.22) brightness(1.12)'
        : 'saturate(0.92) hue-rotate(4deg) brightness(0.98)'; // Default natural underwater red-absorption tone

  return (
    <div style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', background: '#020617' }}>
      <div
        ref={mountRef}
        className="scene-canvas-mount"
        style={{ position: 'relative', zIndex: 1, filter: liveCssFilter, transition: 'filter 0.25s ease' }}
        aria-label="360 degree underwater diving view"
      />
      {/* Underwater Mask Lens Vignette, Cold Condensation & Surfacing Droplets */}
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          inset: 0,
          pointerEvents: 'none',
          background: maskColdFog
            ? 'radial-gradient(ellipse at center, rgba(0,0,0,0) 52%, rgba(186,230,253,0.18) 80%, rgba(1,6,18,0.68) 100%)'
            : 'radial-gradient(ellipse at center, rgba(0,0,0,0) 62%, rgba(2,12,27,0.34) 88%, rgba(1,6,18,0.62) 100%)',
          boxShadow: maskColdFog
            ? 'inset 0 0 58px rgba(186, 230, 253, 0.24)'
            : 'inset 0 0 38px rgba(56, 189, 248, 0.14), inset 0 0 14px rgba(244, 63, 94, 0.06)',
          transition: 'background 0.6s ease, box-shadow 0.6s ease',
          overflow: 'hidden',
        }}
      >
        {dropletWaveKey > 0 && (
          <div key={dropletWaveKey} style={{ position: 'absolute', inset: 0 }}>
            {[12, 24, 38, 52, 67, 79, 88].map((leftPct, idx) => (
              <span
                key={leftPct}
                className="mask-droplet"
                style={{
                  left: `${leftPct}%`,
                  top: `${(idx % 3) * 8}%`,
                  animationDelay: `${idx * 0.11}s`,
                }}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
