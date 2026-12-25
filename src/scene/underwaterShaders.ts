import * as THREE from 'three';

export type QualityTier = 'high' | 'eco';

export interface UnderwaterQualityConfig {
  maxPixelRatio: number;
  antialias: boolean;
  enableShadows: boolean;
  shadowMapSize: number;
  seabedSegments: number;
  coralCount: number;
  instancedCoralCount: number;
  schoolFishCount: number;
  marineSnowCount: number;
  causticUpdateIntervalMs: number;
}

/**
 * Tunable performance & visual quality presets for desktop vs mobile/tablet GPUs.
 * Adjust these values to balance visual richness and battery/thermals.
 */
export const QUALITY_PRESETS: Record<QualityTier, UnderwaterQualityConfig> = {
  high: {
    maxPixelRatio: 1.75,
    antialias: true,
    enableShadows: true,
    shadowMapSize: 1024,
    seabedSegments: 96,
    coralCount: 84,
    instancedCoralCount: 14000,
    schoolFishCount: 1200,
    marineSnowCount: 420,
    causticUpdateIntervalMs: 55,
  },
  eco: {
    maxPixelRatio: 1.25,
    antialias: false,
    enableShadows: false,
    shadowMapSize: 512,
    seabedSegments: 60,
    coralCount: 48,
    instancedCoralCount: 7000,
    schoolFishCount: 600,
    marineSnowCount: 180,
    causticUpdateIntervalMs: 95,
  },
};

/**
 * Detects mobile/tablet browsers so initial rendering can adapt smoothly.
 */
export function isMobileOrTabletDevice(): boolean {
  if (typeof navigator === 'undefined') return false;
  const isTouchDevice = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(
    navigator.userAgent
  );
  const mem = (navigator as unknown as { deviceMemory?: number }).deviceMemory;
  const cores = navigator.hardwareConcurrency;
  const isLowSpec = (typeof mem === 'number' && mem <= 4) || (typeof cores === 'number' && cores <= 4);
  return isTouchDevice || isLowSpec;
}

/**
 * Generates a soft radial bokeh/bubble sprite texture procedurally on canvas
 * so suspended marine snow and micro-bubbles look round and organic instead of square pixels.
 */
export function createSoftParticleTexture(): THREE.CanvasTexture {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createRadialGradient(
    size / 2,
    size / 2,
    1,
    size / 2,
    size / 2,
    size / 2
  );
  grad.addColorStop(0.0, 'rgba(255, 255, 255, 0.95)');
  grad.addColorStop(0.35, 'rgba(210, 244, 255, 0.55)');
  grad.addColorStop(0.75, 'rgba(125, 211, 252, 0.15)');
  grad.addColorStop(1.0, 'rgba(125, 211, 252, 0.0)');

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Custom GLSL ShaderMaterial for the 360° underwater water column:
 * - Smooth vertical depth gradient (Snell's window zenith -> turquoise midwater -> deep abyss)
 * - Soft animated volumetric sunray / god-ray shimmer (replaces hard ConeGeometry meshes)
 * - Blends cleanly with depth attenuation, night-dive darkness, and low-visibility turbidity.
 */
export function createUnderwaterDomeShaderMaterial(
  surfaceHex: string,
  midwaterHex: string,
  deepHex: string,
  blenderPanoTexture?: THREE.Texture
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uDepthRatio: { value: 0.25 },
      uAmbientLight: { value: 0.85 },
      uNightMode: { value: 0.0 },
      uSurfaceColor: { value: new THREE.Color(surfaceHex) },
      uMidColor: { value: new THREE.Color(midwaterHex) },
      uDeepColor: { value: new THREE.Color(deepHex) },
      uPanoTex: { value: blenderPanoTexture ?? null },
      uHasPano: { value: blenderPanoTexture ? 1.0 : 0.0 },
    },
    vertexShader: /* glsl */ `
      varying vec3 vWorldDir;
      varying vec2 vUv;
      void main() {
        vUv = uv;
        vWorldDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uDepthRatio;
      uniform float uAmbientLight;
      uniform float uNightMode;
      uniform vec3 uSurfaceColor;
      uniform vec3 uMidColor;
      uniform vec3 uDeepColor;
      uniform sampler2D uPanoTex;
      uniform float uHasPano;

      varying vec3 vWorldDir;
      varying vec2 vUv;

      void main() {
        float y = clamp(vWorldDir.y, -1.0, 1.0);
        float h = y * 0.5 + 0.5;

        // Base water column gradient (lighter, clearer aqua-blue tone)
        vec3 baseCol = mix(uDeepColor * 0.92, uMidColor, smoothstep(0.18, 0.56, h));
        baseCol = mix(baseCol, uSurfaceColor, smoothstep(0.58, 0.96, h));

        // Optional Blender 360 texture blended subtly for horizon reef richness
        if (uHasPano > 0.5) {
          vec3 panoCol = texture2D(uPanoTex, vUv).rgb;
          baseCol = mix(baseCol, panoCol * uMidColor * 1.45, 0.16);
        }

        // Snell's window water-surface wave ripples at zenith
        float ripple1 = sin(vWorldDir.x * 26.0 + uTime * 1.4) * cos(vWorldDir.z * 22.0 - uTime * 1.1);
        float ripple2 = sin((vWorldDir.x + vWorldDir.z) * 42.0 - uTime * 1.9);
        float surfaceMask = smoothstep(0.68, 0.96, h);
        vec3 rippleLight = uSurfaceColor * 0.38 * (ripple1 * 0.6 + ripple2 * 0.4) * surfaceMask * (1.0 - uNightMode);

        // Soft diagonal volumetric sunbeams / god rays descending from surface
        float angle = atan(vWorldDir.z, vWorldDir.x + vWorldDir.y * 0.35);
        float ray1 = sin(angle * 8.0 + uTime * 0.35) * 0.5 + 0.5;
        float ray2 = sin(angle * 15.0 - uTime * 0.22 + 1.4) * 0.5 + 0.5;
        float rayMask = pow(ray1 * 0.58 + ray2 * 0.42, 2.0);
        float zenithFade = smoothstep(0.42, 0.94, h) * (1.0 - uDepthRatio * 0.6);
        vec3 sunGlow = uSurfaceColor * 1.25 * rayMask * zenithFade * 0.45 * (1.0 - uNightMode);

        vec3 finalCol = (baseCol * (0.48 + uAmbientLight * 0.72) + sunGlow + rippleLight);
        finalCol = mix(finalCol, vec3(0.45, 0.8, 0.94), 0.16 * (1.0 - uNightMode));
        finalCol *= mix(1.0, 0.14, uNightMode);

        gl_FragColor = vec4(finalCol, 1.0);
      }
    `,
  });
}

/**
 * Custom GLSL InstancedMesh ShaderMaterial for swimming fish:
 * - Applies smooth S-wave tail/body undulation on the GPU
 * - Supports per-instance phase offset (`aPhase`)
 * - Blends cleanly with underwater depth fog.
 */
export function createSwimmingFishShaderMaterial(
  fishTexture: THREE.Texture,
  waveFreq = 7.5,
  waveAmp = 0.11
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    alphaTest: 0.18,
    side: THREE.DoubleSide,
    uniforms: {
      uMap: { value: fishTexture },
      uTime: { value: 0 },
      uWaveFreq: { value: waveFreq },
      uWaveAmp: { value: waveAmp },
      uFogColor: { value: new THREE.Color('#0c4a6e') },
      uFogDensity: { value: 0.02 },
      uLightLevel: { value: 0.9 },
    },
    vertexShader: /* glsl */ `
      attribute float aPhase;
      uniform float uTime;
      uniform float uWaveFreq;
      uniform float uWaveAmp;
      varying vec2 vUv;
      varying float vFogDepth;
      varying float vNormalY;
      varying float vPhase;

      void main() {
        vUv = uv;
        vPhase = aPhase;
        vec3 pos = position;
        // Flex tail & rear body (left side uv.x < 0.7) in an organic S-wave
        float flexWeight = pow(1.0 - uv.x, 1.6);
        pos.z += sin(uTime * uWaveFreq + aPhase + pos.x * 4.5) * uWaveAmp * flexWeight;

        vec4 worldPos = instanceMatrix * vec4(pos, 1.0);
        vNormalY = normalize((instanceMatrix * vec4(normal, 0.0)).y);
        vec4 mvPosition = viewMatrix * worldPos;
        vFogDepth = -mvPosition.z;
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D uMap;
      uniform float uTime;
      uniform vec3 uFogColor;
      uniform float uFogDensity;
      uniform float uLightLevel;
      varying vec2 vUv;
      varying float vFogDepth;
      varying float vNormalY;
      varying float vPhase;

      void main() {
        vec4 texel = texture2D(uMap, vUv);
        if (texel.a < 0.18) discard;

        // Top-down underwater sunlight + caustic shimmer on upper flank
        float topLight = 0.72 + 0.38 * clamp(vNormalY * 0.5 + 0.5, 0.0, 1.0);
        float causticGlint = 0.08 * sin(uTime * 3.2 + vPhase + vUv.x * 8.0) * max(0.0, vNormalY);
        vec3 lit = texel.rgb * (0.42 + uLightLevel * 0.68) * topLight + vec3(0.15, 0.35, 0.45) * causticGlint * uLightLevel;

        float fogFactor = 1.0 - exp(-uFogDensity * uFogDensity * vFogDepth * vFogDepth);
        vec3 finalCol = mix(lit, uFogColor, clamp(fogFactor, 0.0, 1.0));
        gl_FragColor = vec4(finalCol, texel.a);
      }
    `,
  });
}
