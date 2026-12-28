import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const root = process.cwd();
const apkSrc = path.join(root, 'android', 'app', 'build', 'outputs', 'apk', 'debug', 'app-debug.apk');
const releasesDir = path.join(root, 'releases');
const distStandaloneDir = path.join(root, 'dist-standalone');
const releaseApk = path.join(releasesDir, 'PolarBearDiving_v.7.5.0.apk');
const standaloneApk = path.join(distStandaloneDir, 'PolarBearDiving.apk');
const desktopApk = 'C:\\Users\\海外営業１\\OneDrive - シンワフーズケミカル株式会社\\桌面\\PolarBearDiving.apk';

const env = {
  ...process.env,
  PATH: `C:\\Program Files\\Git\\cmd;C:\\Program Files\\GitHub CLI;${process.env.PATH || ''}`,
};

function run(cmd, args, allowFail = false) {
  console.log(`\n> ${cmd} ${args.join(' ')}`);
  const res = spawnSync(cmd, args, {
    cwd: root,
    env,
    stdio: 'inherit',
    shell: process.platform === 'win32' && cmd.endsWith('.cmd'),
  });
  if (res.status !== 0 && !allowFail) {
    console.error(`\n[ERROR] Command failed with exit code ${res.status}: ${cmd}`);
    process.exit(res.status || 1);
  }
  return res.status === 0;
}

if (!fs.existsSync(apkSrc)) {
  console.error(`[ERROR] APK not found at: ${apkSrc}`);
  process.exit(1);
}

fs.mkdirSync(releasesDir, { recursive: true });
fs.mkdirSync(distStandaloneDir, { recursive: true });

console.log('[1/5] Copying APK files...');
fs.copyFileSync(apkSrc, releaseApk);
fs.copyFileSync(apkSrc, standaloneApk);
try {
  fs.copyFileSync(apkSrc, desktopApk);
  console.log(`  Copied to OneDrive Desktop: ${desktopApk}`);
} catch (err) {
  console.warn(`  [WARN] Could not copy to OneDrive Desktop: ${err.message}`);
}

console.log('\n[2/5] Staging and committing git changes...');
run('git', ['add', '-A']);
const diffClean = spawnSync('git', ['diff', '--cached', '--quiet'], { cwd: root, env });
if (diffClean.status !== 0) {
  run('git', [
    'commit',
    '-m',
    'Release v7.5.0: real bathymetry chart, mask drills, 56 gear stats, in-app APK updater & visual fixes',
  ]);
} else {
  console.log('  [INFO] No new staged changes to commit.');
}

console.log('\n[3/5] Tagging and pushing main + v7.5.0...');
run('git', ['tag', '-f', 'v7.5.0']);
run('git', ['push', 'origin', 'main']);
run('git', ['push', 'origin', 'v7.5.0', '--force']);

console.log('\n[4/5] Deploying dist/ to GitHub Pages (gh-pages)...');
run('npx.cmd', ['gh-pages', '-d', 'dist', '-m', 'Deploy_v7.5.0']);

console.log('\n[5/5] Creating or updating GitHub Release v7.5.0 APK...');
const hasRelease = spawnSync('gh', ['release', 'view', 'v7.5.0'], {
  cwd: root,
  env,
  stdio: 'ignore',
}).status === 0;

if (hasRelease) {
  run('gh', ['release', 'upload', 'v7.5.0', standaloneApk, '--clobber']);
} else {
  run('gh', [
    'release',
    'create',
    'v7.5.0',
    standaloneApk,
    '--title',
    'PolarBearDiving v7.5.0',
    '--notes',
    'Real bathymetry nautical chart, mask fogging/flooding drills, 56-item gear stats, in-app APK updater fallback, entry/DSMB animations & seabed visual fixes.',
  ]);
}

console.log('\n========================================================');
console.log(' [DONE] PolarBearDiving v7.5.0 deployed successfully!');
console.log(' - Web: https://bearlomerlot.github.io/PolarBearDiving/');
console.log(' - APK Release: v7.5.0 uploaded (in-app updater ready)');
console.log(' - Desktop APK updated');
console.log('========================================================\n');
