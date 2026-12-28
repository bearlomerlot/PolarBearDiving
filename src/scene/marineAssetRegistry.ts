import * as THREE from 'three';
import diverGlbUrl from '../assets/diver.glb?inline';
import turtleGlbUrl from '../assets/turtle.glb?inline';
import reefCoralGlbUrl from '../assets/reef_coral.glb?inline';
import reefFishGlbUrl from '../assets/reef_fish.glb?inline';
import { extractGlbMeshGeometry, instantiateNormalizedGlb } from './glbInlineCache';

/**
 * Auto-discovers any `.glb` files placed in `src/assets/models/` and inlines them
 * as Base64 data URIs into the standalone HTML build. Missing files simply
 * resolve to `undefined` and fall back cleanly to built-in `.glb` or procedural 3D meshes.
 */
const optionalModels = import.meta.glob('../assets/models/*.glb', {
  query: '?inline',
  import: 'default',
  eager: true,
}) as Record<string, string>;

function resolveOptionalModel(filename: string): string | null {
  return optionalModels[`../assets/models/${filename}`] ?? null;
}

export type MarineGlbCategory = 'diver' | 'fish' | 'coral' | 'creature' | 'terrain';

export type MarineGlbKey =
  | 'diver'
  | 'fishChromis'
  | 'fishAngelfish'
  | 'fishButterfly'
  | 'fishLionfish'
  | 'fishGlassfish'
  | 'coralStaghornOrange'
  | 'coralBrainYellow'
  | 'coralSeafanPink'
  | 'coralTableTeal'
  | 'coralAnemonePurple'
  | 'turtle'
  | 'mantaRay'
  | 'reefShark'
  | 'hammerheadShark'
  | 'morayEel'
  | 'nudibranch'
  | 'seabedRock'
  | 'seaRock2'
  | 'seaCave'
  | 'seabedSand'
  | 'diveBoat'
  | 'shipwreck'
  | 'christAbyss'
  | 'particleWave'
  | 'oceanSurface'
  | 'bubbles2'
  | 'teddyBear'
  | 'shoreCoast'
  | 'oceanWave'
  | 'sandCrab'
  | 'seaCucumber'
  | 'seaUrchin'
  | 'seahorse'
  | 'giantShell'
  | 'seaCaveTunnel'
  | 'cargoShipwreck'
  | 'artificialReef'
  | 'dsmbAnim';

export interface MarineGlbSpec {
  key: MarineGlbKey;
  category: MarineGlbCategory;
  labelZh: string;
  recommendedPath: string;
  maxTriangles: number;
  recommendedTextureSize: string;
  orientationAndNodes: string;
  inlinedUrl: string | null;
  fallbackUrl: string | null;
}

/**
 * Complete 6-category (18-slot) `.glb` manifest for single-file mobile/tablet builds.
 * Drop matching `.glb` files into `src/assets/models/` and run `npm.cmd run build:singlefile`.
 */
export const MARINE_GLB_SPECS: Record<MarineGlbKey, MarineGlbSpec> = {
  // 1. Diver (1)
  diver: {
    key: 'diver',
    category: 'diver',
    labelZh: '潛水員（Trim 姿態＋蛙踢／自由踢關節）',
    recommendedPath: 'src/assets/diver.glb',
    maxTriangles: 4500,
    recommendedTextureSize: '512x512',
    orientationAndNodes: 'Horizontal Trim (+Z/-Z), nodes Knee_L, Knee_R, Fin_L, Fin_R (or animation clip)',
    inlinedUrl: diverGlbUrl,
    fallbackUrl: null,
  },

  // 2. Five Fish Species (5)
  fishChromis: {
    key: 'fishChromis',
    category: 'fish',
    labelZh: '藍綠光鰓雀鯛（魚球主力）',
    recommendedPath: 'src/assets/models/fish_chromis.glb',
    maxTriangles: 450,
    recommendedTextureSize: '256x256',
    orientationAndNodes: 'Head +X, Dorsal +Y, length [-0.5, 0.5] for GPU InstancedMesh + GLSL swim',
    inlinedUrl: null,
    fallbackUrl: reefFishGlbUrl,
  },
  fishAngelfish: {
    key: 'fishAngelfish',
    category: 'fish',
    labelZh: '皇后神仙（條紋蓋刺魚）',
    recommendedPath: 'src/assets/models/fish_angelfish.glb',
    maxTriangles: 1200,
    recommendedTextureSize: '512x512',
    orientationAndNodes: 'Head +X, Dorsal +Y, tall disc profile for reef cruising / schooling',
    inlinedUrl: resolveOptionalModel('fish_angelfish.glb'),
    fallbackUrl: reefFishGlbUrl,
  },
  fishButterfly: {
    key: 'fishButterfly',
    category: 'fish',
    labelZh: '人字蝶（細紋蝴蝶魚）',
    recommendedPath: 'src/assets/models/fish_butterfly.glb',
    maxTriangles: 1000,
    recommendedTextureSize: '512x512',
    orientationAndNodes: 'Head +X, Dorsal +Y, pointed snout & yellow-black stripes',
    inlinedUrl: resolveOptionalModel('fish_butterfly.glb'),
    fallbackUrl: reefFishGlbUrl,
  },
  fishLionfish: {
    key: 'fishLionfish',
    category: 'fish',
    labelZh: '獅子魚（放射鰭條）',
    recommendedPath: 'src/assets/models/fish_lionfish.glb',
    maxTriangles: 1800,
    recommendedTextureSize: '512x512',
    orientationAndNodes: 'Head +X, Dorsal +Y, fanned pectoral spines',
    inlinedUrl: resolveOptionalModel('fish_lionfish.glb'),
    fallbackUrl: reefFishGlbUrl,
  },
  fishGlassfish: {
    key: 'fishGlassfish',
    category: 'fish',
    labelZh: '黃金玻璃魚（銀金魚球群）',
    recommendedPath: 'src/assets/models/fish_glassfish.glb',
    maxTriangles: 450,
    recommendedTextureSize: '256x256',
    orientationAndNodes: 'Head +X, Dorsal +Y, slender baitball body',
    inlinedUrl: resolveOptionalModel('fish_glassfish.glb'),
    fallbackUrl: reefFishGlbUrl,
  },

  // 3. Five Vibrant Coral Colors / Morphologies (5)
  coralStaghornOrange: {
    key: 'coralStaghornOrange',
    category: 'coral',
    labelZh: '鹿角珊瑚（珊瑚橘）',
    recommendedPath: 'src/assets/models/coral_staghorn_orange.glb',
    maxTriangles: 1500,
    recommendedTextureSize: '512x512',
    orientationAndNodes: 'Bottom-center origin (Y=0) for InstancedMesh seabed grounding',
    inlinedUrl: resolveOptionalModel('coral_staghorn_orange.glb'),
    fallbackUrl: reefCoralGlbUrl,
  },
  coralBrainYellow: {
    key: 'coralBrainYellow',
    category: 'coral',
    labelZh: '腦紋圓丘珊瑚（亮黃）',
    recommendedPath: 'src/assets/models/coral_brain_yellow.glb',
    maxTriangles: 1200,
    recommendedTextureSize: '512x512',
    orientationAndNodes: 'Bottom-center origin (Y=0), grooved dome surface',
    inlinedUrl: resolveOptionalModel('coral_brain_yellow.glb'),
    fallbackUrl: reefCoralGlbUrl,
  },
  coralSeafanPink: {
    key: 'coralSeafanPink',
    category: 'coral',
    labelZh: '柳珊瑚海扇（桃紅／粉紫）',
    recommendedPath: 'src/assets/models/coral_seafan_pink.glb',
    maxTriangles: 1200,
    recommendedTextureSize: '512x512',
    orientationAndNodes: 'Bottom-center origin (Y=0), branching fan silhouette',
    inlinedUrl: resolveOptionalModel('coral_seafan_pink.glb'),
    fallbackUrl: reefCoralGlbUrl,
  },
  coralTableTeal: {
    key: 'coralTableTeal',
    category: 'coral',
    labelZh: '桌形軸孔珊瑚（青綠）',
    recommendedPath: 'src/assets/models/coral_table_teal.glb',
    maxTriangles: 1500,
    recommendedTextureSize: '512x512',
    orientationAndNodes: 'Bottom-center origin (Y=0), layered table plates',
    inlinedUrl: resolveOptionalModel('coral_table_teal.glb'),
    fallbackUrl: reefCoralGlbUrl,
  },
  coralAnemonePurple: {
    key: 'coralAnemonePurple',
    category: 'coral',
    labelZh: '軟珊瑚／海葵叢（紫紅）',
    recommendedPath: 'src/assets/models/coral_anemone_purple.glb',
    maxTriangles: 1400,
    recommendedTextureSize: '512x512',
    orientationAndNodes: 'Bottom-center origin (Y=0), tentacle cluster',
    inlinedUrl: resolveOptionalModel('coral_anemone_purple.glb'),
    fallbackUrl: reefCoralGlbUrl,
  },

  // 4. Five Other Marine Creatures (5)
  turtle: {
    key: 'turtle',
    category: 'creature',
    labelZh: '綠蠵龜',
    recommendedPath: 'src/assets/turtle.glb',
    maxTriangles: 3500,
    recommendedTextureSize: '512x512',
    orientationAndNodes: 'Head +X, Dorsal +Y, optional Flipper_FL / Flipper_FR nodes',
    inlinedUrl: turtleGlbUrl,
    fallbackUrl: null,
  },
  mantaRay: {
    key: 'mantaRay',
    category: 'creature',
    labelZh: '鬼蝠魟／斑點鷹魟',
    recommendedPath: 'src/assets/models/manta_ray.glb',
    maxTriangles: 3000,
    recommendedTextureSize: '512x512',
    orientationAndNodes: 'Head +X, Dorsal +Y, optional Wing_L / Wing_R nodes (3D procedural ray fallback)',
    inlinedUrl: resolveOptionalModel('manta_ray.glb'),
    fallbackUrl: null,
  },
  reefShark: {
    key: 'reefShark',
    category: 'creature',
    labelZh: '灰礁鯊',
    recommendedPath: 'src/assets/models/reef_shark.glb',
    maxTriangles: 2800,
    recommendedTextureSize: '512x512',
    orientationAndNodes: 'Head +X, Dorsal +Y, optional Tail node (3D procedural shark fallback)',
    inlinedUrl: resolveOptionalModel('reef_shark.glb'),
    fallbackUrl: null,
  },
  hammerheadShark: {
    key: 'hammerheadShark',
    category: 'creature',
    labelZh: '雙髻鯊',
    recommendedPath: 'src/assets/models/hammerhead_shark.glb',
    maxTriangles: 3000,
    recommendedTextureSize: '256x256',
    orientationAndNodes: 'Head +X, Dorsal +Y, great hammerhead cruising pelagic',
    inlinedUrl: resolveOptionalModel('hammerhead_shark.glb'),
    fallbackUrl: null,
  },
  morayEel: {
    key: 'morayEel',
    category: 'creature',
    labelZh: '巨型鯙／海鰻',
    recommendedPath: 'src/assets/models/moray_eel.glb',
    maxTriangles: 2200,
    recommendedTextureSize: '512x512',
    orientationAndNodes: 'Head +X, Dorsal +Y, sinuous crevice body',
    inlinedUrl: resolveOptionalModel('moray_eel.glb'),
    fallbackUrl: null,
  },
  nudibranch: {
    key: 'nudibranch',
    category: 'creature',
    labelZh: '藍龍海蛞蝓',
    recommendedPath: 'src/assets/models/nudibranch.glb',
    maxTriangles: 1800,
    recommendedTextureSize: '512x512',
    orientationAndNodes: 'Head +X, Dorsal +Y, rhinophores & gill plume detail',
    inlinedUrl: resolveOptionalModel('nudibranch.glb'),
    fallbackUrl: null,
  },

  // 5 & 6. Seabed Rock & Sand Terrain (2)
  seabedRock: {
    key: 'seabedRock',
    category: 'terrain',
    labelZh: '海底礁石／岩壁群',
    recommendedPath: 'src/assets/models/seabed_rock.glb',
    maxTriangles: 3500,
    recommendedTextureSize: '512x512',
    orientationAndNodes: 'Bottom-center origin (Y=0) for InstancedMesh reef outcrops',
    inlinedUrl: resolveOptionalModel('seabed_rock.glb'),
    fallbackUrl: null,
  },
  seaRock2: {
    key: 'seaRock2',
    category: 'terrain',
    labelZh: '海蝕斷層礁岩',
    recommendedPath: 'src/assets/models/sea_rock_2.glb',
    maxTriangles: 3500,
    recommendedTextureSize: '128x128',
    orientationAndNodes: 'Bottom-center origin (Y=0) for broad rock & drop-off outcrops',
    inlinedUrl: resolveOptionalModel('sea_rock_2.glb'),
    fallbackUrl: null,
  },
  seaCave: {
    key: 'seaCave',
    category: 'terrain',
    labelZh: '海底洞窟地形',
    recommendedPath: 'src/assets/models/sea_cave.glb',
    maxTriangles: 6000,
    recommendedTextureSize: '128x128',
    orientationAndNodes: 'Underwater cave arch/tunnel grounded on seabed',
    inlinedUrl: resolveOptionalModel('sea_cave.glb'),
    fallbackUrl: null,
  },
  seabedSand: {
    key: 'seabedSand',
    category: 'terrain',
    labelZh: '細緻波紋沙地地形塊',
    recommendedPath: 'src/assets/models/seabed_sand.glb',
    maxTriangles: 4000,
    recommendedTextureSize: '512x512',
    orientationAndNodes: 'Flat/rippled seabed patch centered at origin, Y=0 surface',
    inlinedUrl: resolveOptionalModel('seabed_sand.glb'),
    fallbackUrl: null,
  },
  diveBoat: {
    key: 'diveBoat',
    category: 'terrain',
    labelZh: '船潛潛水船與船艙',
    recommendedPath: 'src/assets/models/dive_boat.glb',
    maxTriangles: 8000,
    recommendedTextureSize: '256x256',
    orientationAndNodes: 'Surface dive boat hull/deck placed at Y=0 water surface',
    inlinedUrl: resolveOptionalModel('dive_boat.glb'),
    fallbackUrl: null,
  },
  shipwreck: {
    key: 'shipwreck',
    category: 'terrain',
    labelZh: '海底沉船模型',
    recommendedPath: 'src/assets/models/shipwreck.glb',
    maxTriangles: 8000,
    recommendedTextureSize: '128x128',
    orientationAndNodes: 'Sunken shipwreck hull resting on seabed',
    inlinedUrl: resolveOptionalModel('shipwreck.glb'),
    fallbackUrl: null,
  },
  christAbyss: {
    key: 'christAbyss',
    category: 'terrain',
    labelZh: '深淵耶穌聖像',
    recommendedPath: 'src/assets/models/christ_of_the_abyss.glb',
    maxTriangles: 8000,
    recommendedTextureSize: '128x128',
    orientationAndNodes: 'Christ of the Abyss underwater statue grounded on seabed',
    inlinedUrl: resolveOptionalModel('christ_of_the_abyss.glb'),
    fallbackUrl: null,
  },
  particleWave: {
    key: 'particleWave',
    category: 'terrain',
    labelZh: '動態粒子海浪水面',
    recommendedPath: 'src/assets/models/particle_wave.glb',
    maxTriangles: 6000,
    recommendedTextureSize: '128x128',
    orientationAndNodes: 'Water surface wave layer blending sky/surface transition',
    inlinedUrl: resolveOptionalModel('particle_wave.glb'),
    fallbackUrl: null,
  },
  oceanSurface: {
    key: 'oceanSurface',
    category: 'terrain',
    labelZh: '海面光影水流層',
    recommendedPath: 'src/assets/models/ocean_surface.glb',
    maxTriangles: 5000,
    recommendedTextureSize: '128x128',
    orientationAndNodes: 'Overhead ocean surface light/ripple layer',
    inlinedUrl: resolveOptionalModel('ocean_surface.glb'),
    fallbackUrl: null,
  },
  bubbles2: {
    key: 'bubbles2',
    category: 'terrain',
    labelZh: '潛水吐氣氣泡群',
    recommendedPath: 'src/assets/models/bubbles_2.glb',
    maxTriangles: 2000,
    recommendedTextureSize: '128x128',
    orientationAndNodes: 'Regulator exhale bubble cluster',
    inlinedUrl: resolveOptionalModel('bubbles_2.glb'),
    fallbackUrl: null,
  },
  teddyBear: {
    key: 'teddyBear',
    category: 'terrain',
    labelZh: '海底巨型泰迪熊彩蛋',
    recommendedPath: 'src/assets/models/teddy_bear.glb',
    maxTriangles: 4000,
    recommendedTextureSize: '128x128',
    orientationAndNodes: 'Giant teddy bear seated on seabed (2x diver height)',
    inlinedUrl: resolveOptionalModel('teddy_bear.glb'),
    fallbackUrl: null,
  },
  shoreCoast: {
    key: 'shoreCoast',
    category: 'terrain',
    labelZh: '岸潛沿岸礁石沙灘地形',
    recommendedPath: 'src/assets/models/shore_coast.glb',
    maxTriangles: 8500,
    recommendedTextureSize: '256x256',
    orientationAndNodes: 'Coastal entry reef/beach slope',
    inlinedUrl: resolveOptionalModel('shore_coast.glb'),
    fallbackUrl: null,
  },
  sandCrab: {
    key: 'sandCrab',
    category: 'creature',
    labelZh: '沙地小螃蟹',
    recommendedPath: 'src/assets/models/sand_crab.glb',
    maxTriangles: 1500,
    recommendedTextureSize: '256x256',
    orientationAndNodes: 'Scuttling seabed crab',
    inlinedUrl: resolveOptionalModel('sand_crab.glb'),
    fallbackUrl: null,
  },
  seaCucumber: {
    key: 'seaCucumber',
    category: 'creature',
    labelZh: '沙地海參',
    recommendedPath: 'src/assets/models/sea_cucumber.glb',
    maxTriangles: 1200,
    recommendedTextureSize: '256x256',
    orientationAndNodes: 'Benthic sea cucumber',
    inlinedUrl: resolveOptionalModel('sea_cucumber.glb'),
    fallbackUrl: null,
  },
  seaUrchin: {
    key: 'seaUrchin',
    category: 'creature',
    labelZh: '礁岩海膽',
    recommendedPath: 'src/assets/models/sea_urchin.glb',
    maxTriangles: 1800,
    recommendedTextureSize: '256x256',
    orientationAndNodes: 'Spiny sea urchin',
    inlinedUrl: resolveOptionalModel('sea_urchin.glb'),
    fallbackUrl: null,
  },
  seahorse: {
    key: 'seahorse',
    category: 'creature',
    labelZh: '海馬',
    recommendedPath: 'src/assets/models/seahorse.glb',
    maxTriangles: 1200,
    recommendedTextureSize: '256x256',
    orientationAndNodes: 'Upright seahorse',
    inlinedUrl: resolveOptionalModel('seahorse.glb'),
    fallbackUrl: null,
  },
  giantShell: {
    key: 'giantShell',
    category: 'creature',
    labelZh: '海底貝殼／硨磲貝',
    recommendedPath: 'src/assets/models/giant_shell.glb',
    maxTriangles: 1000,
    recommendedTextureSize: '256x256',
    orientationAndNodes: 'Open bivalve shell on sand',
    inlinedUrl: resolveOptionalModel('giant_shell.glb'),
    fallbackUrl: null,
  },
  seaCaveTunnel: {
    key: 'seaCaveTunnel',
    category: 'terrain',
    labelZh: '12米可穿越海蝕洞隧道',
    recommendedPath: 'src/assets/models/sea_cave_tunnel.glb',
    maxTriangles: 3000,
    recommendedTextureSize: '256x256',
    orientationAndNodes: 'Open-ended 12m swim-through tunnel',
    inlinedUrl: resolveOptionalModel('sea_cave_tunnel.glb'),
    fallbackUrl: null,
  },
  cargoShipwreck: {
    key: 'cargoShipwreck',
    category: 'terrain',
    labelZh: '大型貨船沈船（珊瑚附著）',
    recommendedPath: 'src/assets/models/cargo_shipwreck.glb',
    maxTriangles: 4500,
    recommendedTextureSize: '256x256',
    orientationAndNodes: '44m cargo freighter wreck',
    inlinedUrl: resolveOptionalModel('cargo_shipwreck.glb'),
    fallbackUrl: null,
  },
  artificialReef: {
    key: 'artificialReef',
    category: 'terrain',
    labelZh: '人工魚礁模組',
    recommendedPath: 'src/assets/models/artificial_reef.glb',
    maxTriangles: 1500,
    recommendedTextureSize: '256x256',
    orientationAndNodes: 'Hollow concrete artificial reef ball',
    inlinedUrl: resolveOptionalModel('artificial_reef.glb'),
    fallbackUrl: null,
  },
  dsmbAnim: {
    key: 'dsmbAnim',
    category: 'terrain',
    labelZh: '施放浮力帶 2 秒動畫',
    recommendedPath: 'src/assets/models/dsmb_anim.glb',
    maxTriangles: 800,
    recommendedTextureSize: '128x128',
    orientationAndNodes: '2s animated DSMB deployment',
    inlinedUrl: resolveOptionalModel('dsmb_anim.glb'),
    fallbackUrl: null,
  },
  oceanWave: {
    key: 'oceanWave',
    category: 'terrain',
    labelZh: '動態海浪水面模型',
    recommendedPath: 'src/assets/models/ocean_wave.glb',
    maxTriangles: 5000,
    recommendedTextureSize: '256x256',
    orientationAndNodes: 'Animated surface wave mesh at Y=0',
    inlinedUrl: resolveOptionalModel('ocean_wave.glb'),
    fallbackUrl: null,
  },
};

export function getMarineGlbEffectiveUrl(key: MarineGlbKey): string | null {
  const spec = MARINE_GLB_SPECS[key];
  return spec.inlinedUrl ?? spec.fallbackUrl;
}

/**
 * Verified yaw rotations (radians around +Y) required to align each swimming creature GLB's
 * head strictly along the simulator's universal forward axis (+X, where rotation.y = atan2(-vz, vx)).
 * Derived from GLTF scene-graph world bone & vertex hierarchy audits.
 */
export const MARINE_GLB_HEAD_YAW_RAD: Partial<Record<MarineGlbKey, number>> = {
  fishChromis: 0,
  fishGlassfish: 0,
  fishAngelfish: Math.PI,      // Bone001 head at -X, Bone008 tail at +X -> flip 180°
  fishLionfish: Math.PI,       // Wide pectoral fan/head at -X, narrow tail at +X -> flip 180°
  fishButterfly: Math.PI / 2,  // Head/mouth at +Z, tail at -Z -> rotate +90° to +X
  mantaRay: Math.PI / 2,       // Cephalic lobes at +Z, whip tail at -Z -> rotate +90° to +X
  reefShark: Math.PI / 2,      // Head/eyes at +Z, body/tail at -Z -> rotate +90° to +X
  hammerheadShark: Math.PI / 2,// Head/jaw/eyes at +Z, tail at -Z -> rotate +90° to +X
  turtle: -Math.PI / 2,        // Head at -Z, tail at +Z -> rotate -90° to +X
  morayEel: 0,                 // Head joint1 at +X end, tail joint18 at -X end
};

export function getMarineGlbHeadYawRad(key: MarineGlbKey): number {
  return MARINE_GLB_HEAD_YAW_RAD[key] ?? 0;
}

/**
 * Attempts to instantiate a registered `.glb` asset by key (preferring user-supplied
 * `src/assets/models/*.glb`, then built-in fallback `.glb`); returns null if neither exists
 * or parsing fails so callers cleanly keep their procedural 3D mesh.
 */
export async function tryInstantiateMarineGlb(
  key: MarineGlbKey,
  targetSizeM: number,
  options?: { yawOffsetRad?: number; groundAtZero?: boolean }
): Promise<{ model: THREE.Object3D; animations: THREE.AnimationClip[]; isCustom: boolean } | null> {
  const spec = MARINE_GLB_SPECS[key];
  const url = getMarineGlbEffectiveUrl(key);
  if (!url) return null;
  try {
    const resolvedYaw = options?.yawOffsetRad ?? getMarineGlbHeadYawRad(key);
    const res = await instantiateNormalizedGlb(url, targetSizeM, {
      ...options,
      yawOffsetRad: resolvedYaw,
    });
    return { ...res, isCustom: Boolean(spec.inlinedUrl) };
  } catch (err) {
    console.warn(`[MarineAssetRegistry] Failed to instantiate ${key}, using fallback:`, err);
    return null;
  }
}

/**
 * Extracts shared BufferGeometry for GPU InstancedMesh rendering from a registered `.glb`.
 */
export async function tryExtractMarineGlbGeometry(
  key: MarineGlbKey,
  preferCustomOnly = false,
  groundAtZero = false
): Promise<THREE.BufferGeometry | null> {
  const spec = MARINE_GLB_SPECS[key];
  const url = preferCustomOnly ? spec.inlinedUrl : getMarineGlbEffectiveUrl(key);
  if (!url) return null;
  return extractGlbMeshGeometry(url, { groundAtZero });
}
