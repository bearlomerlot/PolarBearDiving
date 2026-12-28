import assert from 'node:assert/strict';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import fs from 'node:fs';
import { build } from 'esbuild';

const root = process.cwd();
const tmpDir = path.join(root, '.cache', 'engine-tests');
fs.mkdirSync(tmpDir, { recursive: true });

async function loadTsModule(relPath) {
  const outFile = path.join(tmpDir, path.basename(relPath, '.ts') + '.mjs');
  await build({
    entryPoints: [path.join(root, relPath)],
    outfile: outFile,
    bundle: true,
    format: 'esm',
    platform: 'node',
    logLevel: 'silent',
  });
  return import(`${pathToFileURL(outFile).href}?t=${Date.now()}`);
}

// 1. Test diveUnits.ts conversions
const units = await loadTsModule('src/engine/diveUnits.ts');
assert.equal(units.formatDepth(10, 'metric'), '10.0m');
assert.equal(units.formatDepth(10, 'imperial'), '33ft');
assert.equal(units.formatTemp(25, 'metric'), '25°C');
assert.equal(units.formatTemp(25, 'imperial'), '77°F');
assert.equal(units.formatPressureFull(200, 'metric'), '200 bar');
assert.equal(units.formatPressureFull(200, 'imperial'), '2901 psi');
assert.equal(units.formatAscentRate(9, 'metric'), '9m/m');
assert.equal(units.formatAscentRate(9, 'imperial'), '30f/m');

// 2. Test diveLogbook.ts stats & CSV/JSON export
const logbook = await loadTsModule('src/engine/diveLogbook.ts');
const sampleEntries = [
  {
    id: 't1',
    diveNumber: 1,
    date: '2026-12-28',
    siteName: 'Kenting "Outlet" Reef',
    entryMethod: 'shore',
    maxDepthM: 18.5,
    durationSec: 2400,
    avgSacLMin: 13.2,
    remainingBar: 85,
    waterTempC: 26.5,
    score: 420,
    missionsCompleted: 2,
    photoCount: 4,
  },
  {
    id: 't2',
    diveNumber: 2,
    date: '2026-12-28',
    siteName: 'Palau Blue Corner',
    entryMethod: 'boat',
    maxDepthM: 28.0,
    durationSec: 2700,
    avgSacLMin: 14.8,
    remainingBar: 65,
    waterTempC: 28.0,
    score: 680,
    missionsCompleted: 3,
    photoCount: 6,
  },
];
const stats = logbook.computeLogbookStats(sampleEntries);
assert.equal(stats.totalDives, 2);
assert.equal(stats.totalBottomMinutes, 85);
assert.equal(stats.deepestDepthM, 28.0);
assert.equal(stats.totalPhotos, 10);
assert.equal(stats.bestScore, 680);
assert.equal(stats.sacTier, 'pro');

const csv = logbook.exportDiveLogCsv(sampleEntries);
assert.ok(csv.includes('"Kenting ""Outlet"" Reef"'), 'CSV should escape quotes');
const parsedJson = JSON.parse(logbook.exportDiveLogJson(sampleEntries));
assert.equal(parsedJson.app, 'PolarBearDiving');
assert.equal(parsedJson.stats.totalDives, 2);
assert.equal(parsedJson.entries.length, 2);

// 3. Test buoyancyPhysics.ts physical invariants
const phys = await loadTsModule('src/engine/buoyancyPhysics.ts');
const profile = { name: 'Tester', gender: 'male', certification: 'aow', heightCm: 175, weightKg: 72 };
const gear = { suitId: 'wetsuit-5mm', cylinderId: 'al80', ballastWeightKg: 6.0 };
const recBallast = phys.estimateRecommendedBallastKg(profile, gear);
assert.ok(recBallast >= 2 && recBallast <= 14, `Reasonable ballast expected, got ${recBallast}`);

const bcdShallow = phys.computeNeutralBcdLiters({
  profile,
  gear,
  depthM: 5,
  drysuitAirLiters: 0,
  tankPressureBar: 200,
});
const bcdDeep = phys.computeNeutralBcdLiters({
  profile,
  gear,
  depthM: 25,
  drysuitAirLiters: 0,
  tankPressureBar: 200,
});
assert.ok(
  bcdDeep > bcdShallow,
  `Neoprene compresses at depth so neutral BCD air must increase (${bcdDeep} > ${bcdShallow})`
);

const pgLow = phys.computePressureGroup(5);
const pgHigh = phys.computePressureGroup(30);
assert.ok(pgHigh > pgLow, `Pressure group should advance with nitrogen (${pgHigh} > ${pgLow})`);

// 3b. Drysuit ballast must be realistically heavier than 5mm wetsuit & chest inflate/deflate must couple to BCD
const wet5Rec = phys.estimateRecommendedBallastKg(profile, { suitId: 'wetsuit-5mm', cylinderId: 'steel-hp100', ballastWeightKg: 5.0 });
const dryRec = phys.estimateRecommendedBallastKg(profile, { suitId: 'drysuit', cylinderId: 'steel-hp100', ballastWeightKg: 11.0 });
assert.ok(
  dryRec >= wet5Rec + 3.5 && dryRec >= 9.0,
  `Drysuit recommended ballast must be significantly heavier than 5mm wetsuit (dry=${dryRec}kg vs wet5=${wet5Rec}kg)`
);
const dryGear = { suitId: 'drysuit', cylinderId: 'steel-hp100', ballastWeightKg: dryRec };
const baseDry = phys.createInitialPhysicsState(profile, dryGear, 8, 'boat', 0);
const baseControls = {
  moveForward: false, moveBackward: false,
  bcdInflate: false, bcdDeflate: false,
  drysuitInflate: false, drysuitDeflate: false,
  kickStyle: 'frog', flashlightMode: 'off',
  dpvEnabled: false, dpvSpeedLevel: 1,
};
const afterDryInflate = phys.stepDivePhysics({
  state: baseDry, profile, gear: dryGear,
  controls: { ...baseControls, drysuitInflate: true },
  dt: 0.1, maxDepthM: 35, headingRad: 0,
  currentSpeedMs: 0, currentDirectionDeg: 0,
  waterTempC: 8, ambientLight: 0.7, isNightDive: false,
  lowVisibilityActive: false, surgeVerticalMs: 0,
});
assert.ok(
  afterDryInflate.bcdAirLiters > baseDry.bcdAirLiters + 0.15,
  `Drysuit chest inflate must also increase bcdAirLiters (${afterDryInflate.bcdAirLiters} > ${baseDry.bcdAirLiters})`
);
const afterDryDeflate = phys.stepDivePhysics({
  state: afterDryInflate, profile, gear: dryGear,
  controls: { ...baseControls, drysuitDeflate: true },
  dt: 0.1, maxDepthM: 35, headingRad: 0,
  currentSpeedMs: 0, currentDirectionDeg: 0,
  waterTempC: 8, ambientLight: 0.7, isNightDive: false,
  lowVisibilityActive: false, surgeVerticalMs: 0,
});
assert.ok(
  afterDryDeflate.bcdAirLiters < afterDryInflate.bcdAirLiters - 0.15,
  `Drysuit chest deflate must also decrease bcdAirLiters (${afterDryDeflate.bcdAirLiters} < ${afterDryInflate.bcdAirLiters})`
);

// 4. Test environmentEngine.ts (thermocline cooling, night/storm lighting, compass labels)
const env = await loadTsModule('src/engine/environmentEngine.ts');
const mockSite = {
  id: 'test-reef',
  name: 'Test Reef',
  region: 'Taiwan',
  latitude: 22.0,
  maxDepthM: 30,
  visibilityM: 25,
  winterSurfaceTempC: 23,
  summerSurfaceTempC: 29,
  thermoclineDepthM: 16,
  thermoclineDropC: 3.5,
  baseCurrentSpeedMs: 0.4,
  currentDirectionDeg: 90,
  topography: 'coral-reef',
  climate: 'tropical',
  panorama: { palette: { surface: '#38bdf8', midwater: '#0284c7', deep: '#0c4a6e', seabed: '#d6be96', sunbeam: '#bae6fd' } },
};
const daySunny = env.computeLightingState(mockSite, 5, '12:00', 'sunny');
const dayStorm = env.computeLightingState(mockSite, 5, '12:00', 'stormy');
const nightDive = env.computeLightingState(mockSite, 5, '22:00', 'sunny');
assert.equal(daySunny.isNightDive, false);
assert.equal(nightDive.isNightDive, true);
assert.ok(dayStorm.ambientLight < daySunny.ambientLight, 'Stormy weather must reduce underwater ambient light');
assert.ok(nightDive.ambientLight < dayStorm.ambientLight, 'Night dive must be darker than stormy day');

const tempShallow = env.computeWaterTemperatureC(mockSite, 7, 1);
const tempDeep = env.computeWaterTemperatureC(mockSite, 7, 28);
assert.ok(tempDeep < tempShallow - 3.0, `Thermocline must cool deep water (${tempDeep} < ${tempShallow})`);
assert.equal(env.formatDirectionLabel(0), 'N');
assert.equal(env.formatDirectionLabel(90), 'E');
assert.equal(env.formatDirectionLabel(180), 'S');
assert.equal(env.formatDirectionLabel(270), 'W');

// 5. Test bathymetryChartService.ts real-world dive site signatures
const bathy = await loadTsModule('src/engine/bathymetryChartService.ts');
const pPalau = bathy.estimateBathymetryProfile(7.133, 134.221, { name: 'Palau Blue Corner' });
const pBlueHole = bathy.estimateBathymetryProfile(17.316, -87.535, { name: 'Great Blue Hole' });
const pManta = bathy.estimateBathymetryProfile(4.287, 73.562, { name: 'Manta Point' });
const pRas = bathy.estimateBathymetryProfile(27.724, 34.259, { name: 'Ras Mohammed Shark & Yolanda' });
assert.ok(pPalau.profileSourceLabel.startsWith('Real Profile:'), 'Palau Blue Corner should match real signature');
assert.ok(pBlueHole.profileSourceLabel.startsWith('Real Profile:'), 'Great Blue Hole should match real signature');
assert.ok(pManta.profileSourceLabel.startsWith('Real Profile:'), 'Manta Point should match real signature');
assert.ok(pRas.profileSourceLabel.startsWith('Real Profile:'), 'Ras Mohammed should match real signature');
assert.ok(
  pBlueHole.slopeDegrees > pManta.slopeDegrees + 40,
  `Blue Hole shaft slope (${pBlueHole.slopeDegrees}) must be far steeper than Manta Point (${pManta.slopeDegrees})`
);
assert.notDeepEqual(
  pPalau.depthProfileM,
  pRas.depthProfileM,
  'Distinct real dive sites must produce distinct bathymetry cross-sections'
);

console.log('[test-dive-engines] Passed all unit & physics invariants (diveUnits, diveLogbook, buoyancyPhysics, environmentEngine, bathymetryChartService)!');
