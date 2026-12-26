import * as THREE from 'three';

export interface PbrTextureSet {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  normalMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  dispose: () => void;
}

/**
 * Generates seamless procedural PBR texture maps (Base Color, Micro-Relief Bump, Roughness)
 * on offscreen canvases so underwater surfaces have realistic pores, rust, sand ripples,
 * and algae crevices instead of flat untextured colors.
 */
export function createProceduralPbrSet(
  kind: 'sand' | 'coral' | 'rock' | 'rust-steel' | 'organic-shell' | 'neoprene',
  baseHex: string,
  accentHex: string
): PbrTextureSet {
  const size = 512;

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
    for (let x = 0; x < size; x++) {
      const u = (x / size) * Math.PI * 2;
      const v = (y / size) * Math.PI * 2;

      let height = 0.5;
      let mixAccent = 0.0;
      let rough = 0.75;

      if (kind === 'sand') {
        // Multi-scale underwater wave sand ripples + shell fragments & dark mineral flecks
        const primaryRipple = Math.sin(u * 5 + Math.sin(v * 2) * 1.1) * 0.5 + 0.5;
        const secondaryRipple = Math.sin(v * 9 + u * 2) * 0.5 + 0.5;
        const grain = pseudoNoise(x, y, 17);
        const shellFleck = grain > 0.88 ? 0.25 : grain < 0.09 ? -0.22 : 0.0;
        height = Math.max(0, Math.min(1, primaryRipple * 0.56 + secondaryRipple * 0.18 + grain * 0.26 + shellFleck));
        mixAccent = primaryRipple * 0.34 + secondaryRipple * 0.16 + (grain > 0.88 ? 0.45 : 0.0);
        rough = 0.72 + grain * 0.22;
      } else if (kind === 'coral') {
        // Porous cellular coral polyps + organic ridges
        const pore =
          Math.abs(Math.sin(u * 10 + Math.cos(v * 8)) * Math.cos(v * 10 - Math.sin(u * 6)));
        const micro = pseudoNoise(x, y, 31);
        height = pore * 0.68 + micro * 0.32;
        mixAccent = Math.pow(pore, 1.8) * 0.65;
        rough = 0.62 + (1 - pore) * 0.32;
      } else if (kind === 'rust-steel') {
        // Pitted marine steel hull with rust patches and barnacle encrustation
        const patch =
          (Math.sin(u * 3 + 0.5) * Math.cos(v * 3 - 0.3) + 1) * 0.5;
        const pit = pseudoNoise(x, y, 53);
        const plateSeam = x % 64 < 2 || y % 64 < 2 ? -0.35 : 0;
        height = Math.max(0, Math.min(1, patch * 0.55 + pit * 0.45 + plateSeam));
        mixAccent = patch > 0.48 ? (patch - 0.48) * 1.9 : 0;
        rough = 0.42 + mixAccent * 0.52; // bare wet steel is glossier, rust is rough
      } else if (kind === 'rock') {
        // Multi-octave volcanic/limestone rock with fractures, calcified rims & algae crevices
        const strata = Math.sin(v * 5 + Math.sin(u * 3) * 1.4) * 0.5 + 0.5;
        const crack = Math.abs(Math.sin(u * 7 - v * 4 + Math.cos(v * 6) * 0.9));
        const fissure = crack < 0.14 ? -0.32 * (1 - crack / 0.14) : 0;
        const grit = pseudoNoise(x, y, 71);
        height = Math.max(0, Math.min(1, strata * 0.48 + crack * 0.22 + grit * 0.3 + fissure));
        mixAccent = height < 0.42 ? (0.42 - height) * 2.1 : 0; // algae in crevices
        rough = 0.72 + grit * 0.24;
      } else if (kind === 'neoprene') {
        // Proposal 2: Wetsuit/drysuit diamond-knit neoprene + panel seams + stitch ridges
        const weave = ((x % 4 === 0 ? 1 : 0) + (y % 4 === 0 ? 1 : 0)) * 0.22;
        const seamLine = (x % 128 < 3 || y % 128 < 3) ? -0.35 : 0.0;
        const stitchDot = ((x % 128 === 4 || y % 128 === 4) && ((x + y) % 8 < 4)) ? 0.22 : 0.0;
        const grain = pseudoNoise(x, y, 43);
        height = Math.max(0.05, Math.min(1.0, 0.48 + weave * 0.32 + grain * 0.18 + seamLine + stitchDot));
        mixAccent = weave * 0.28 + (seamLine < 0 ? 0.35 : 0.0);
        rough = seamLine < 0 ? 0.84 : 0.62 + grain * 0.16;
      } else {
        // Organic turtle shell / fish scale pattern
        const scale =
          (Math.sin(u * 8) * Math.sin(v * 8) + 1) * 0.5;
        const grain = pseudoNoise(x, y, 19);
        height = scale * 0.7 + grain * 0.3;
        mixAccent = scale * 0.45;
        rough = 0.38 + (1 - scale) * 0.32;
      }

      const idx = (y * size + x) * 4;
      const r = THREE.MathUtils.lerp(baseCol.r, accCol.r, Math.min(1, mixAccent));
      const g = THREE.MathUtils.lerp(baseCol.g, accCol.g, Math.min(1, mixAccent));
      const b = THREE.MathUtils.lerp(baseCol.b, accCol.b, Math.min(1, mixAccent));

      // Deeper crevice AO darkening (Step 3 + Proposal 8: sculpted rock, wreck & coral cavity AO)
      const ao = kind === 'rock' || kind === 'rust-steel' || kind === 'coral'
        ? 0.46 + Math.pow(height, 1.15) * 0.54
        : 0.60 + height * 0.40;
      heights[y * size + x] = height;

      cImg.data[idx] = Math.round(r * ao * 255);
      cImg.data[idx + 1] = Math.round(g * ao * 255);
      cImg.data[idx + 2] = Math.round(b * ao * 255);
      cImg.data[idx + 3] = 255;

      const bVal = Math.round(height * 255);
      bImg.data[idx] = bVal;
      bImg.data[idx + 1] = bVal;
      bImg.data[idx + 2] = bVal;
      bImg.data[idx + 3] = 255;

      const rVal = Math.round(Math.max(0.15, Math.min(0.98, rough)) * 255);
      rImg.data[idx] = rVal;
      rImg.data[idx + 1] = rVal;
      rImg.data[idx + 2] = rVal;
      rImg.data[idx + 3] = 255;
    }
  }

  // Compute seamless tangent-space Normal Map via Sobel gradient from heightfield
  const strength = kind === 'rock' || kind === 'coral' || kind === 'rust-steel' ? 3.8 : 2.35;
  for (let y = 0; y < size; y++) {
    const ym = (y - 1 + size) % size;
    const yp = (y + 1) % size;
    for (let x = 0; x < size; x++) {
      const xm = (x - 1 + size) % size;
      const xp = (x + 1) % size;
      const dX = (heights[y * size + xp] - heights[y * size + xm]) * strength;
      const dY = (heights[yp * size + x] - heights[ym * size + x]) * strength;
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

  const map = configureRepeat(new THREE.CanvasTexture(colorCanvas), true);
  const bumpMap = configureRepeat(new THREE.CanvasTexture(bumpCanvas), false);
  const normalMap = configureRepeat(new THREE.CanvasTexture(normalCanvas), false);
  const roughnessMap = configureRepeat(new THREE.CanvasTexture(roughCanvas), false);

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

function configureRepeat(tex: THREE.CanvasTexture, isSrgb: boolean): THREE.CanvasTexture {
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.anisotropy = 8;
  if (isSrgb) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  return tex;
}

function pseudoNoise(x: number, y: number, seed: number): number {
  const n = Math.sin(x * 12.9898 + y * 78.233 + seed) * 43758.5453;
  return n - Math.floor(n);
}

/**
 * Generates a fluffy plush fur PBR texture set (color strands, fuzzy normal tufts, matte roughness)
 * so the underwater teddy bear looks genuinely soft and furry instead of smooth/blocky.
 */
export function createPlushFurPbrSet(): PbrTextureSet {
  const size = 512;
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
      const dX = ((bData[(y * size + xp) * 4] - bData[(y * size + xm) * 4]) / 255) * 3.4;
      const dY = ((bData[(yp * size + x) * 4] - bData[(ym * size + x) * 4]) / 255) * 3.4;
      const inv = 1 / Math.hypot(-dX, -dY, 1);
      const idx = (y * size + x) * 4;
      nImg.data[idx] = Math.round((-dX * inv * 0.5 + 0.5) * 255);
      nImg.data[idx + 1] = Math.round((-dY * inv * 0.5 + 0.5) * 255);
      nImg.data[idx + 2] = Math.round((inv * 0.5 + 0.5) * 255);
      nImg.data[idx + 3] = 255;
    }
  }
  nCtx.putImageData(nImg, 0, 0);

  const map = configureRepeat(new THREE.CanvasTexture(cCanvas), true);
  const bumpMap = configureRepeat(new THREE.CanvasTexture(bCanvas), false);
  const normalMap = configureRepeat(new THREE.CanvasTexture(nCanvas), false);
  const roughnessMap = configureRepeat(new THREE.CanvasTexture(rCanvas), false);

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
