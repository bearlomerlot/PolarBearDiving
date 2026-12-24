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

Write-Host "[3/5] Pushing main branch to GitHub..."
Set-Location $root
git add -A
git commit -m "Auto-publish PolarBearDiving web and APK update" 2>$null
git push origin main

Write-Host "[4/5] Deploying GitHub Pages (gh-pages)..."
Set-Location "$root\dist"
New-Item -Path .nojekyll -ItemType File -Force | Out-Null
git init -b gh-pages
git add .
git commit -m "Deploy PolarBearDiving web update"
git remote add origin https://github.com/bearlomerlot/PolarBearDiving.git
git push -u origin gh-pages --force
cmd /c "rmdir /s /q .git"

Write-Host "[5/5] Uploading APK to GitHub Release v1.0.0..."
Set-Location $root
gh release upload v1.0.0 "dist-standalone\PolarBearDiving.apk" --clobber

Write-Host "Done! Web & APK are both updated."
