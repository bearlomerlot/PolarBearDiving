import * as THREE from 'three';

export interface PbrTextureSet {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  normalMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  dispose: () => void;
}

/**
 * Tileable periodic 2D hash -> smooth bilinear value noise (eliminates per-pixel
 * white-noise aliasing and far-distance dark moiré speckles on seabed & rocks).
 */
function hash2Periodic(ix: number, iy: number, period: number, seed: number): number {
  const px = ((ix % period) + period) % period;
  const py = ((iy % period) + period) % period;
  const n = Math.sin(px * 127.1 + py * 311.7 + seed * 74.7) * 43758.5453123;
  return n - Math.floor(n);
}

function periodicValueNoise(u01: number, v01: number, period: number, seed: number): number {
  const fx = u01 * period;
  const fy = v01 * period;
  const x0 = Math.floor(fx);
  const y0 = Math.floor(fy);
  const tx = fx - x0;
  const ty = fy - y0;
  // Quintic smoothstep interpolation for C2-continuous Sobel normal gradients
  const sx = tx * tx * tx * (tx * (tx * 6 - 15) + 10);
  const sy = ty * ty * ty * (ty * (ty * 6 - 15) + 10);

  const n00 = hash2Periodic(x0, y0, period, seed);
  const n10 = hash2Periodic(x0 + 1, y0, period, seed);
  const n01 = hash2Periodic(x0, y0 + 1, period, seed);
  const n11 = hash2Periodic(x0 + 1, y0 + 1, period, seed);

  const nx0 = n00 + (n10 - n00) * sx;
  const nx1 = n01 + (n11 - n01) * sx;
  return nx0 + (nx1 - nx0) * sy;
}

function periodicFbm(
  u01: number,
  v01: number,
  basePeriod: number,
  octaves: number,
  seed: number
): number {
  let sum = 0;
  let amp = 0.5;
  let norm = 0;
  let freq = basePeriod;
  for (let o = 0; o < octaves; o++) {
    sum += periodicValueNoise(u01, v01, freq, seed + o * 19) * amp;
    norm += amp;
    amp *= 0.5;
    freq *= 2;
  }
  return sum / norm;
}

/**
 * Generates seamless procedural PBR texture maps (Base Color, Micro-Relief Bump, Normal, Roughness)
 * using band-limited periodic fBM noise so mipmaps filter cleanly without far-field dark speckles.
 */
export function createProceduralPbrSet(
  kind: 'sand' | 'coral' | 'rock' | 'rust-steel' | 'organic-shell' | 'neoprene',
  baseHex: string,
  accentHex: string,
  maxAnisotropy = 8
): PbrTextureSet {
  const size = 512;
  const clampedAniso = Math.max(1, Math.min(8, maxAnisotropy));

  const colorCanvas = document.createElement('canvas');
  const bumpCanvas = document.createElement('canvas');
  const normalCanvas = document.createElement('canvas');
  const roughCanvas = document.createElement('canvas');
  colorCanvas.width = bumpCanvas.width = normalCanvas.width = roughCanvas.width = size;
  colorCanvas.height = bumpCanvas.height = normalCanvas.height = roughCanvas.height = size;

  const cCtx = colorCanvas.getContext('2d')!;
  const bCtx = bumpCanvas.getContext('2d')!;
  const nCtx = normalCanvas.getContext('2d')!;
  const rCtx = roughCanvas.getContext('2d')!;

  const baseCol = new THREE.Color(baseHex);
  const accCol = new THREE.Color(accentHex);

  const cImg = cCtx.createImageData(size, size);
  const bImg = bCtx.createImageData(size, size);
  const nImg = nCtx.createImageData(size, size);
  const rImg = rCtx.createImageData(size, size);
  const heights = new Float32Array(size * size);

  for (let y = 0; y < size; y++) {
    const v01 = y / size;
    const v = v01 * Math.PI * 2;
    for (let x = 0; x < size; x++) {
      const u01 = x / size;
      const u = u01 * Math.PI * 2;

      let height = 0.5;
      let mixAccent = 0.0;
      let rough = 0.82;

      if (kind === 'sand') {
        // Smooth wind/current sand ripples + soft multi-octave grain (zero high-freq black flecks)
        const warp = periodicFbm(u01, v01, 4, 2, 11) * 0.85;
        const primaryRipple = Math.sin(u * 5 + Math.sin(v * 2) * 0.9 + warp) * 0.5 + 0.5;
        const secondaryRipple = Math.sin(v * 8 + u * 2 + warp * 0.6) * 0.5 + 0.5;
        const grain = periodicFbm(u01, v01, 16, 3, 17);
        height = Math.max(0.05, Math.min(0.98, primaryRipple * 0.56 + secondaryRipple * 0.18 + grain * 0.26));
        mixAccent = Math.min(1, primaryRipple * 0.36 + secondaryRipple * 0.14 + Math.max(0, grain - 0.55) * 0.55);
        rough = 0.82 + grain * 0.14;
      } else if (kind === 'coral') {
        // Soft porous coral polyp texture + organic ridges (matte, natural)
        const pore =
          Math.abs(Math.sin(u * 8 + Math.cos(v * 6) * 0.7) * Math.cos(v * 8 - Math.sin(u * 6) * 0.7));
        const micro = periodicFbm(u01, v01, 12, 3, 31);
        height = Math.max(0.08, Math.min(0.98, pore * 0.58 + micro * 0.42));
        mixAccent = Math.pow(pore, 1.5) * 0.48 + micro * 0.16;
        rough = 0.78 + (1 - pore) * 0.18;
      } else if (kind === 'rust-steel') {
        // Pitted marine steel hull with smooth weathered rust patches
        const patch = periodicFbm(u01, v01, 4, 3, 51);
        const pit = periodicFbm(u01, v01, 16, 2, 53);
        const plateSeam = x % 64 < 2 || y % 64 < 2 ? -0.18 : 0;
        height = Math.max(0.08, Math.min(0.98, patch * 0.55 + pit * 0.45 + plateSeam));
        mixAccent = patch > 0.46 ? Math.min(1, (patch - 0.46) * 1.8) : 0;
        rough = 0.54 + mixAccent * 0.4;
      } else if (kind === 'rock') {
        // Multi-octave limestone/volcanic rock with smooth strata & algal crevices
        const strata = Math.sin(v * 4 + periodicFbm(u01, v01, 4, 2, 67) * 2.2) * 0.5 + 0.5;
        const fbm = periodicFbm(u01, v01, 8, 3, 71);
        const crack = Math.abs(Math.sin(u * 5 - v * 3 + fbm * 1.4));
        const fissure = crack < 0.14 ? -0.18 * (1 - crack / 0.14) : 0;
        height = Math.max(0.1, Math.min(0.98, strata * 0.42 + fbm * 0.42 + crack * 0.16 + fissure));
        mixAccent = height < 0.44 ? Math.min(1, (0.44 - height) * 1.8) : 0;
        rough = 0.8 + fbm * 0.16;
      } else if (kind === 'neoprene') {
        // Fine Jersey diamond-knit neoprene + twin-needle flatlock stitch tracks (Update 11/20)
        const weave = (Math.sin(u * 32) * Math.sin(v * 32) * 0.5 + 0.5) * 0.24;
        const seamLine = x % 128 < 3 || y % 128 < 3 ? -0.22 : 0.0;
        const stitchTrack =
          (x % 128 === 4 || x % 128 === 124 || y % 128 === 4 || y % 128 === 124) &&
          (x + y) % 8 < 4;
        const grain = periodicFbm(u01, v01, 16, 2, 43);
        height = Math.max(0.1, Math.min(0.98, 0.48 + weave * 0.3 + grain * 0.2 + seamLine + (stitchTrack ? -0.10 : 0.0)));
        mixAccent = weave * 0.26 + (seamLine < 0 ? 0.3 : stitchTrack ? 0.18 : 0.0);
        rough = seamLine < 0 ? 0.86 : stitchTrack ? 0.78 : 0.62 + grain * 0.14;
      } else {
        // Organic turtle shell / fish scale pattern
        const scale = (Math.sin(u * 8) * Math.sin(v * 8) + 1) * 0.5;
        const grain = periodicFbm(u01, v01, 12, 2, 19);
        height = scale * 0.65 + grain * 0.35;
        mixAccent = scale * 0.42;
        rough = 0.48 + (1 - scale) * 0.26;
      }

      const idx = (y * size + x) * 4;
      const r = THREE.MathUtils.lerp(baseCol.r, accCol.r, Math.min(1, mixAccent));
      const g = THREE.MathUtils.lerp(baseCol.g, accCol.g, Math.min(1, mixAccent));
      const b = THREE.MathUtils.lerp(baseCol.b, accCol.b, Math.min(1, mixAccent));

      // Balanced crevice AO floor (0.68..1.0) so recessed rock/coral crevices never crush to dead black
      const ao =
        kind === 'rock' || kind === 'rust-steel' || kind === 'coral'
          ? 0.68 + Math.pow(height, 1.05) * 0.32
          : 0.76 + height * 0.24;
      heights[y * size + x] = height;

      cImg.data[idx] = Math.round(Math.min(1, r * ao) * 255);
      cImg.data[idx + 1] = Math.round(Math.min(1, g * ao) * 255);
      cImg.data[idx + 2] = Math.round(Math.min(1, b * ao) * 255);
      cImg.data[idx + 3] = 255;

      const bVal = Math.round(height * 255);
      bImg.data[idx] = bVal;
      bImg.data[idx + 1] = bVal;
      bImg.data[idx + 2] = bVal;
      bImg.data[idx + 3] = 255;

      const rVal = Math.round(Math.max(0.22, Math.min(0.98, rough)) * 255);
      rImg.data[idx] = rVal;
      rImg.data[idx + 1] = rVal;
      rImg.data[idx + 2] = rVal;
      rImg.data[idx + 3] = 255;
    }
  }

  // Compute smooth tangent-space Normal Map via 3x3 Sobel filter from band-limited heightfield
  const strength =
    kind === 'rock' || kind === 'coral' || kind === 'rust-steel'
      ? 2.05
      : kind === 'sand'
        ? 1.35
        : 1.55;
  for (let y = 0; y < size; y++) {
    const ym = (y - 1 + size) % size;
    const yp = (y + 1) % size;
    for (let x = 0; x < size; x++) {
      const xm = (x - 1 + size) % size;
      const xp = (x + 1) % size;
      const dX =
        ((heights[ym * size + xp] + 2 * heights[y * size + xp] + heights[yp * size + xp]) -
          (heights[ym * size + xm] + 2 * heights[y * size + xm] + heights[yp * size + xm])) *
        0.25 *
        strength;
      const dY =
        ((heights[yp * size + xm] + 2 * heights[yp * size + x] + heights[yp * size + xp]) -
          (heights[ym * size + xm] + 2 * heights[ym * size + x] + heights[ym * size + xp])) *
        0.25 *
        strength;
      const nx = -dX;
      const ny = -dY;
      const nz = 1.0;
      const invLen = 1.0 / Math.hypot(nx, ny, nz);
      const idx = (y * size + x) * 4;
      nImg.data[idx] = Math.round((nx * invLen * 0.5 + 0.5) * 255);
      nImg.data[idx + 1] = Math.round((ny * invLen * 0.5 + 0.5) * 255);
      nImg.data[idx + 2] = Math.round((nz * invLen * 0.5 + 0.5) * 255);
      nImg.data[idx + 3] = 255;
    }
  }

  cCtx.putImageData(cImg, 0, 0);
  bCtx.putImageData(bImg, 0, 0);
  nCtx.putImageData(nImg, 0, 0);
  rCtx.putImageData(rImg, 0, 0);

  const map = configureRepeat(new THREE.CanvasTexture(colorCanvas), true, clampedAniso);
  const bumpMap = configureRepeat(new THREE.CanvasTexture(bumpCanvas), false, clampedAniso);
  const normalMap = configureRepeat(new THREE.CanvasTexture(normalCanvas), false, clampedAniso);
  const roughnessMap = configureRepeat(new THREE.CanvasTexture(roughCanvas), false, clampedAniso);

  return {
    map,
    bumpMap,
    normalMap,
    roughnessMap,
    dispose: () => {
      map.dispose();
      bumpMap.dispose();
      normalMap.dispose();
      roughnessMap.dispose();
    },
  };
}

/**
 * Generates an animated underwater Voronoi cellular caustic light network
 * (bright intersecting light-web filaments) instead of simple drawn ellipses.
 */
export function createCausticTexture(): {
  texture: THREE.CanvasTexture;
  update: (timeSec: number) => void;
} {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const imgData = ctx.createImageData(size, size);
  const texture = configureRepeat(new THREE.CanvasTexture(canvas), true);
  texture.repeat.set(7, 7);

  // 14 animated cellular feature points
  const pts = Array.from({ length: 14 }, (_, i) => ({
    bx: ((i * 37) % 100) / 100,
    by: ((i * 61) % 100) / 100,
    sx: 0.18 + (i % 4) * 0.06,
    sy: 0.15 + (i % 3) * 0.07,
    ph: i * 1.3,
  }));

  const update = (timeSec: number) => {
    const moved = pts.map((p) => ({
      x: (p.bx + Math.sin(timeSec * p.sx + p.ph) * 0.14 + 1) % 1,
      y: (p.by + Math.cos(timeSec * p.sy + p.ph) * 0.14 + 1) % 1,
    }));

    const data = imgData.data;
    for (let py = 0; py < size; py++) {
      const v = py / size;
      for (let px = 0; px < size; px++) {
        const u = px / size;
        let d1 = 999;
        let d2 = 999;

        for (let k = 0; k < moved.length; k++) {
          let dx = Math.abs(u - moved[k].x);
          let dy = Math.abs(v - moved[k].y);
          if (dx > 0.5) dx = 1 - dx;
          if (dy > 0.5) dy = 1 - dy;
          const d = Math.sqrt(dx * dx + dy * dy);
          if (d < d1) {
            d2 = d1;
            d1 = d;
          } else if (d < d2) {
            d2 = d;
          }
        }

        // Soft dappled caustic shimmer (no harsh grid lines)
        const edge = Math.max(0, 1 - (d2 - d1) * 5.8);
        const softWeb = Math.pow(edge, 2.6) * 0.62;
        const rippleGlow = 0.14 * (0.5 + 0.5 * Math.sin(u * 12.566 + v * 6.283 + timeSec * 1.1));
        const intensity = Math.min(1, softWeb + rippleGlow);

        const idx = (py * size + px) * 4;
        data[idx] = Math.round(intensity * 145);
        data[idx + 1] = Math.round(intensity * 215);
        data[idx + 2] = Math.round(intensity * 240);
        data[idx + 3] = 255;
      }
    }

    ctx.putImageData(imgData, 0, 0);
    texture.needsUpdate = true;
  };

  update(0);
  return { texture, update };
}

function configureRepeat(
  tex: THREE.CanvasTexture,
  isSrgb: boolean,
  maxAnisotropy = 8
): THREE.CanvasTexture {
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.anisotropy = Math.max(1, Math.min(8, maxAnisotropy));
  tex.colorSpace = isSrgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  return tex;
}

/**
 * Generates a fluffy plush fur PBR texture set (color strands, fuzzy normal tufts, matte roughness)
 * so the underwater teddy bear looks genuinely soft and furry instead of smooth/blocky.
 */
export function createPlushFurPbrSet(maxAnisotropy = 8): PbrTextureSet {
  const size = 512;
  const clampedAniso = Math.max(1, Math.min(8, maxAnisotropy));
  const cCanvas = document.createElement('canvas');
  const bCanvas = document.createElement('canvas');
  const nCanvas = document.createElement('canvas');
  const rCanvas = document.createElement('canvas');
  cCanvas.width = bCanvas.width = nCanvas.width = rCanvas.width = size;
  cCanvas.height = bCanvas.height = nCanvas.height = rCanvas.height = size;

  const cCtx = cCanvas.getContext('2d')!;
  const bCtx = bCanvas.getContext('2d')!;
  const nCtx = nCanvas.getContext('2d')!;
  const rCtx = rCanvas.getContext('2d')!;

  cCtx.fillStyle = '#8b5a2b';
  cCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#707070';
  bCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#e8e8e8';
  rCtx.fillRect(0, 0, size, size);

  const furColors = ['#6b3e1b', '#8b5a2b', '#a6703d', '#c18c58', '#522f13'];
  for (let i = 0; i < 3600; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const ang = -Math.PI * 0.5 + (Math.random() - 0.5) * 0.85;
    const len = 5 + Math.random() * 8;
    const ex = x + Math.cos(ang) * len;
    const ey = y + Math.sin(ang) * len;

    cCtx.strokeStyle = furColors[i % furColors.length];
    cCtx.lineWidth = 1.4 + Math.random() * 1.4;
    cCtx.lineCap = 'round';
    cCtx.beginPath();
    cCtx.moveTo(x, y);
    cCtx.lineTo(ex, ey);
    cCtx.stroke();

    const hVal = 110 + Math.floor(Math.random() * 135);
    bCtx.strokeStyle = `rgb(${hVal},${hVal},${hVal})`;
    bCtx.lineWidth = 1.6;
    bCtx.beginPath();
    bCtx.moveTo(x, y);
    bCtx.lineTo(ex, ey);
    bCtx.stroke();
  }

  const bData = bCtx.getImageData(0, 0, size, size).data;
  const nImg = nCtx.createImageData(size, size);
  for (let y = 0; y < size; y++) {
    const ym = (y - 1 + size) % size;
    const yp = (y + 1) % size;
    for (let x = 0; x < size; x++) {
      const xm = (x - 1 + size) % size;
      const xp = (x + 1) % size;
      const dX = ((bData[(y * size + xp) * 4] - bData[(y * size + xm) * 4]) / 255) * 2.1;
      const dY = ((bData[(yp * size + x) * 4] - bData[(ym * size + x) * 4]) / 255) * 2.1;
      const inv = 1 / Math.hypot(-dX, -dY, 1);
      const idx = (y * size + x) * 4;
      nImg.data[idx] = Math.round((-dX * inv * 0.5 + 0.5) * 255);
      nImg.data[idx + 1] = Math.round((-dY * inv * 0.5 + 0.5) * 255);
      nImg.data[idx + 2] = Math.round((inv * 0.5 + 0.5) * 255);
      nImg.data[idx + 3] = 255;
    }
  }
  nCtx.putImageData(nImg, 0, 0);

  const map = configureRepeat(new THREE.CanvasTexture(cCanvas), true, clampedAniso);
  const bumpMap = configureRepeat(new THREE.CanvasTexture(bCanvas), false, clampedAniso);
  const normalMap = configureRepeat(new THREE.CanvasTexture(nCanvas), false, clampedAniso);
  const roughnessMap = configureRepeat(new THREE.CanvasTexture(rCanvas), false, clampedAniso);

  return {
    map,
    bumpMap,
    normalMap,
    roughnessMap,
    dispose: () => {
      map.dispose();
      bumpMap.dispose();
      normalMap.dispose();
      roughnessMap.dispose();
    },
  };
}

export type WetsuitPatternKey = 'pro-panel' | 'ocean-camo' | 'manta-wave' | 'reef-topo' | 'carbon-hex';

/**
 * Cycle 2 (v12.0.0): Seamless 512x512 procedural wetsuit pattern PBR generator.
 * Produces rich ergonomic color-blocking, camo, hydrodynamic wave, bathymetric topo,
 * or carbon-hex honeycomb patterns with lifted AO so suits never crush to flat black underwater.
 */
export function createWetsuitPatternPbrSet(
  pattern: WetsuitPatternKey,
  baseHex: string,
  maxAnisotropy = 8
): PbrTextureSet {
  const size = 512;
  const clampedAniso = Math.max(1, Math.min(8, maxAnisotropy));

  const cCanvas = document.createElement('canvas');
  const bCanvas = document.createElement('canvas');
  const nCanvas = document.createElement('canvas');
  const rCanvas = document.createElement('canvas');
  cCanvas.width = bCanvas.width = nCanvas.width = rCanvas.width = size;
  cCanvas.height = bCanvas.height = nCanvas.height = rCanvas.height = size;

  const cCtx = cCanvas.getContext('2d')!;
  const bCtx = bCanvas.getContext('2d')!;
  const nCtx = nCanvas.getContext('2d')!;
  const rCtx = rCanvas.getContext('2d')!;

  const cImg = cCtx.createImageData(size, size);
  const bImg = bCtx.createImageData(size, size);
  const nImg = nCtx.createImageData(size, size);
  const rImg = rCtx.createImageData(size, size);
  const heights = new Float32Array(size * size);

  const baseCol = new THREE.Color(baseHex);
  const darkCol = baseCol.clone().multiplyScalar(0.58);
  const midCol = baseCol.clone().lerp(new THREE.Color('#334155'), 0.42);
  const accentCyan = new THREE.Color('#38bdf8');
  const accentTeal = new THREE.Color('#14b8a6');
  const accentSilver = new THREE.Color('#cbd5e1');
  const tmpCol = new THREE.Color();

  for (let y = 0; y < size; y++) {
    const v01 = y / size;
    const v = v01 * Math.PI * 2;
    for (let x = 0; x < size; x++) {
      const u01 = x / size;
      const u = u01 * Math.PI * 2;
      const weave = (Math.sin(u * 40) * Math.sin(v * 40) * 0.5 + 0.5) * 0.14;
      const grain = periodicFbm(u01, v01, 16, 2, 43);

      tmpCol.copy(baseCol);
      let height = 0.52 + weave * 0.35 + grain * 0.14;
      let rough = 0.62 + grain * 0.12;

      if (pattern === 'pro-panel') {
        const seam = x % 128 < 3 || y % 128 < 3;
        const stitch = (x % 128 === 4 || x % 128 === 124 || y % 128 === 4 || y % 128 === 124) && (x + y) % 8 < 4;
        const sideBand = Math.abs(Math.sin(u * 2)) > 0.82;
        const piping = Math.abs(Math.abs(Math.sin(u * 2)) - 0.82) < 0.032;
        if (sideBand) {
          tmpCol.copy(midCol);
          rough = 0.72;
        }
        if (piping) {
          tmpCol.lerp(accentCyan, 0.78);
          height += 0.12;
          rough = 0.36;
        } else if (seam) {
          tmpCol.copy(darkCol);
          height -= 0.16;
          rough = 0.86;
        } else if (stitch) {
          tmpCol.lerp(accentSilver, 0.45);
          height -= 0.06;
          rough = 0.76;
        }
      } else if (pattern === 'ocean-camo') {
        const n1 = periodicFbm(u01, v01, 5, 3, 101);
        const n2 = periodicFbm(u01, v01, 9, 2, 211);
        if (n1 > 0.62) {
          tmpCol.lerp(accentTeal, 0.58);
          rough = 0.56;
        } else if (n1 < 0.38) {
          tmpCol.copy(darkCol);
          rough = 0.74;
        } else if (n2 > 0.66) {
          tmpCol.lerp(accentSilver, 0.42);
          rough = 0.52;
        }
        height = 0.48 + n1 * 0.24 + weave * 0.3;
      } else if (pattern === 'manta-wave') {
        const wave = Math.sin(u * 4 + Math.sin(v * 3) * 1.15);
        const wave2 = Math.sin(u * 8 - Math.cos(v * 2) * 0.9);
        if (wave > 0.52) {
          tmpCol.lerp(accentSilver, 0.62);
          height += 0.10;
          rough = 0.44;
        } else if (wave > 0.28) {
          tmpCol.lerp(accentCyan, 0.55);
          rough = 0.48;
        } else if (wave2 < -0.58) {
          tmpCol.copy(darkCol);
          rough = 0.72;
        }
      } else if (pattern === 'reef-topo') {
        const f = periodicFbm(u01, v01, 4, 3, 307);
        const contour = Math.abs(((f * 9.0) % 1.0) - 0.5);
        if (contour < 0.055) {
          tmpCol.lerp(accentCyan, 0.72);
          height += 0.14;
          rough = 0.38;
        } else if (f > 0.58) {
          tmpCol.lerp(midCol, 0.55);
          rough = 0.68;
        } else if (f < 0.36) {
          tmpCol.copy(darkCol);
          rough = 0.74;
        }
      } else {
        // carbon-hex honeycomb weave
        const hx = u01 * 24;
        const hy = v01 * 24;
        const row = Math.floor(hy);
        const fx = ((hx + (row % 2 === 0 ? 0 : 0.5)) % 1.0) - 0.5;
        const fy = (hy % 1.0) - 0.5;
        const cellDist = Math.max(Math.abs(fx) * 0.866 + Math.abs(fy) * 0.5, Math.abs(fy));
        if (cellDist > 0.40) {
          tmpCol.lerp(accentSilver, 0.52);
          height += 0.14;
          rough = 0.36;
        } else {
          tmpCol.lerp(row % 2 === 0 ? midCol : darkCol, 0.35);
          rough = cellDist < 0.24 ? 0.50 : 0.68;
        }
      }

      const ao = 0.78 + Math.max(0, Math.min(1, height)) * 0.22;
      const idx = (y * size + x) * 4;
      cImg.data[idx] = Math.round(Math.min(1, tmpCol.r * ao) * 255);
      cImg.data[idx + 1] = Math.round(Math.min(1, tmpCol.g * ao) * 255);
      cImg.data[idx + 2] = Math.round(Math.min(1, tmpCol.b * ao) * 255);
      cImg.data[idx + 3] = 255;

      heights[y * size + x] = Math.max(0.05, Math.min(0.98, height));
      const bVal = Math.round(heights[y * size + x] * 255);
      bImg.data[idx] = bVal;
      bImg.data[idx + 1] = bVal;
      bImg.data[idx + 2] = bVal;
      bImg.data[idx + 3] = 255;

      const rVal = Math.round(Math.max(0.24, Math.min(0.95, rough)) * 255);
      rImg.data[idx] = rVal;
      rImg.data[idx + 1] = rVal;
      rImg.data[idx + 2] = rVal;
      rImg.data[idx + 3] = 255;
    }
  }

  for (let y = 0; y < size; y++) {
    const ym = (y - 1 + size) % size;
    const yp = (y + 1) % size;
    for (let x = 0; x < size; x++) {
      const xm = (x - 1 + size) % size;
      const xp = (x + 1) % size;
      const dX =
        ((heights[ym * size + xp] + 2 * heights[y * size + xp] + heights[yp * size + xp]) -
          (heights[ym * size + xm] + 2 * heights[y * size + xm] + heights[yp * size + xm])) *
        0.25 *
        1.45;
      const dY =
        ((heights[yp * size + xm] + 2 * heights[yp * size + x] + heights[yp * size + xp]) -
          (heights[ym * size + xm] + 2 * heights[ym * size + x] + heights[ym * size + xp])) *
        0.25 *
        1.45;
      const invLen = 1.0 / Math.hypot(-dX, -dY, 1.0);
      const idx = (y * size + x) * 4;
      nImg.data[idx] = Math.round((-dX * invLen * 0.5 + 0.5) * 255);
      nImg.data[idx + 1] = Math.round((-dY * invLen * 0.5 + 0.5) * 255);
      nImg.data[idx + 2] = Math.round((invLen * 0.5 + 0.5) * 255);
      nImg.data[idx + 3] = 255;
    }
  }

  cCtx.putImageData(cImg, 0, 0);
  bCtx.putImageData(bImg, 0, 0);
  nCtx.putImageData(nImg, 0, 0);
  rCtx.putImageData(rImg, 0, 0);

  const map = configureRepeat(new THREE.CanvasTexture(cCanvas), true, clampedAniso);
  const bumpMap = configureRepeat(new THREE.CanvasTexture(bCanvas), false, clampedAniso);
  const normalMap = configureRepeat(new THREE.CanvasTexture(nCanvas), false, clampedAniso);
  const roughnessMap = configureRepeat(new THREE.CanvasTexture(rCanvas), false, clampedAniso);

  return {
    map,
    bumpMap,
    normalMap,
    roughnessMap,
    dispose: () => {
      map.dispose();
      bumpMap.dispose();
      normalMap.dispose();
      roughnessMap.dispose();
    },
  };
}
