import * as THREE from 'three';
import { PanoramaSource } from '../types/dive';

/**
 * Creates a procedural 360° equirectangular underwater CanvasTexture
 * with animated caustic sunbeams, depth gradient, distant reef silhouettes,
 * and floating marine snow—serving as a reliable offline/cross-origin fallback
 * alongside YouTube 360° or local MP4 equirectangular video sources.
 */
export function createProceduralPanoramaTexture(
  source: PanoramaSource
): { texture: THREE.CanvasTexture; update: (elapsedSec: number, depthRatio: number) => void } {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  const texture = new THREE.CanvasTexture(canvas);
  texture.mapping = THREE.EquirectangularReflectionMapping;
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;

  const draw = (elapsedSec: number, depthRatio: number) => {
    const w = canvas.width;
    const h = canvas.height;

    // 1. Vertical underwater gradient (zenith -> horizon -> seabed)
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0.0, source.palette.surface);
    grad.addColorStop(0.32, source.palette.midwater);
    grad.addColorStop(0.66, source.palette.deep);
    grad.addColorStop(1.0, source.palette.seabed);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // 2. Animated Snell's window & god-rays from surface (dimmer at greater depth)
    const rayAlpha = Math.max(0.04, 0.34 * (1 - depthRatio * 0.85));
    ctx.save();
    for (let i = 0; i < 14; i++) {
      const baseX = ((i / 14) * w + Math.sin(elapsedSec * 0.35 + i) * 28 + w) % w;
      const beamWidth = 28 + (i % 4) * 14;
      const beamGrad = ctx.createLinearGradient(baseX, 0, baseX + 40, h * 0.65);
      beamGrad.addColorStop(0, hexToRgba(source.palette.sunbeam, rayAlpha));
      beamGrad.addColorStop(1, hexToRgba(source.palette.sunbeam, 0));
      ctx.fillStyle = beamGrad;
      ctx.beginPath();
      ctx.moveTo(baseX - beamWidth * 0.3, 0);
      ctx.lineTo(baseX + beamWidth * 0.3, 0);
      ctx.lineTo(baseX + beamWidth * 1.4, h * 0.65);
      ctx.lineTo(baseX - beamWidth * 0.6, h * 0.65);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // 3. Distant 360° underwater terrain ridge silhouettes along the horizon
    ctx.save();
    ctx.fillStyle = hexToRgba(source.palette.deep, 0.55);
    ctx.beginPath();
    ctx.moveTo(0, h);
    for (let x = 0; x <= w; x += 16) {
      const t = (x / w) * Math.PI * 2;
      const ridge =
        Math.sin(t * 3) * 22 +
        Math.cos(t * 7 + 1.2) * 12 +
        Math.sin(t * 13) * 6;
      ctx.lineTo(x, h * 0.64 + ridge);
    }
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // 4. Subtle surface ripple caustic ring at top pole
    ctx.save();
    ctx.strokeStyle = hexToRgba(source.palette.sunbeam, rayAlpha * 0.7);
    ctx.lineWidth = 2;
    for (let r = 0; r < 5; r++) {
      const y = 18 + r * 14 + Math.sin(elapsedSec * 1.2 + r) * 3;
      ctx.beginPath();
      ctx.moveTo(0, y);
      for (let x = 0; x <= w; x += 32) {
        ctx.lineTo(x, y + Math.sin(x * 0.03 + elapsedSec + r) * 4);
      }
      ctx.stroke();
    }
    ctx.restore();

    texture.needsUpdate = true;
  };

  draw(0, 0.1);
  return { texture, update: draw };
}

/**
 * Helper to build a YouTube 360° embed URL for reference viewing
 * (e.g. https://youtu.be/eKumVFvGHFA?si=CrEQugIxGcac-1eZ).
 */
export function buildYouTube360EmbedUrl(videoId: string): string {
  const params = new URLSearchParams({
    autoplay: '1',
    mute: '1',
    loop: '1',
    playlist: videoId,
    playsinline: '1',
    rel: '0',
    modestbranding: '1',
  });
  return `https://www.youtube.com/embed/${videoId}?${params.toString()}`;
}

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '');
  const bigint = parseInt(clean, 16);
  const r = (bigint >> 16) & 255;
  const g = (bigint >> 8) & 255;
  const b = bigint & 255;
  return `rgba(${r}, ${g}, ${b}, ${alpha.toFixed(3)})`;
}
