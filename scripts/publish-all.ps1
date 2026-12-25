$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
Set-Location $root

$env:JAVA_HOME = "C:\Program Files\Microsoft\jdk-21.0.13.103-hotspot"
$env:ANDROID_HOME = "$env:LOCALAPPDATA\Android\Sdk"
$env:PATH = "$env:JAVA_HOME\bin;C:\Program Files\Git\cmd;C:\Program Files\GitHub CLI;" + $env:PATH

Write-Host "[1/5] Stamping version & building Web bundle..."
npm.cmd run build
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

Write-Host "[2/5] Syncing Capacitor & compiling Android APK..."
npx.cmd cap copy android
Set-Location "$root\android"
Remove-Item -Recurse -Force "app\build\intermediates\assets" -ErrorAction SilentlyContinue
.\gradlew.bat assembleDebug --no-daemon
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

$apk = "$root\android\app\build\outputs\apk\debug\app-debug.apk"
Copy-Item $apk "C:\Users\海外営業１\OneDrive - シンワフーズケミカル株式会社\桌面\PolarBearDiving.apk" -Force
Copy-Item $apk "$root\dist-standalone\PolarBearDiving.apk" -Force

Write-Host "[3/5] Pushing main branch & tag v2.0.0 to GitHub..."
Set-Location $root
git add -A
git commit -m "Release v2.0.0: Route A underwater optics & Kenting Outlet coral reefs" 2>$null
git tag -f v2.0.0
git push origin main
git push origin v2.0.0 --force

Write-Host "[4/5] Deploying GitHub Pages (gh-pages)..."
Set-Location "$root\dist"
New-Item -Path .nojekyll -ItemType File -Force | Out-Null
git init -b gh-pages
git add .
git commit -m "Deploy PolarBearDiving v2.0.0 web update"
git remote add origin https://github.com/bearlomerlot/PolarBearDiving.git
git push -u origin gh-pages --force
cmd /c "rmdir /s /q .git"

Write-Host "[5/5] Creating/updating GitHub Release v2.0.0 & uploading APK..."
Set-Location $root
gh release view v2.0.0 2>$null
if ($LASTEXITCODE -ne 0) {
  gh release create v2.0.0 "dist-standalone\PolarBearDiving.apk" --title "PolarBearDiving v2.0.0" --notes "v2.0.0: Beer-Lambert underwater optics, Snell's Window, projected dual-layer caustics, and Kenting Outlet coral reef fix."
} else {
  gh release upload v2.0.0 "dist-standalone\PolarBearDiving.apk" --clobber
}

Write-Host "Done! Web & APK are both updated."
