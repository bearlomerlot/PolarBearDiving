import * as THREE from 'three';

/**
 * Generates an alpha-cutout 256x256 texture for organic branching staghorn coral,
 * delicate gorgonian sea fans, or swaying sea anemones—eliminating blocky cylinders/capsules.
 */
export function createCoralSpriteTexture(
  kind: 'staghorn' | 'seafan' | 'anemone' | 'rose' | 'whip' | 'crinoid' | 'seagrass',
  maxAnisotropy = 8
): THREE.CanvasTexture {
  const size = 256;
  const texSize = 512;
  const canvas = document.createElement('canvas');
  canvas.width = texSize;
  canvas.height = texSize;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, texSize, texSize);
  ctx.save();
  ctx.scale(2, 2);

  if (kind === 'staghorn') {
    // Natural earthy ochre/terracotta branching staghorn coral (no harsh neon plastic)
    const drawBranch = (
      x: number,
      y: number,
      len: number,
      angle: number,
      width: number,
      depth: number
    ) => {
      if (depth <= 0 || len < 10) return;
      const nx = x + Math.cos(angle) * len;
      const ny = y + Math.sin(angle) * len;

      const grad = ctx.createLinearGradient(x, y, nx, ny);
      grad.addColorStop(0, '#5e3c2f');
      grad.addColorStop(0.55, '#a86b52');
      grad.addColorStop(1, '#d8c3a5');

      ctx.strokeStyle = grad;
      ctx.lineWidth = width;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(
        (x + nx) / 2 + Math.sin(depth * 2.1) * 5,
        (y + ny) / 2,
        nx,
        ny
      );
      ctx.stroke();

      drawBranch(nx, ny, len * 0.74, angle - 0.44, width * 0.76, depth - 1);
      drawBranch(nx, ny, len * 0.72, angle + 0.42, width * 0.74, depth - 1);
    };

    for (let b = -2; b <= 2; b++) {
      drawBranch(
        size / 2 + b * 22,
        size - 8,
        62 - Math.abs(b) * 6,
        -Math.PI / 2 + b * 0.25,
        18 - Math.abs(b) * 2,
        4
      );
    }
  } else if (kind === 'seafan') {
    // Muted rust-crimson gorgonian sea fan with delicate branching lattice
    const drawFan = (
      x: number,
      y: number,
      len: number,
      angle: number,
      width: number,
      depth: number
    ) => {
      if (depth <= 0 || len < 7) return;
      const nx = x + Math.cos(angle) * len;
      const ny = y + Math.sin(angle) * len;

      ctx.strokeStyle = depth >= 4 ? '#5c2b29' : depth >= 2 ? '#9e4747' : '#c27b5c';
      ctx.lineWidth = width;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(nx, ny);
      ctx.stroke();

      drawFan(nx, ny, len * 0.77, angle - 0.34, width * 0.74, depth - 1);
      drawFan(nx, ny, len * 0.77, angle + 0.34, width * 0.74, depth - 1);
    };
    drawFan(size / 2, size - 6, 56, -Math.PI / 2, 12, 5);
  } else if (kind === 'rose') {
    // Layered Montipora / Rose Coral (自然磚紅／藕粉玫瑰珊瑚) ruffled spiral plates
    const cx = size / 2;
    const cy = size * 0.62;
    const rings = 5;
    for (let ring = rings; ring >= 1; ring--) {
      const petals = 5 + ring * 2;
      const radius = ring * 21;
      for (let p = 0; p < petals; p++) {
        const ang = (p / petals) * Math.PI * 2 + ring * 0.45;
        const px = cx + Math.cos(ang) * radius * 0.85;
        const py = cy + Math.sin(ang) * radius * 0.42 - (rings - ring) * 8;
        const grad = ctx.createRadialGradient(px, py - 4, 2, px, py, 24);
        grad.addColorStop(0, '#c8928e');
        grad.addColorStop(0.6, '#964e55');
        grad.addColorStop(1, '#582e38');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.ellipse(px, py, 22, 13, ang * 0.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(222, 198, 194, 0.55)';
        ctx.lineWidth = 1.4;
        ctx.stroke();
      }
    }
  } else if (kind === 'whip') {
    // Graceful swaying Sea Whips & Soft Gorgonian Coral (柔和紫紅／琥珀海鞭)
    for (let i = 0; i < 11; i++) {
      const t = i / 10;
      const sx = size * (0.28 + t * 0.44);
      const sy = size - 6;
      const sway = Math.sin(i * 1.4) * 32;
      const ex = sx + sway + (t - 0.5) * 48;
      const ey = 22 + Math.abs(t - 0.5) * 38;
      const grad = ctx.createLinearGradient(sx, sy, ex, ey);
      grad.addColorStop(0, '#5a3d66');
      grad.addColorStop(0.5, '#a15866');
      grad.addColorStop(1, '#c9a96e');
      ctx.strokeStyle = grad;
      ctx.lineWidth = 6.5 - Math.abs(t - 0.5) * 2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.bezierCurveTo(sx - sway * 0.6, sy - 75, ex + sway * 0.5, ey + 65, ex, ey);
      ctx.stroke();
    }
  } else if (kind === 'crinoid') {
    // Sea Lily / Crinoid Feather Star (自然赭黃／珊瑚粉海百合)
    const cx = size / 2;
    const cy = size - 22;
    for (let i = 0; i < 14; i++) {
      const t = i / 13;
      const ang = -Math.PI * 0.92 + t * Math.PI * 0.84;
      const len = 105 + Math.sin(i * 2.1) * 35;
      const ex = cx + Math.cos(ang) * len;
      const ey = cy + Math.sin(ang) * len;
      const cpx = cx + Math.cos(ang - 0.18) * len * 0.55;
      const cpy = cy + Math.sin(ang - 0.18) * len * 0.55;

      ctx.strokeStyle = i % 2 === 0 ? '#b8944a' : '#a86464';
      ctx.lineWidth = 4.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.quadraticCurveTo(cpx, cpy, ex, ey);
      ctx.stroke();

      // Fine pinnules along each feather arm
      for (let p = 0.25; p <= 0.95; p += 0.12) {
        const px = (1 - p) * (1 - p) * cx + 2 * (1 - p) * p * cpx + p * p * ex;
        const py = (1 - p) * (1 - p) * cy + 2 * (1 - p) * p * cpy + p * p * ey;
        ctx.strokeStyle = i % 2 === 0 ? '#d2ba80' : '#c48d8d';
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.moveTo(px - 7, py - 4);
        ctx.lineTo(px + 7, py - 4);
        ctx.stroke();
      }
    }
  } else if (kind === 'seagrass') {
    // Natural olive/sage marine Seagrass blades (海草)
    for (let i = 0; i < 16; i++) {
      const t = i / 15;
      const sx = size * (0.2 + t * 0.6);
      const sy = size - 4;
      const h = 115 + Math.sin(i * 1.9) * 55;
      const sway = (t - 0.5) * 44 + Math.sin(i * 2.7) * 18;
      const ex = sx + sway;
      const ey = sy - h;
      const grad = ctx.createLinearGradient(sx, sy, ex, ey);
      grad.addColorStop(0, '#1e4633');
      grad.addColorStop(0.55, '#3b7352');
      grad.addColorStop(1, '#7c9a68');
      ctx.strokeStyle = grad;
      ctx.lineWidth = 7.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.quadraticCurveTo(sx - sway * 0.35, sy - h * 0.55, ex, ey);
      ctx.stroke();
    }
  } else {
    // Organic muted plum/cream sea anemone cluster
    for (let i = 0; i < 26; i++) {
      const t = i / 25;
      const angle = -Math.PI * 0.86 + t * Math.PI * 0.72;
      const len = 82 + Math.sin(i * 2.3) * 32;
      const sx = size / 2 + (t - 0.5) * 64;
      const sy = size - 10;
      const ex = sx + Math.cos(angle) * len;
      const ey = sy + Math.sin(angle) * len;

      const grad = ctx.createLinearGradient(sx, sy, ex, ey);
      grad.addColorStop(0, '#4f355c');
      grad.addColorStop(0.55, '#9d627e');
      grad.addColorStop(1, '#d6c29f');

      ctx.strokeStyle = grad;
      ctx.lineWidth = 10.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.quadraticCurveTo(sx + Math.sin(i) * 16, (sy + ey) / 2, ex, ey);
      ctx.stroke();
    }
  }

  ctx.restore();
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.anisotropy = Math.max(1, Math.min(8, maxAnisotropy));
  return tex;
}

export type FishSpriteKind =
  | 'butterfly'
  | 'chromis'
  | 'angelfish'
  | 'clownfish'
  | 'moorish';

/**
 * Generates 5 distinct realistic side-profile fish textures (varying body proportions,
 * fin silhouettes, color gradients, and stripes/bands) for InstancedMesh schools.
 */
export function createFishSpriteTexture(
  kind: FishSpriteKind,
  maxAnisotropy = 8
): THREE.CanvasTexture {
  const w = 256;
  const h = 128;
  const canvas = document.createElement('canvas');
  canvas.width = w * 2;
  canvas.height = h * 2;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, w * 2, h * 2);
  ctx.save();
  ctx.scale(2, 2);

  const cx = w * 0.54;
  const cy = h * 0.5;

  // 1. Tail (Caudal Fin) on left (-X)
  ctx.fillStyle =
    kind === 'butterfly'
      ? 'rgba(250, 204, 21, 0.85)'
      : kind === 'angelfish'
        ? 'rgba(253, 224, 71, 0.88)'
        : kind === 'clownfish'
          ? 'rgba(249, 115, 22, 0.88)'
          : kind === 'moorish'
            ? 'rgba(248, 250, 252, 0.85)'
            : 'rgba(147, 197, 253, 0.78)';
  ctx.beginPath();
  ctx.moveTo(w * 0.25, cy);
  ctx.lineTo(w * 0.04, cy - (kind === 'chromis' ? 22 : 28));
  ctx.quadraticCurveTo(w * 0.14, cy, w * 0.04, cy + (kind === 'chromis' ? 22 : 28));
  ctx.closePath();
  ctx.fill();

  // 2. Dorsal & Anal Fins (Moorish Idol gets long sweeping pennant!)
  ctx.beginPath();
  if (kind === 'moorish') {
    ctx.moveTo(w * 0.52, cy - 22);
    ctx.quadraticCurveTo(w * 0.35, cy - 62, w * 0.08, cy - 58);
    ctx.quadraticCurveTo(w * 0.32, cy - 42, w * 0.66, cy - 18);
  } else {
    ctx.moveTo(w * 0.34, cy - 16);
    ctx.quadraticCurveTo(w * 0.52, cy - 50, w * 0.68, cy - 18);
  }
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(w * 0.34, cy + 16);
  ctx.quadraticCurveTo(w * 0.5, cy + 44, w * 0.64, cy + 16);
  ctx.closePath();
  ctx.fill();

  // 3. Streamlined Fish Body
  const bodyGrad = ctx.createLinearGradient(w * 0.22, cy - 30, w * 0.88, cy + 30);
  if (kind === 'butterfly') {
    bodyGrad.addColorStop(0, '#eab308');
    bodyGrad.addColorStop(0.55, '#fef08a');
    bodyGrad.addColorStop(1, '#f8fafc');
  } else if (kind === 'angelfish') {
    bodyGrad.addColorStop(0, '#1e3a8a');
    bodyGrad.addColorStop(0.55, '#2563eb');
    bodyGrad.addColorStop(1, '#facc15');
  } else if (kind === 'clownfish') {
    bodyGrad.addColorStop(0, '#c2410c');
    bodyGrad.addColorStop(0.5, '#f97316');
    bodyGrad.addColorStop(1, '#fb923c');
  } else if (kind === 'moorish') {
    bodyGrad.addColorStop(0, '#facc15');
    bodyGrad.addColorStop(0.5, '#f8fafc');
    bodyGrad.addColorStop(1, '#fde047');
  } else {
    bodyGrad.addColorStop(0, '#0284c7');
    bodyGrad.addColorStop(0.5, '#38bdf8');
    bodyGrad.addColorStop(1, '#e0f2fe');
  }

  ctx.fillStyle = bodyGrad;
  ctx.beginPath();
  ctx.ellipse(
    cx,
    cy,
    w * (kind === 'clownfish' ? 0.27 : 0.31),
    kind === 'chromis' ? h * 0.18 : kind === 'moorish' ? h * 0.32 : h * 0.28,
    0,
    0,
    Math.PI * 2
  );
  ctx.fill();

  // Species-specific markings
  if (kind === 'angelfish') {
    ctx.strokeStyle = 'rgba(250, 204, 21, 0.85)';
    ctx.lineWidth = 3;
    for (let s = -2; s <= 2; s++) {
      ctx.beginPath();
      ctx.moveTo(w * 0.32, cy + s * 9);
      ctx.quadraticCurveTo(cx, cy + s * 6, w * 0.78, cy + s * 9);
      ctx.stroke();
    }
  } else if (kind === 'butterfly') {
    ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
    ctx.beginPath();
    ctx.ellipse(w * 0.76, cy, 5, 22, 0.15, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === 'clownfish') {
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2.5;
    [w * 0.42, w * 0.66].forEach((bx) => {
      ctx.beginPath();
      ctx.ellipse(bx, cy, 6.5, 24, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    });
  } else if (kind === 'moorish') {
    ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
    [w * 0.38, w * 0.68].forEach((bx) => {
      ctx.beginPath();
      ctx.ellipse(bx, cy, 10, 32, 0.12, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  // 4. Eye
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.arc(w * 0.78, cy - 5, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(w * 0.79, cy - 6.5, 1.6, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.anisotropy = Math.max(1, Math.min(8, maxAnisotropy));
  return tex;
}

/**
 * Generates a spotted eagle-ray / reef manta dorsal texture.
 */
export function createMantaSpottedTexture(maxAnisotropy = 8): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size * 2;
  canvas.height = size * 2;
  const ctx = canvas.getContext('2d')!;
  ctx.save();
  ctx.scale(2, 2);

  const grad = ctx.createLinearGradient(0, 0, 0, size);
  grad.addColorStop(0, '#1e293b');
  grad.addColorStop(0.5, '#334155');
  grad.addColorStop(1, '#475569');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  ctx.fillStyle = 'rgba(226, 232, 240, 0.75)';
  for (let i = 0; i < 42; i++) {
    const x = ((i * 53) % (size - 24)) + 12;
    const y = ((i * 79) % (size - 24)) + 12;
    const r = 2.5 + (i % 4) * 1.4;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.anisotropy = Math.max(1, Math.min(8, maxAnisotropy));
  return tex;
}
