import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const root = path.resolve(__dirname, '..');
const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
const ver = pkg.version || '7.6.0';
const tag = `v${ver}`;

const javaHome = 'C:\\Program Files\\Microsoft\\jdk-21.0.13.103-hotspot';
const androidHome = path.join(process.env.LOCALAPPDATA || '', 'Android', 'Sdk');
const env = {
  ...process.env,
  JAVA_HOME: javaHome,
  ANDROID_HOME: androidHome,
  PATH: `${javaHome}\\bin;C:\\Program Files\\Git\\cmd;C:\\Program Files\\GitHub CLI;${process.env.PATH || ''}`,
};

function run(cmd, args, cwd = root) {
  console.log(`\n> ${cmd} ${args.join(' ')}`);
  const isWinCmd = process.platform === 'win32' && /\.(cmd|bat)$/i.test(cmd);
  const res = spawnSync(cmd, args, {
    cwd,
    env,
    stdio: 'inherit',
    shell: isWinCmd,
  });
  if (res.status !== 0) {
    console.error(`\n[ERROR] Command failed (${res.status}): ${cmd} ${args.join(' ')}`);
    process.exit(res.status || 1);
  }
}

console.log(`=== PolarBearDiving Automated Build & Deploy (${tag}) ===`);

// Auto-sync any Gemini-generated entry / DSMB keyframes from conversation artifacts into public/images/animations/
const artifactDir = 'C:\\Users\\海外営業１\\.gemini\\antigravity\\brain\\724d0caa-24e7-4481-adee-42eddaf39692';
const animOutDir = path.join(root, 'public', 'images', 'animations');
const keyframePrefixes = [
  'entry_giant_stride_1',
  'entry_giant_stride_2',
  'entry_giant_stride_3',
  'entry_back_roll_1',
  'entry_back_roll_2',
  'entry_back_roll_3',
  'entry_shore_1',
  'entry_shore_2',
  'entry_shore_3',
  'smb_deploy_1',
  'smb_deploy_2',
  'smb_deploy_3',
];
if (fs.existsSync(artifactDir)) {
  const artFiles = fs.readdirSync(artifactDir);
  let synced = 0;
  fs.mkdirSync(animOutDir, { recursive: true });
  for (const prefix of keyframePrefixes) {
    const matches = artFiles
      .filter((f) => f.startsWith(prefix) && /\.(jpg|jpeg|png)$/i.test(f))
      .map((f) => ({ f, mtime: fs.statSync(path.join(artifactDir, f)).mtimeMs }))
      .sort((a, b) => b.mtime - a.mtime);
    if (matches.length > 0) {
      fs.copyFileSync(path.join(artifactDir, matches[0].f), path.join(animOutDir, `${prefix}.jpg`));
      synced++;
    }
  }
  if (synced > 0) console.log(`  [INFO] Synced ${synced}/12 animation keyframes to public/images/animations/`);

  // Optional auto-sync for shop mask & PADI hand signal photos when present in artifacts
  const shopOutDir = path.join(root, 'public', 'images', 'shop');
  const maskMatch = artFiles
    .filter((f) => f.startsWith('shop_cat_mask') && /\.(jpg|jpeg|png)$/i.test(f))
    .map((f) => ({ f, mtime: fs.statSync(path.join(artifactDir, f)).mtimeMs }))
    .sort((a, b) => b.mtime - a.mtime);
  if (maskMatch.length > 0) {
    fs.mkdirSync(shopOutDir, { recursive: true });
    fs.copyFileSync(path.join(artifactDir, maskMatch[0].f), path.join(shopOutDir, 'cat_mask.jpg'));
    console.log('  [INFO] Synced shop mask photo to public/images/shop/cat_mask.jpg');
  }

  const sigOutDir = path.join(root, 'public', 'images', 'signals');
  const sigPrefixes = ['signal_ok', 'signal_up', 'signal_down', 'signal_air_check', 'signal_half_air', 'signal_low_air', 'signal_problem', 'signal_look'];
  let sigSynced = 0;
  for (const prefix of sigPrefixes) {
    const matches = artFiles
      .filter((f) => f.startsWith(prefix) && /\.(jpg|jpeg|png)$/i.test(f))
      .map((f) => ({ f, mtime: fs.statSync(path.join(artifactDir, f)).mtimeMs }))
      .sort((a, b) => b.mtime - a.mtime);
    if (matches.length > 0) {
      fs.mkdirSync(sigOutDir, { recursive: true });
      fs.copyFileSync(path.join(artifactDir, matches[0].f), path.join(sigOutDir, `${prefix}.jpg`));
      sigSynced++;
    }
  }
  if (sigSynced > 0) console.log(`  [INFO] Synced ${sigSynced}/8 hand signal photos to public/images/signals/`);
}

console.log('\n[1/7] Building web bundle...');
run('npm.cmd', ['run', 'build']);

console.log('\n[2/7] Running automated tests...');
run('npm.cmd', ['test']);

console.log('\n[3/7] Syncing Capacitor Android assets...');
run('npx.cmd', ['cap', 'sync', 'android']);

const pkgDebugDir = path.join(root, 'android', 'app', 'build', 'intermediates', 'incremental', 'packageDebug');
if (fs.existsSync(pkgDebugDir)) {
  fs.rmSync(pkgDebugDir, { recursive: true, force: true });
}

console.log('\n[4/7] Building Android Debug APK...');
run('gradlew.bat', ['assembleDebug', '--no-daemon'], path.join(root, 'android'));

const apkSrc = path.join(root, 'android', 'app', 'build', 'outputs', 'apk', 'debug', 'app-debug.apk');
const releasesDir = path.join(root, 'releases');
const distStandaloneDir = path.join(root, 'dist-standalone');
const releaseApk = path.join(releasesDir, `PolarBearDiving_v.${ver}.apk`);
const standaloneApk = path.join(distStandaloneDir, 'PolarBearDiving.apk');
const desktopApk = 'C:\\Users\\海外営業１\\OneDrive - シンワフーズケミカル株式会社\\桌面\\PolarBearDiving.apk';

fs.mkdirSync(releasesDir, { recursive: true });
fs.mkdirSync(distStandaloneDir, { recursive: true });
fs.copyFileSync(apkSrc, releaseApk);
fs.copyFileSync(apkSrc, standaloneApk);
try {
  fs.copyFileSync(apkSrc, desktopApk);
  console.log(`  Copied to OneDrive Desktop: ${desktopApk}`);
} catch (err) {
  console.warn(`  [WARN] Could not copy to OneDrive Desktop: ${err.message}`);
}

console.log('\n[5/7] Committing, tagging, and pushing GitHub main...');
const iosWfPath = path.join(root, '.github', 'workflows', 'build-ios-app.yml');
if (fs.existsSync(iosWfPath)) {
  fs.rmSync(iosWfPath, { force: true });
  console.log('  [INFO] Removed .github/workflows/build-ios-app.yml (preserved in docs/build-ios-app.yml)');
}
const wfCheck = spawnSync('git', ['log', 'origin/main..HEAD', '--', '.github/workflows/build-ios-app.yml'], {
  cwd: root,
  env,
  encoding: 'utf8',
});
if (wfCheck.status === 0 && (wfCheck.stdout || '').trim().length > 0) {
  console.log('  [INFO] Resetting unpushed commit containing workflow file (Option B)...');
  run('git', ['reset', '--soft', 'origin/main']);
  spawnSync('git', ['rm', '-f', '--cached', '--ignore-unmatch', '.github/workflows/build-ios-app.yml'], {
    cwd: root,
    env,
    stdio: 'inherit',
  });
}
run('git', ['add', '-A']);
const diffClean = spawnSync('git', ['diff', '--cached', '--quiet'], { cwd: root, env });
if (diffClean.status !== 0) {
  run('git', ['commit', '-m', `Release ${tag}: drysuit BCD coupling, heavier ballast, fish head alignment, real bathymetry, 127 encyclopedia photos & diver seals/valves`]);
} else {
  console.log('  [INFO] No new staged changes to commit.');
}
run('git', ['tag', '-f', tag]);
run('git', ['push', 'origin', 'main']);
run('git', ['push', 'origin', tag, '--force']);

console.log('\n[6/7] Deploying web build to GitHub Pages (gh-pages)...');
run('npx.cmd', ['gh-pages', '-d', 'dist', '-m', `Deploy_${tag}`]);

console.log(`\n[7/7] Uploading GitHub Release ${tag} APK...`);
const hasRelease = spawnSync('gh', ['release', 'view', tag], {
  cwd: root,
  env,
  stdio: 'ignore',
}).status === 0;
if (hasRelease) {
  run('gh', ['release', 'upload', tag, standaloneApk, '--clobber']);
} else {
  run('gh', [
    'release',
    'create',
    tag,
    standaloneApk,
    '--title',
    `PolarBearDiving ${tag}`,
    '--notes',
    `Includes v12.2.0–v12.6.0 (5-Cycle Continuous Optimization): (1) Drysuit chest inflate/deflate coupled directly into BCD air/gauge + realistic heavier drysuit ballast (6.8 kg suit lift, 11.0 kg cold preset); (2) Full GLTF bone/vertex head-axis audit fixing 180° backwards angelfish/lionfish, 90° sideways butterfly/manta/hammerhead/reef shark, plus schooling loop & passing-school velocity yaw; (3) Curated real-world bathymetry profiles & 3D terrain sculpting for 14 iconic dive sites; (4) 127 API-verified Wikipedia/Wikimedia real species photos in Encyclopedia with instant offline fallback; (5) Drysuit latex neck/wrist seals, animated Si-Tech chest & shoulder dump valves with localized bubble trails, wetsuit reflective shoulder piping, and iridescent mask-lens optics.`,
  ]);
}

console.log('\n[8/8] Pruning old GitHub Releases (keeping latest 5)...');
const listRes = spawnSync('gh', ['release', 'list', '--limit', '50', '--json', 'tagName'], {
  cwd: root,
  env,
  encoding: 'utf8',
});
if (listRes.status === 0 && listRes.stdout) {
  try {
    const releases = JSON.parse(listRes.stdout);
    const toDelete = releases.slice(5);
    for (const rel of toDelete) {
      if (rel?.tagName) {
        console.log(`  Removing old release ${rel.tagName}...`);
        spawnSync('gh', ['release', 'delete', rel.tagName, '--cleanup-tag', '-y'], {
          cwd: root,
          env,
          stdio: 'inherit',
        });
      }
    }
    if (toDelete.length === 0) {
      console.log('  [INFO] Already <= 5 releases on GitHub.');
    }
  } catch (err) {
    console.warn('  [WARN] Could not parse release list:', err.message);
  }
}

console.log(`\n========================================================`);
console.log(` [DONE] PolarBearDiving ${tag} deployed successfully!`);
console.log(` - Web: https://bearlomerlot.github.io/PolarBearDiving/`);
console.log(` - APK Release: ${tag} uploaded (in-app updater ready)`);
console.log(` - Desktop APK updated`);
console.log(`========================================================\n`);
