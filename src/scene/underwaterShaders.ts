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
    maxPixelRatio: 2.0,
    antialias: true,
    enableShadows: true,
    shadowMapSize: 2048,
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
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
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

        // Seamless horizon scatter blend so seabed outer rim melts invisibly into scene fog
        float horizonBand = exp(-pow((h - 0.48) * 4.2, 2.0));
        vec3 finalCol = (baseCol * (0.46 + uAmbientLight * 0.64) + sunGlow * 0.72 + rippleLight * 0.85);
        finalCol = mix(finalCol, uDeepColor, clamp(horizonBand * 0.72 + (1.0 - smoothstep(0.18, 0.52, h)) * 0.68, 0.0, 1.0));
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
    alphaTest: 0.14,
    alphaToCoverage: true,
    side: THREE.DoubleSide,
    uniforms: {
      uMap: { value: fishTexture },
      uTime: { value: 0 },
      uWaveFreq: { value: waveFreq },
      uWaveAmp: { value: waveAmp },
      uFogColor: { value: new THREE.Color('#0c4a6e') },
      uFogDensity: { value: 0.02 },
      uLightLevel: { value: 0.9 },
      uCamPos: { value: new THREE.Vector3() },
      uFlashlightPos: { value: new THREE.Vector3() },
      uFlashlightDir: { value: new THREE.Vector3(0, 0, -1) },
      uFlashlightPower: { value: 0.0 },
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
      varying vec3 vWorldPos;
      varying vec3 vWorldNormal;

      void main() {
        vUv = uv;
        vPhase = aPhase;
        vec3 pos = position;
        // Flex tail & rear body (left side uv.x < 0.7) in an organic S-wave
        float flexWeight = pow(1.0 - uv.x, 1.6);
        pos.z += sin(uTime * uWaveFreq + aPhase + pos.x * 4.5) * uWaveAmp * flexWeight;

        vec4 worldPos = instanceMatrix * vec4(pos, 1.0);
        vWorldPos = worldPos.xyz;
        vWorldNormal = normalize(mat3(instanceMatrix) * normal);
        vNormalY = vWorldNormal.y;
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
      uniform vec3 uCamPos;
      uniform vec3 uFlashlightPos;
      uniform vec3 uFlashlightDir;
      uniform float uFlashlightPower;
      varying vec2 vUv;
      varying float vFogDepth;
      varying float vNormalY;
      varying float vPhase;
      varying vec3 vWorldPos;
      varying vec3 vWorldNormal;

      void main() {
        vec4 texel = texture2D(uMap, vUv);
        if (texel.a < 0.18) discard;

        // Top-down underwater sunlight + caustic shimmer + Fresnel silver-scale iridescence
        float topLight = 0.72 + 0.38 * clamp(vNormalY * 0.5 + 0.5, 0.0, 1.0);
        float causticGlint = 0.08 * sin(uTime * 3.2 + vPhase + vUv.x * 8.0) * max(0.0, vNormalY);
        vec3 viewDir = normalize(uCamPos - vWorldPos);
        float fresnel = pow(1.0 - abs(dot(normalize(vWorldNormal), viewDir)), 2.5);
        float scaleFlash = fresnel * (0.45 + 0.55 * sin(uTime * 4.2 + vPhase * 2.1));
        // V2: Subsurface scattering rim translucency on fins/silhouette
        float sssRim = pow(1.0 - abs(dot(normalize(vWorldNormal), viewDir)), 1.9) * max(0.25, vNormalY + 0.4);
        vec3 baseLit =
          texel.rgb * (0.42 + uLightLevel * 0.68) * topLight +
          vec3(0.15, 0.35, 0.45) * causticGlint * uLightLevel +
          vec3(0.55, 0.88, 1.0) * scaleFlash * 0.32 * uLightLevel +
          texel.rgb * vec3(0.38, 0.72, 0.85) * sssRim * 0.28 * uLightLevel;

        // Beer-Lambert wavelength absorption (distant baitballs become moody oceanic silhouettes)
        float dist = length(vWorldPos - uCamPos);
        float depth = max(0.0, -vWorldPos.y);
        float opticalPath = dist * 0.65 + depth * 0.3;
        vec3 beer = exp(-opticalPath * vec3(0.085, 0.025, 0.009));

        // Flashlight warm color restoration on nearby fish (Proposal 6: 3800K red-restore cone)
        vec3 toFish = vWorldPos - uFlashlightPos;
        float tDist = length(toFish);
        float cone = smoothstep(0.74, 0.95, dot(toFish / max(tDist, 0.001), normalize(uFlashlightDir)));
        float torch = pow(clamp(uFlashlightPower * cone * exp(-tDist * 0.078), 0.0, 1.0), 0.72);

        vec3 absorbed = baseLit * mix(vec3(1.0), beer, 0.72);
        vec3 lit = mix(absorbed, baseLit * vec3(1.24, 1.08, 0.92), torch);

        float fogFactor = 1.0 - exp(-uFogDensity * uFogDensity * vFogDepth * vFogDepth);
        vec3 finalCol = mix(lit, uFogColor, clamp(fogFactor, 0.0, 1.0));
        gl_FragColor = vec4(finalCol, texel.a);
      }
    `,
  });
}

export interface UnderwaterOpticsUniforms {
  uTime: { value: number };
  uCamPos: { value: THREE.Vector3 };
  uFlashlightPos: { value: THREE.Vector3 };
  uFlashlightDir: { value: THREE.Vector3 };
  uFlashlightPower: { value: number };
  uNightMode: { value: number };
  uAmbientLight: { value: number };
  uFogColor: { value: THREE.Color };
  uFogDensity: { value: number };
}

export function createUnderwaterOpticsUniforms(): UnderwaterOpticsUniforms {
  return {
    uTime: { value: 0 },
    uCamPos: { value: new THREE.Vector3() },
    uFlashlightPos: { value: new THREE.Vector3() },
    uFlashlightDir: { value: new THREE.Vector3(0, 0, -1) },
    uFlashlightPower: { value: 0 },
    uNightMode: { value: 0 },
    uAmbientLight: { value: 0.9 },
    uFogColor: { value: new THREE.Color('#0c4a6e') },
    uFogDensity: { value: 0.024 },
  };
}

/**
 * Injects physically-inspired 0m-30m underwater optics into any MeshStandardMaterial:
 * - Soft dual-layer world-space caustics on upward-facing surfaces (faded smoothly with depth & distance)
 * - Beer-Lambert wavelength absorption (red attenuates rapidly with depth + optical distance)
 * - Flashlight warm-color restoration & subtle rim/subsurface scattering
 * - Dual distance + depth oceanic exponential scatter so distant reefs melt naturally into water
 */
export function applyBeerLambertUnderwaterShader(
  mat: THREE.MeshStandardMaterial,
  uniforms: UnderwaterOpticsUniforms,
  causticsStrength = 0.28,
  swayAmplitude = 0.0,
  fresnelRim = 0.0,
  warmSkinRim = false
): THREE.MeshStandardMaterial {
  mat.customProgramCacheKey = () =>
    `uw-v5-beer-caustics-${causticsStrength.toFixed(2)}-sway-${swayAmplitude.toFixed(2)}-rim-${fresnelRim.toFixed(2)}-skin-${warmSkinRim ? 1 : 0}`;
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uUwTime = uniforms.uTime;
    shader.uniforms.uUwCamPos = uniforms.uCamPos;
    shader.uniforms.uUwFlashPos = uniforms.uFlashlightPos;
    shader.uniforms.uUwFlashDir = uniforms.uFlashlightDir;
    shader.uniforms.uUwFlashPower = uniforms.uFlashlightPower;
    shader.uniforms.uUwNight = uniforms.uNightMode;
    shader.uniforms.uUwAmbient = uniforms.uAmbientLight;
    shader.uniforms.uUwFogColor = uniforms.uFogColor;
    shader.uniforms.uUwFogDensity = uniforms.uFogDensity;
    shader.uniforms.uUwCaustics = { value: causticsStrength };
    shader.uniforms.uUwSway = { value: swayAmplitude };
    shader.uniforms.uUwRim = { value: fresnelRim };
    shader.uniforms.uUwWarmSkin = { value: warmSkinRim ? 1.0 : 0.0 };

    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform float uUwTime;
        uniform float uUwSway;
        varying vec3 vUwWorldPos;
        varying vec3 vUwWorldNormal;`
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        if (uUwSway > 0.001) {
          float swayMask = clamp(transformed.y * 0.72, 0.0, 1.5);
          float phase = 0.0;
          #ifdef USE_INSTANCING
            phase = instanceMatrix[3][0] * 0.45 + instanceMatrix[3][2] * 0.37;
          #endif
          transformed.x += sin(uUwTime * 1.85 + phase + transformed.y * 1.6) * uUwSway * swayMask;
          transformed.z += cos(uUwTime * 1.45 + phase * 1.3 + transformed.y * 1.4) * uUwSway * 0.75 * swayMask;
        }`
      )
      .replace(
        '#include <worldpos_vertex>',
        `#include <worldpos_vertex>
        vec4 uwPos = vec4(transformed, 1.0);
        vec3 uwNorm = objectNormal;
        #ifdef USE_INSTANCING
          uwPos = instanceMatrix * uwPos;
          uwNorm = mat3(instanceMatrix) * uwNorm;
        #endif
        uwPos = modelMatrix * uwPos;
        vUwWorldPos = uwPos.xyz;
        vUwWorldNormal = normalize(mat3(modelMatrix) * uwNorm);`
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform float uUwTime;
        uniform vec3 uUwCamPos;
        uniform vec3 uUwFlashPos;
        uniform vec3 uUwFlashDir;
        uniform float uUwFlashPower;
        uniform float uUwNight;
        uniform float uUwAmbient;
        uniform vec3 uUwFogColor;
        uniform float uUwFogDensity;
        uniform float uUwCaustics;
        uniform float uUwRim;
        uniform float uUwWarmSkin;
        varying vec3 vUwWorldPos;
        varying vec3 vUwWorldNormal;

        float uwCausticWave(vec2 p, float t) {
          float w1 = sin(p.x * 1.35 + t * 1.15 + sin(p.y * 1.05 - t * 0.85));
          float w2 = sin(p.y * 1.52 - t * 0.98 + cos(p.x * 1.18 + t * 0.76));
          float w3 = sin((p.x + p.y) * 0.95 + t * 1.32);
          float c = abs(w1 + w2 * 0.82 + w3 * 0.52) / 2.34;
          return pow(clamp(1.0 - c, 0.0, 1.0), 3.4);
        }`
      )
      .replace(
        '#include <fog_fragment>',
        `
        // 1. Soft dual-layer world-space projected caustics (upward-facing, depth & distance faded to avoid moiré)
        float uwDist = length(vUwWorldPos - uUwCamPos);
        float uwDepth = max(0.0, -vUwWorldPos.y);
        if (uUwCaustics > 0.01 && uUwNight < 0.5) {
          float upFacing = smoothstep(0.18, 0.85, vUwWorldNormal.y);
          float depthFadeC = exp(-uwDepth * 0.055) * smoothstep(34.0, 5.0, uwDist) * uUwAmbient;
          float c1 = uwCausticWave(vUwWorldPos.xz * 0.38, uUwTime);
          float c2 = uwCausticWave(vUwWorldPos.xz * 0.62 + vec2(3.7, -2.1), -uUwTime * 0.78);
          float causticVal = (c1 * 0.58 + c2 * 0.42) * upFacing * depthFadeC * uUwCaustics;
          gl_FragColor.rgb += vec3(0.45, 0.88, 0.98) * causticVal;
        }

        // 2. Lift deep crevices with ambient oceanic blue-teal fill + soft Snell-window wrap light
        float skyWrap = smoothstep(-0.35, 0.95, vUwWorldNormal.y);
        vec3 shadowFill = uUwFogColor * ((0.14 + skyWrap * 0.10) * uUwAmbient * (1.0 - uUwNight * 0.85));
        gl_FragColor.rgb = max(gl_FragColor.rgb, shadowFill);

        // 3. Physically-inspired 0m-30m Beer-Lambert wavelength absorption (gentler close-range hero clarity)
        float opticalPath = uwDist * 0.44 + uwDepth * 0.28;
        vec3 beer = exp(-opticalPath * vec3(0.090, 0.026, 0.010));
        float beerMix = mix(0.45, 0.74, smoothstep(2.5, 9.0, uwDist));

        vec3 toFrag = vUwWorldPos - uUwFlashPos;
        float tDist = length(toFrag);
        float cone = smoothstep(0.73, 0.95, dot(toFrag / max(tDist, 0.001), normalize(uUwFlashDir)));
        float torch = pow(clamp(uUwFlashPower * cone * exp(-tDist * 0.075), 0.0, 1.0), 0.74);

        vec3 absorbedCol = gl_FragColor.rgb * mix(vec3(1.0), beer, beerMix);
        gl_FragColor.rgb = mix(absorbedCol, gl_FragColor.rgb * vec3(1.22, 1.08, 0.93), torch);

        if (uUwNight > 0.5 && torch > 0.05) {
          gl_FragColor.rgb += vec3(0.14, 0.84, 0.66) * torch * 0.22;
        }

        // 4. Soft subsurface / rim backlight + dual-lobe wet neoprene specular & lifelike skin SSS
        if (uUwRim > 0.01) {
          vec3 uwViewDir = normalize(uUwCamPos - vUwWorldPos);
          float uwRim = pow(1.0 - abs(dot(normalize(vUwWorldNormal), uwViewDir)), 2.4);
          float uwBacklit = pow(clamp(dot(uwViewDir, vec3(0.0, -1.0, 0.0)) * 0.5 + 0.5, 0.0, 1.0), 1.8);
          vec3 sssTint = mix(
            mix(vec3(0.28, 0.74, 0.92), vec3(0.78, 0.58, 0.46), uwBacklit * 0.32),
            vec3(0.98, 0.68, 0.52),
            uUwWarmSkin * 0.72
          );
          gl_FragColor.rgb += sssTint * uwRim * uUwRim * (0.55 + 0.45 * uwBacklit) * uUwAmbient * (1.0 - uUwNight * 0.72);
          // Dual-lobe wet neoprene grazing sheen (broad wet-jersey sheen + crisp Fresnel water film)
          if (uUwWarmSkin < 0.5 && uUwRim > 0.25) {
            float broadSheen = pow(uwRim, 1.8) * 0.14;
            float crispFilm = pow(uwRim, 3.4) * 0.30;
            float topMask = max(0.0, vUwWorldNormal.y * 0.6 + 0.4);
            gl_FragColor.rgb += vec3(0.62, 0.90, 1.0) * (broadSheen + crispFilm) * topMask * (uUwAmbient * (1.0 - uUwNight * 0.7) + torch * 0.75);
          }
          // Lifelike warm skin lift underwater so diver face/neck never look cyan-gray
          if (uUwWarmSkin > 0.5) {
            gl_FragColor.rgb += vec3(0.14, 0.06, 0.04) * skyWrap * uUwAmbient * (1.0 - uUwNight * 0.6);
          }
        }

        // 5. Dual distance + water-depth oceanic scatter so distant reefs melt naturally into water
        float depthFogBoost = 1.0 + clamp(uwDepth / 28.0, 0.0, 0.55);
        float uwScatter = (1.0 - exp(-pow(uwDist * uUwFogDensity * depthFogBoost, 1.45))) * (1.0 - torch * 0.55);
        gl_FragColor.rgb = mix(gl_FragColor.rgb, uUwFogColor, clamp(uwScatter * 0.58, 0.0, 0.85));

        #include <fog_fragment>`
      );
  };
  mat.needsUpdate = true;
  return mat;
}

/**
 * Realistic overhead Snell's Window shader:
 * Bright refracted sky/sun disc inside critical angle with animated water ripples,
 * transitioning smoothly to dark total-internal-reflection ocean surface at outer edge.
 */
export function createSnellsWindowShaderMaterial(surfaceHex: string): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uSurfaceColor: { value: new THREE.Color(surfaceHex) },
      uAmbientLight: { value: 0.9 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uSurfaceColor;
      uniform float uAmbientLight;
      varying vec2 vUv;

      void main() {
        vec2 p = (vUv - 0.5) * 2.0;
        float r = length(p);
        if (r > 1.0) discard;

        // Animated dual-layer water surface ripple distortion + Snell critical rim dispersion
        float w1 = sin(p.x * 14.0 + uTime * 1.6 + sin(p.y * 10.0 - uTime * 1.1));
        float w2 = cos(p.y * 18.0 - uTime * 1.4 + cos(p.x * 12.0 + uTime * 0.9));
        float w3 = sin((p.x - p.y) * 24.0 + uTime * 2.1);
        float w4 = cos((p.x + p.y) * 32.0 - uTime * 2.6);
        float ripple = (w1 * 0.42 + w2 * 0.3 + w3 * 0.16 + w4 * 0.12) * 0.095;

        // Snell's critical angle inner core + feathered caustic rim
        float core = 1.0 - smoothstep(0.08, 0.70 + ripple, r);
        float rimRing = exp(-pow((r - (0.68 + ripple * 0.6)) * 9.0, 2.0)) * (0.55 + 0.45 * w3);
        float dispersionRim = exp(-pow((r - (0.72 + ripple * 0.5)) * 12.0, 2.0)) * (0.4 + 0.6 * abs(w4));
        float halo = 1.0 - smoothstep(0.35, 0.98, r);
        float glint = pow(max(0.0, w1 * w2), 2.0) * (1.0 - r) * 0.55;

        vec3 col = mix(uSurfaceColor, vec3(0.94, 0.99, 1.0), clamp(core * 0.72 + glint + rimRing * 0.5, 0.0, 1.0));
        col += vec3(0.18, 0.42, 0.55) * dispersionRim;
        // Proposal 8: Total Internal Reflection (TIR) wavy silvery-cyan shimmer outside Snell critical angle
        float tirMask = smoothstep(0.68, 0.80, r) * (1.0 - smoothstep(0.84, 1.0, r));
        float tirWave = pow(max(0.0, sin(p.x * 18.0 + uTime * 2.2) * cos(p.y * 16.0 - uTime * 1.8)), 1.5);
        col += vec3(0.28, 0.64, 0.82) * tirWave * tirMask * 0.65;
        float alpha = clamp((core * 0.55 + halo * 0.22 + rimRing * 0.28 + dispersionRim * 0.18 + tirMask * tirWave * 0.32 + glint) * uAmbientLight, 0.0, 0.92);
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });
}

/**
 * Animated GLSL shader for flowing underwater sunbeam curtains (水中流光):
 * Scrolling dual-wave light ribbons with soft horizontal/vertical fade.
 */
export function createFlowingLightShaftMaterial(
  sunbeamHex: string,
  phase = 0
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uPhase: { value: phase },
      uColor: { value: new THREE.Color(sunbeamHex) },
      uOpacity: { value: 0.35 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uPhase;
      uniform vec3 uColor;
      uniform float uOpacity;
      varying vec2 vUv;

      void main() {
        float hEdge = sin(vUv.x * 3.14159265);
        float vFade = smoothstep(0.0, 0.78, vUv.y) * (1.0 - smoothstep(0.88, 1.0, vUv.y));

        // Dual flowing light ribbons descending & swaying across the water column
        float flow1 = sin(vUv.x * 11.0 - uTime * 1.15 + vUv.y * 4.5 + uPhase) * 0.5 + 0.5;
        float flow2 = sin(vUv.x * 19.0 + uTime * 0.85 - vUv.y * 6.0 + uPhase * 1.7) * 0.5 + 0.5;
        float shimmer = pow(flow1 * 0.6 + flow2 * 0.4, 1.8);

        float alpha = hEdge * hEdge * vFade * (0.20 + shimmer * 0.72) * uOpacity;
        vec3 col = mix(uColor, vec3(0.88, 0.97, 1.0), shimmer * 0.38);
        gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.36));
      }
    `,
  });
}

/**
 * Step 4: Backscatter & Sunbeam Marine Snow ShaderMaterial.
 * Suspended particles twinkle in sunbeams and glow with warm bokeh backscatter
 * when illuminated by the diver's flashlight cone.
 */
export function createBackscatterParticleShaderMaterial(
  uniforms: UnderwaterOpticsUniforms
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: uniforms.uTime,
      uCamPos: uniforms.uCamPos,
      uFlashlightPos: uniforms.uFlashlightPos,
      uFlashlightDir: uniforms.uFlashlightDir,
      uFlashlightPower: uniforms.uFlashlightPower,
      uNightMode: uniforms.uNightMode,
      uAmbientLight: uniforms.uAmbientLight,
      uPixelRatio: { value: 1.0 },
    },
    vertexShader: /* glsl */ `
      attribute float aSeed;
      uniform float uTime;
      uniform vec3 uFlashlightPos;
      uniform vec3 uFlashlightDir;
      uniform float uFlashlightPower;
      uniform float uPixelRatio;
      varying float vSeed;
      varying float vTorchHit;
      varying float vDist;
      varying float vDepthFade;

      void main() {
        vSeed = aSeed;
        vec3 pos = position;
        pos.x += sin(uTime * 0.7 + aSeed * 12.0) * 0.25;
        pos.z += cos(uTime * 0.6 + aSeed * 9.0) * 0.25;

        vec4 worldPos = modelMatrix * vec4(pos, 1.0);
        vec3 toPart = worldPos.xyz - uFlashlightPos;
        float tDist = length(toPart);
        float cone = smoothstep(0.76, 0.96, dot(toPart / max(tDist, 0.001), normalize(uFlashlightDir)));
        vTorchHit = uFlashlightPower * cone * exp(-tDist * 0.09);

        vec4 mvPosition = viewMatrix * worldPos;
        vDist = max(0.8, -mvPosition.z);
        vDepthFade = exp(-max(0.0, -worldPos.y) * 0.035);

        float tier = fract(aSeed * 7.13);
        float sizeMult = tier > 0.78 ? 1.55 : tier > 0.35 ? 0.95 : 0.58;
        gl_PointSize = clamp((1.0 + vTorchHit * 1.55) * sizeMult * (96.0 / vDist) * uPixelRatio, 1.4, 24.0);
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uNightMode;
      uniform float uAmbientLight;
      varying float vSeed;
      varying float vTorchHit;
      varying float vDist;
      varying float vDepthFade;

      void main() {
        vec2 c = gl_PointCoord - vec2(0.5);
        float r = length(c) * 2.0;
        if (r > 1.0) discard;

        float bokeh = pow(1.0 - r, 2.2);
        float twinkle = 0.65 + 0.35 * sin(uTime * 2.6 + vSeed * 25.0);
        float distFade = exp(-vDist * 0.042);

        vec3 ambientCol = mix(vec3(0.45, 0.86, 1.0), vec3(0.18, 0.55, 0.85), uNightMode);
        vec3 torchCol = vec3(1.0, 0.92, 0.72);
        vec3 col = mix(ambientCol, torchCol, clamp(vTorchHit * 1.25, 0.0, 1.0));

        float baseAlpha = mix(0.32 * uAmbientLight * vDepthFade, 0.08, uNightMode);
        float alpha = bokeh * twinkle * distFade * (baseAlpha + vTorchHit * 0.78);
        gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.92));
      }
    `,
  });
}

/**
 * Volumetric Flashlight Beam Cone Shader (soft Fresnel edge + flowing dust wisps).
 */
export function createVolumetricBeamShaderMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uOpacity: { value: 0 },
      uColor: { value: new THREE.Color('#fef3c7') },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vNormalView;
      varying vec3 vViewDir;
      void main() {
        vUv = uv;
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vNormalView = normalize(normalMatrix * normal);
        vViewDir = normalize(-mvPos.xyz);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uOpacity;
      uniform vec3 uColor;
      varying vec2 vUv;
      varying vec3 vNormalView;
      varying vec3 vViewDir;

      void main() {
        float edge = pow(abs(dot(normalize(vNormalView), normalize(vViewDir))), 1.75);
        float distFade = smoothstep(0.0, 0.15, vUv.y) * (1.0 - smoothstep(0.25, 1.0, vUv.y));
        float wisp = 0.78 + 0.22 * sin(vUv.y * 18.0 - uTime * 2.8 + vUv.x * 12.0);
        float alpha = edge * distFade * wisp * uOpacity;
        gl_FragColor = vec4(uColor, clamp(alpha, 0.0, 0.42));
      }
    `,
  });
}

/**
 * Thermocline Shimmer Veil Shader (wavy cold/warm boundary layer distortion).
 */
export function createThermoclineShimmerMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uOpacity: { value: 0.0 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uOpacity;
      varying vec2 vUv;
      void main() {
        vec2 p = vUv - 0.5;
        float r = length(p) * 2.0;
        if (r > 1.0) discard;
        float w1 = sin(vUv.x * 38.0 + uTime * 2.4 + sin(vUv.y * 22.0 - uTime * 1.6));
        float w2 = cos(vUv.y * 32.0 - uTime * 2.0);
        float ripple = pow(max(0.0, w1 * 0.5 + w2 * 0.5), 2.0);
        float fade = (1.0 - smoothstep(0.35, 1.0, r));
        gl_FragColor = vec4(0.55, 0.92, 1.0, ripple * fade * uOpacity);
      }
    `,
  });
}

/**
 * Proposal 5 + v7.6.0: Load-Driven Hydrodynamic Fin Blade Flex + Underwater Beer-Lambert/Caustics Shader.
 * Bends fin tips smoothly backward during forward power sweeps, forward during back-kick scoops,
 * and keeps blades flat & streamlined during the 33% glide pause.
 */
export function applyFinFlexShader(
  mat: THREE.MeshStandardMaterial,
  uniforms: UnderwaterOpticsUniforms,
  finLoadUniform?: { value: number }
): THREE.MeshStandardMaterial {
  const loadU = finLoadUniform ?? { value: 0.35 };
  mat.customProgramCacheKey = () => 'uw-fin-flex-v2-beer-rim';
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uUwTime = uniforms.uTime;
    shader.uniforms.uUwCamPos = uniforms.uCamPos;
    shader.uniforms.uUwFlashPos = uniforms.uFlashlightPos;
    shader.uniforms.uUwFlashDir = uniforms.uFlashlightDir;
    shader.uniforms.uUwFlashPower = uniforms.uFlashlightPower;
    shader.uniforms.uUwNight = uniforms.uNightMode;
    shader.uniforms.uUwAmbient = uniforms.uAmbientLight;
    shader.uniforms.uUwFogColor = uniforms.uFogColor;
    shader.uniforms.uUwFogDensity = uniforms.uFogDensity;
    shader.uniforms.uFinFlexLoad = loadU;

    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform float uUwTime;
        uniform float uFinFlexLoad;
        varying vec3 vUwWorldPos;
        varying vec3 vUwWorldNormal;`
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        float finFlex = clamp(-transformed.y * 1.45, 0.0, 1.0);
        float flexSq = finFlex * finFlex;
        float loadBend = uFinFlexLoad * 0.14 * flexSq;
        float microRipple = sin(uUwTime * 9.0 + transformed.y * 7.2) * (0.012 + abs(uFinFlexLoad) * 0.028) * flexSq;
        transformed.z += loadBend + microRipple;`
      )
      .replace(
        '#include <worldpos_vertex>',
        `#include <worldpos_vertex>
        vec4 uwPos = modelMatrix * vec4(transformed, 1.0);
        vUwWorldPos = uwPos.xyz;
        vUwWorldNormal = normalize(mat3(modelMatrix) * objectNormal);`
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform float uUwTime;
        uniform vec3 uUwCamPos;
        uniform vec3 uUwFlashPos;
        uniform vec3 uUwFlashDir;
        uniform float uUwFlashPower;
        uniform float uUwNight;
        uniform float uUwAmbient;
        uniform vec3 uUwFogColor;
        uniform float uUwFogDensity;
        varying vec3 vUwWorldPos;
        varying vec3 vUwWorldNormal;`
      )
      .replace(
        '#include <fog_fragment>',
        `float uwDist = length(vUwWorldPos - uUwCamPos);
        float uwDepth = max(0.0, -vUwWorldPos.y);
        float opticalPath = uwDist * 0.44 + uwDepth * 0.28;
        vec3 beer = exp(-opticalPath * vec3(0.088, 0.026, 0.010));
        vec3 fToObj = vUwWorldPos - uUwFlashPos;
        float fDist = max(length(fToObj), 0.0001);
        float fCone = smoothstep(0.68, 0.94, dot(fToObj / fDist, normalize(uUwFlashDir)));
        float fTorch = pow(clamp(uUwFlashPower * fCone * exp(-fDist * 0.08), 0.0, 1.0), 0.78);
        vec3 finAbs = gl_FragColor.rgb * mix(vec3(1.0), beer, 0.52);
        gl_FragColor.rgb = mix(finAbs, gl_FragColor.rgb * vec3(1.18, 1.06, 0.92), fTorch);
        vec3 uwV = normalize(uUwCamPos - vUwWorldPos);
        float rim = pow(1.0 - abs(dot(normalize(vUwWorldNormal), uwV)), 2.2);
        float topFinLight = smoothstep(-0.2, 0.9, vUwWorldNormal.y);
        float finCaustic = pow(max(0.0, sin(vUwWorldPos.x * 2.8 + uUwTime * 1.9) * cos(vUwWorldPos.z * 2.8 - uUwTime * 1.5)), 3.0) * topFinLight * exp(-uwDepth * 0.06);
        gl_FragColor.rgb += vec3(0.32, 0.80, 0.98) * (rim * 0.26 + finCaustic * 0.14) * uUwAmbient * (1.0 - uUwNight * 0.72);
        float uwScatter = (1.0 - exp(-pow(uwDist * uUwFogDensity, 1.45))) * (1.0 - fTorch * 0.55);
        gl_FragColor.rgb = mix(gl_FragColor.rgb, uUwFogColor, clamp(uwScatter * 0.5, 0.0, 0.8));
        #include <fog_fragment>`
      );
  };
  mat.needsUpdate = true;
  return mat;
}

/**
 * Proposal 7: Post-processing Depth-Adaptive Underwater Color Grading LUT Shader.
 */
export const UnderwaterColorGradingShader = {
  uniforms: {
    tDiffuse: { value: null },
    uDepthRatio: { value: 0.2 },
    uFilterMode: { value: 0.0 }, // 0: natural, 1: red-filter, 2: vivid
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform float uDepthRatio;
    uniform float uFilterMode;
    varying vec2 vUv;

    void main() {
      vec4 texel = texture2D(tDiffuse, vUv);
      vec3 c = texel.rgb;
      // Depth-adaptive shallow-turquoise -> mid-cobalt -> deep-indigo color grade
      vec3 shallowGrade = vec3(0.96, 1.03, 1.02);
      vec3 deepGrade = vec3(0.76, 0.92, 1.08);
      vec3 grade = mix(shallowGrade, deepGrade, clamp(uDepthRatio, 0.0, 1.0));
      if (uFilterMode > 0.5 && uFilterMode < 1.5) {
        grade = vec3(1.14, 0.98, 0.90);
      } else if (uFilterMode >= 1.5) {
        grade = vec3(1.06, 1.06, 1.04);
      }
      c *= grade;
      gl_FragColor = vec4(clamp(c, 0.0, 1.0), texel.a);
    }
  `,
};
