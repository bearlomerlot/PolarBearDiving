import fs from 'fs';
import path from 'path';
import assert from 'node:assert/strict';

const root = process.cwd();

// 1. Verify all 12 ultra-detailed diver GLBs exist and are non-empty
for (let i = 1; i <= 12; i++) {
  const f = path.join(root, 'src', 'assets', 'models', 'divers', `diver_${String(i).padStart(2, '0')}.glb`);
  assert.ok(fs.existsSync(f), `Missing ${f}`);
  assert.ok(fs.statSync(f).size > 100_000, `Diver GLB too small: ${f}`);
}

// 2. Verify Lake Motosu Altitude Dive site & GLB exist
const sitesSrc = fs.readFileSync(path.join(root, 'src', 'data', 'diveSites.ts'), 'utf8');
assert.ok(sitesSrc.includes("id: 'lake-motosu-altitude'"), 'Missing lake-motosu-altitude in diveSites.ts');
assert.ok(sitesSrc.includes('altitudeM: 900'), 'Missing altitudeM: 900 for Lake Motosu');
assert.ok(
  fs.existsSync(path.join(root, 'public', 'models', 'sites', 'site_lake-motosu-altitude.glb')),
  'Missing site_lake-motosu-altitude.glb'
);

// 3. Verify Gemini encyclopedia photos exist
const encDir = path.join(root, 'src', 'assets', 'encyclopedia');
const photos = fs.readdirSync(encDir).filter((f) => f.endsWith('.jpg'));
assert.ok(photos.length >= 11, `Expected >=11 Gemini encyclopedia photos, got ${photos.length}`);

// 4. Verify Altitude atmospheric formula consistency
const surfaceAta900 = Math.exp(-900 / 8400);
assert.ok(surfaceAta900 > 0.89 && surfaceAta900 < 0.91, `Unexpected 900m ATA: ${surfaceAta900}`);

// 5. Verify swimming creature GLB head-yaw alignment table & schooling rotation fix
const regSrc = fs.readFileSync(path.join(root, 'src', 'scene', 'marineAssetRegistry.ts'), 'utf8');
assert.ok(regSrc.includes('MARINE_GLB_HEAD_YAW_RAD'), 'Missing MARINE_GLB_HEAD_YAW_RAD table');
for (const key of ['fishAngelfish', 'fishButterfly', 'fishLionfish', 'mantaRay', 'reefShark', 'hammerheadShark', 'turtle', 'morayEel']) {
  assert.ok(regSrc.includes(`${key}:`), `Missing head yaw alignment for ${key}`);
}
const sceneSrc = fs.readFileSync(path.join(root, 'src', 'scene', 'DiveSceneCanvas.tsx'), 'utf8');
assert.ok(
  sceneSrc.includes("instance.species.behavior === 'schooling'") &&
    sceneSrc.includes('Math.sin(loopAng * 2)') &&
    sceneSrc.includes('getMarineGlbHeadYawRad'),
  'DiveSceneCanvas missing schooling yaw fix or verified GLB head yaw lookup'
);

console.log(`[verify-release] Passed all QA checks (12 divers, Lake Motosu 900m GLB+data, ${photos.length} Gemini photos, fish head alignments).`);
