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
run('git', ['add', '-A']);
const diffClean = spawnSync('git', ['diff', '--cached', '--quiet'], { cwd: root, env });
if (diffClean.status !== 0) {
  run('git', ['commit', '-m', `Release ${tag}: 4-phase GUE back-kick, canvas-only mask fog, diver PBR/lighting upgrade`]);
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
    `4-phase GUE back-kick posture, canvas-only instant mask defog, load-driven fin flex shader, 5x5 neoprene PBR & 3-point aqua rim lighting.`,
  ]);
}

console.log(`\n========================================================`);
console.log(` [DONE] PolarBearDiving ${tag} deployed successfully!`);
console.log(` - Web: https://bearlomerlot.github.io/PolarBearDiving/`);
console.log(` - APK Release: ${tag} uploaded (in-app updater ready)`);
console.log(` - Desktop APK updated`);
console.log(`========================================================\n`);
