import { DiveSite, EntryMethod } from '../types/dive';

export interface ReefObstacle {
  id: string;
  x: number;
  y: number;
  z: number;
  radius: number;
}

/**
 * Shared seabed elevation function used by both the 3D terrain mesh
 * and diver-vs-seabed/reef collision detection.
 */
export function getSeabedHeight(
  x: number,
  z: number,
  site: DiveSite,
  entryMethod: EntryMethod
): number {
  let y = 0;

  // Phase 6: Bilinearly interpolate 5x5 real nautical-chart bathymetry grid when present
  if (site.bathymetryGrid && site.bathymetryGrid.length === 25) {
    const spanHalf = 70;
    const gx = Math.max(0, Math.min(3.999, ((x + spanHalf) / (spanHalf * 2)) * 4));
    const gz = Math.max(0, Math.min(3.999, ((z + spanHalf) / (spanHalf * 2)) * 4));
    const ix = Math.floor(gx);
    const iz = Math.floor(gz);
    const tx = gx - ix;
    const tz = gz - iz;
    const g = site.bathymetryGrid;
    const h00 = g[iz * 5 + ix];
    const h10 = g[iz * 5 + ix + 1];
    const h01 = g[(iz + 1) * 5 + ix];
    const h11 = g[(iz + 1) * 5 + ix + 1];
    const interp = (h00 * (1 - tx) + h10 * tx) * (1 - tz) + (h01 * (1 - tx) + h11 * tx) * tz;
    const microRelief =
      Math.sin(x * 0.16 + z * 0.12) * 0.65 + Math.cos(x * 0.24 - z * 0.19) * 0.35;
    // Clamp gently so extreme walls/blue-hole shafts never clip past safe bounds
    y = Math.max(-14.5, Math.min(12.5, interp + microRelief));
    if (entryMethod === 'shore' && z > 2) {
      y += Math.min(site.maxDepthM - 2.5, (z - 2) * 0.85);
    }
    return y;
  }

  if (site.id === 'orchid-island-wreck') {
    // Broad gently sloping white coral-sand bay for the 1983 MV Korean Castle bulk carrier
    const r = Math.hypot(x, z + 30);
    const outerRim = r > 42 ? Math.min(5.5, (r - 42) * 0.22) : 0;
    y = -2.2 - z * 0.045 + Math.sin(x * 0.18) * 0.35 + Math.cos(z * 0.16) * 0.35 + outerRim;
    if (entryMethod === 'shore' && z > 2) y += Math.min(site.maxDepthM - 2.5, (z - 2) * 0.85);
    return y;
  }
  if (site.id === 'green-island-shihlang') {
    // Tiered coral reef flat opening into a sandy steel-reef basin at (12, -16)
    const basinDist = Math.hypot(x - 12, z + 16);
    const basin = -2.8 * Math.exp(-(basinDist * basinDist) / 140);
    const tier = Math.floor(Math.sin(z * 0.12) * 1.6) * 0.9;
    y = tier + basin + Math.cos(x * 0.14) * 0.7;
    if (entryMethod === 'shore' && z > 2) y += Math.min(site.maxDepthM - 2.5, (z - 2) * 0.85);
    return y;
  }
  if (site.id === 'yonaguni-monument') {
    // Stepped megalithic sandstone terraces flanked by deep drop-off on +X
    const terrace = Math.floor((z + 24) / 7.5) * 1.85;
    const dropX = -5.5 * (1 + Math.tanh((x - 12) * 0.42));
    y = Math.max(-7.5, Math.min(6.5, terrace)) + dropX + Math.sin(x * 0.15) * 0.35;
    if (entryMethod === 'shore' && z > 2) y += Math.min(site.maxDepthM - 2.5, (z - 2) * 0.85);
    return y;
  }
  if (site.id === 'silfra-fissure') {
    // Narrow twin vertical basalt tectonic rift canyon (central floor -5.8..+5.8 stays open)
    const ax = Math.abs(x);
    const riftWall = ax > 5.8 ? Math.min(11.0, (ax - 5.8) * 1.65) : 0;
    const floorCobble = Math.sin(z * 0.25 + x * 0.35) * 0.45;
    y = -3.8 + riftWall + floorCobble;
    if (entryMethod === 'shore' && z > 2) y += Math.min(site.maxDepthM - 2.5, (z - 2) * 0.85);
    return y;
  }
  if (site.id === 'lake-motosu-altitude') {
    // Smooth Mt. Fuji volcanic lava slope descending along -Z with discrete lava-flow ledges
    const lavaSlope = Math.max(-9.0, Math.min(8.0, z * 0.24));
    const ledges = Math.floor(Math.sin(z * 0.16) * 1.4) * 0.85;
    y = lavaSlope + ledges + Math.cos(x * 0.12) * 0.65;
    if (entryMethod === 'shore' && z > 2) y += Math.min(site.maxDepthM - 2.5, (z - 2) * 0.85);
    return y;
  }
  if (site.id === 'mikomoto-hammerheads' || site.id === 'tateyama-shark-scramble') {
    // Rugged wave-carved submerged rocky pinnacles rising from open-water flats
    const p1 = 5.2 * Math.exp(-(Math.pow(x + 12, 2) + Math.pow(z + 20, 2)) / 95);
    const p2 = 4.6 * Math.exp(-(Math.pow(x - 14, 2) + Math.pow(z + 26, 2)) / 110);
    const p3 = 3.4 * Math.exp(-(Math.pow(x, 2) + Math.pow(z + 10, 2)) / 80);
    y = -2.8 + p1 + p2 + p3 + Math.sin(x * 0.14 + z * 0.12) * 0.8;
    if (entryMethod === 'shore' && z > 2) y += Math.min(site.maxDepthM - 2.5, (z - 2) * 0.85);
    return y;
  }

  if (site.isRandomSite) {
    // Randomized multi-feature seabed with 14m-24m vertical terrain relief
    y =
      Math.sin(x * 0.065 + 1.1) * 6.5 +
      Math.cos(z * 0.075 - 0.7) * 5.8 +
      Math.sin((x - z) * 0.14) * 2.6 -
      Math.exp(-((x + 12) * (x + 12) + (z + 18) * (z + 18)) / 280) * 7.5;
  } else if (site.topography === 'steep-wall') {
    // Dramatic 20m-26m vertical drop-off cliff wall on -X side plunging into deep abyss on +X
    const wallSlope = Math.tanh((-x - 6) * 0.18) * 11.5;
    const ledges = Math.sin(z * 0.11) * 2.6 + Math.cos(x * 0.16 + z * 0.08) * 1.6;
    y = wallSlope + ledges;
  } else if (site.topography === 'shipwreck') {
    // 14m-18m deep saucer wreck crater surrounded by raised rocky perimeter rim
    const r = Math.hypot(x, z + 14);
    const crater = -7.5 * Math.exp(-(r * r) / 520) + 6.2 * Math.exp(-Math.pow(r - 30, 2) / 180);
    y = crater + Math.sin(x * 0.1) * 1.6 + Math.cos(z * 0.1) * 1.5;
  } else if (site.topography === 'kelp-forest') {
    // 12m-16m rolling parallel rocky ridges & deep kelp gullies
    y =
      Math.sin(x * 0.14) * 5.8 +
      Math.cos(z * 0.1 + x * 0.05) * 3.8 +
      Math.sin((x + z) * 0.2) * 1.5;
  } else if (site.id === 'kenting-outlet') {
    // Matches Kenting Outlet 140m Blender topography: meandering sandy channel + twin reef ridges + outer drop-off
    const meanderX = x - Math.sin(z * 0.065) * 6.5;
    const ridgeMask = 1.0 - Math.exp(-(meanderX * meanderX) / 115.0);
    const ridgeHeight =
      ridgeMask *
      (4.8 +
        Math.sin(x * 0.14 + z * 0.12) * 1.4 +
        Math.cos(x * 0.22 - z * 0.18) * 0.8);
    const sandRipples = (1.0 - ridgeMask) * 0.15 * Math.sin(z * 1.2 + meanderX * 0.3);
    const shoreSlope = Math.max(0.0, (z - 26.0) * 0.32);
    const dropOff = -10.5 * (0.5 * (1.0 + Math.tanh((-z - 34.0) * 0.2)));
    // Intersecting diagonal shear canyon & stepped reef fault shelves
    const diagFault = -3.4 * (0.5 * (1.0 + Math.tanh((x * 0.72 + z * 0.68 - 22.0) * 0.35)));
    const crossGully = -2.8 * Math.exp(-Math.pow(x * 0.6 - z * 0.8 + 8.0, 2) / 48.0);
    // +8.5m plateau lift so Kenting Outlet's shallow coral garden sits at 9m-15m right under the 8m spawn
    y = 8.5 + ridgeHeight + sandRipples + shoreSlope + dropOff + diagFault + crossGully;
  } else if (site.topography === 'cold-fjord') {
    // 18m-24m jagged V-shaped basalt fjord canyon with stepped rock shelves
    const canyon = Math.min(14.0, Math.abs(x * 0.42)) - 6.5;
    const steps = Math.floor(Math.sin(z * 0.11) * 2.8) * 1.25;
    y = canyon + steps + Math.cos(x * 0.2 + z * 0.17) * 1.8;
  } else {
    // 'coral-reef': 12m-18m twin coral plateau terraces divided by a deep sandy canyon channel
    const channel = -6.2 * Math.exp(-Math.pow(x - Math.sin(z * 0.08) * 11, 2) / 88);
    const terraces = Math.sin(x * 0.08) * 4.5 + Math.cos(z * 0.09) * 4.2 + Math.sin((x + z) * 0.18) * 1.4;
    y = channel + terraces;
  }

  // Every generic dive site includes a broad sloped reef incline + criss-crossing fault drop-offs
  if (site.id !== 'kenting-outlet' && site.topography !== 'steep-wall') {
    const broadSlope = Math.max(-9.0, Math.min(9.0, -x * 0.13 - z * 0.09));
    const bigFaultDrop =
      -6.8 * (1 + Math.tanh((x - 16) * 0.45)) -
      4.2 * (1 + Math.tanh((-z - 28) * 0.4)) -
      4.8 * (1 + Math.tanh((x * 0.72 + z * 0.68 - 18) * 0.38));
    const crossFissure = -4.2 * Math.exp(-Math.pow(x * 0.65 - z * 0.76 - 10, 2) / 52);
    const steppedTerrace = Math.floor(Math.sin(x * 0.09 - z * 0.07) * 2.2) * 1.1;
    y += broadSlope * 0.55 + bigFaultDrop + crossFissure + steppedTerrace;
  }

  if (entryMethod === 'shore' && z > 2) {
    y += Math.min(site.maxDepthM - 2.5, (z - 2) * 0.85);
  }
  return y;
}

/**
 * Returns deterministic 3D collision spheres for all coral bommies and reef landmarks
 * so the diver is physically blocked and penalized when crashing into reefs.
 */
export function getReefObstacles(
  site: DiveSite,
  entryMethod: EntryMethod
): ReefObstacle[] {
  const floorDepth = -site.maxDepthM + 2;
  const obstacles: ReefObstacle[] = [];

  // 72 coral bommies / table corals spread across 3x expanded map
  for (let i = 0; i < 72; i++) {
    const angle = (i / 72) * Math.PI * 2 + (i % 3) * 0.2;
    const dist = 10 + (i % 10) * 10.5;
    const cx = Math.cos(angle) * dist;
    const cz = Math.sin(angle) * dist - 10;
    const groundY = floorDepth + getSeabedHeight(cx, cz, site, entryMethod);
    obstacles.push({
      id: `bommie-${i}`,
      x: cx,
      y: groundY + 0.75,
      z: cz,
      radius: i % 3 === 0 ? 1.55 : 1.2,
    });
  }

  // Massive rock monolith plateau present on every dive site
  const megaX = -15;
  const megaZ = -18;
  obstacles.push({
    id: 'mega-rock-plateau',
    x: megaX,
    y: floorDepth + getSeabedHeight(megaX, megaZ, site, entryMethod) + 3.2,
    z: megaZ,
    radius: 6.4,
  });

  // Impassable sea_rock_2 & sea_cave rock formations across the expanded seabed
  const caveSpots: [number, number, number][] = [
    [-22, -26, 4.2],
    [26, -34, 4.2],
  ];
  caveSpots.forEach(([cx, cz, rad], idx) => {
    const groundY = floorDepth + getSeabedHeight(cx, cz, site, entryMethod);
    obstacles.push({
      id: `sea-cave-${idx}`,
      x: cx,
      y: groundY + 2.2,
      z: cz,
      radius: rad,
    });
  });

  // 88 seabed rock boulders matching DiveSceneCanvas deterministic placement
  const hash01 = (n: number) => {
    const x = Math.sin((n + (site.isRandomSite ? 791.3 : 0)) * 127.1 + 311.7) * 43758.5453;
    return x - Math.floor(x);
  };
  for (let i = 0; i < 44; i++) {
    const seed = 31000 + i * 2;
    const ang = hash01(seed) * Math.PI * 2;
    const r = 8 + hash01(seed + 1) * 56;
    const rx = Math.cos(ang) * r;
    const rz = Math.sin(ang) * r;
    const ry = floorDepth + getSeabedHeight(rx, rz, site, entryMethod);
    obstacles.push({
      id: `rock-boulder-${i}`,
      x: rx,
      y: ry + 1.5,
      z: rz,
      radius: 1.85,
    });
  }

  // Foreground coral cluster hubs so swimming directly into dense coral heads blocks advance
  for (let cIdx = 0; cIdx < 22; cIdx++) {
    const cAng = (cIdx / 22) * Math.PI * 2 + hash01(500 + cIdx) * 0.45;
    const cDist =
      (site.id === 'kenting-outlet' ? 3.2 : 7) +
      hash01(600 + cIdx) * (site.id === 'kenting-outlet' ? 30 : 58);
    const cx = Math.cos(cAng) * cDist;
    const cz = Math.sin(cAng) * cDist;
    const cy = floorDepth + getSeabedHeight(cx, cz, site, entryMethod);
    obstacles.push({
      id: `coral-cluster-${cIdx}`,
      x: cx,
      y: cy + 0.85,
      z: cz,
      radius: 1.35,
    });
  }

  if (site.id === 'orchid-island-wreck') {
    const wyBow = floorDepth + getSeabedHeight(0, -26, site, entryMethod);
    const wyStern = floorDepth + getSeabedHeight(4, -45, site, entryMethod);
    obstacles.push(
      { id: 'yadai-bow-hull', x: 0, y: wyBow + 3.4, z: -26, radius: 10.5 },
      { id: 'yadai-stern-hull', x: 4, y: wyStern + 3.0, z: -45, radius: 8.5 }
    );
  } else if (site.topography === 'shipwreck') {
    const wy = floorDepth + getSeabedHeight(0, -32, site, entryMethod);
    obstacles.push({
      id: 'shipwreck-hull',
      x: 0,
      y: wy + 3.2,
      z: -32,
      radius: 8.5,
    });
  }
  if (site.id === 'green-island-shihlang') {
    const gyMush = floorDepth + getSeabedHeight(-6, -14, site, entryMethod);
    const gySteel = floorDepth + getSeabedHeight(12, -16, site, entryMethod);
    obstacles.push(
      { id: 'giant-mushroom-coral', x: -6, y: gyMush + 3.8, z: -14, radius: 4.6 },
      { id: 'green-island-steel-reef', x: 12, y: gySteel + 3.5, z: -16, radius: 4.2 }
    );
  }
  if (site.id === 'yonaguni-monument') {
    const gyYon = floorDepth + getSeabedHeight(0, -18, site, entryMethod);
    obstacles.push({
      id: 'yonaguni-terrace-block',
      x: 0,
      y: gyYon + 2.8,
      z: -18,
      radius: 7.5,
    });
  }

  // Site landmarks (Blender .glb arches, walls, wrecks)
  site.landmarks.forEach((lm) => {
    const groundY = floorDepth + getSeabedHeight(lm.position[0], lm.position[2], site, entryMethod);
    obstacles.push({
      id: lm.id,
      x: lm.position[0],
      y: groundY + 1.8 * lm.scale,
      z: lm.position[2],
      radius: 2.3 * lm.scale,
    });
  });

  return obstacles;
}

export interface CollisionResolution {
  posX: number;
  posZ: number;
  depthM: number;
  collided: boolean;
}

/**
 * Resolves diver 3D position against seabed, canyon cliff walls, and reef obstacles.
 */
export function resolveDiverCollisions(
  posX: number,
  posZ: number,
  depthM: number,
  site: DiveSite,
  entryMethod: EntryMethod,
  obstacles: ReefObstacle[]
): CollisionResolution {
  let x = posX;
  let z = posZ;
  let d = depthM;
  let collided = false;

  // 1. Grand Canyon / Steep Fault Cliff Ring enclosing the playable dive arena (r <= 84m)
  const arenaRadius = 84;
  const distFromCenter = Math.hypot(x, z);
  if (distFromCenter > arenaRadius) {
    const scale = arenaRadius / distFromCenter;
    x *= scale;
    z *= scale;
    collided = true;
  }

  // 2. Seabed & Steep Rock Slope collision (blocks swimming horizontally into rock walls & rising reefs)
  let floorY = -site.maxDepthM + 2 + getSeabedHeight(x, z, site, entryMethod);
  if (floorY > -d + 0.85) {
    // Push horizontally downslope away from steep reef/rock wall
    const hL = getSeabedHeight(x - 1.0, z, site, entryMethod);
    const hR = getSeabedHeight(x + 1.0, z, site, entryMethod);
    const hD = getSeabedHeight(x, z - 1.0, site, entryMethod);
    const hU = getSeabedHeight(x, z + 1.0, site, entryMethod);
    const gx = (hR - hL) * 0.5;
    const gz = (hU - hD) * 0.5;
    const gLen = Math.hypot(gx, gz);
    if (gLen > 0.25) {
      x -= (gx / gLen) * 0.55;
      z -= (gz / gLen) * 0.55;
      floorY = -site.maxDepthM + 2 + getSeabedHeight(x, z, site, entryMethod);
    }
    collided = true;
  }
  const maxAllowedDepth = Math.max(0.0, -(floorY + 1.15));
  if (d > maxAllowedDepth) {
    d = maxAllowedDepth;
    collided = true;
  }

  // 3. Coral bommies, boulders & Blender reef landmarks (2 passes prevent tunneling through adjacent rocks)
  const diverRadius = 0.95;
  for (let pass = 0; pass < 2; pass++) {
    const diverY = -d;
    for (let i = 0; i < obstacles.length; i++) {
      const ob = obstacles[i];
      const dx = x - ob.x;
      const dy = diverY - ob.y;
      const dz = z - ob.z;
      const dist = Math.hypot(dx, dy, dz);
      const minDist = ob.radius + diverRadius;
      if (dist < minDist && dist > 0.001) {
        const push = (minDist - dist) / dist;
        x += dx * push;
        z += dz * push;
        const newDiverY = diverY + dy * push;
        d = Math.max(0.0, Math.min(maxAllowedDepth, -newDiverY));
        collided = true;
      }
    }
  }

  return { posX: x, posZ: z, depthM: d, collided };
}
