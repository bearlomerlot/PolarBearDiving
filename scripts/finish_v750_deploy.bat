@echo off
chcp 65001 >nul
setlocal enableextensions

set "ROOT=C:\Users\海外営業１\.gemini\antigravity\scratch\scuba-360-sim"
set "DESKTOP_APK=C:\Users\海外営業１\OneDrive - シンワフーズケミカル株式会社\桌面\PolarBearDiving.apk"
set "APK_SRC=%ROOT%\android\app\build\outputs\apk\debug\app-debug.apk"
set "PATH=C:\Program Files\Git\cmd;C:\Program Files\GitHub CLI;%PATH%"

cd /d "%ROOT%" || (
    echo [ERROR] Cannot open project directory: %ROOT%
    pause
    exit /b 1
)

echo ========================================================
echo  PolarBearDiving v7.5.0 Auto-Monitor ^& Deploy Script
echo ========================================================
echo.

:wait_gradle
tasklist /FI "IMAGENAME eq java.exe" 2>nul | find /I "java.exe" >nul
if not errorlevel 1 (
    echo [%TIME%] Waiting for Gradle APK build (java.exe) to finish...
    timeout /t 5 /nobreak >nul
    goto wait_gradle
)

echo.
echo [%TIME%] Gradle process finished! Checking APK output...

if not exist "%APK_SRC%" (
    echo [ERROR] APK not found at: %APK_SRC%
    echo Please check the Gradle window for build errors.
    pause
    exit /b 1
)

if not exist "releases" mkdir "releases"
if not exist "dist-standalone" mkdir "dist-standalone"

echo [1/6] Copying APK files...
copy /y "%APK_SRC%" "releases\PolarBearDiving_v.7.5.0.apk" || goto fail
copy /y "%APK_SRC%" "dist-standalone\PolarBearDiving.apk" || goto fail
copy /y "%APK_SRC%" "%DESKTOP_APK%" || echo [WARN] Could not copy to OneDrive Desktop path.

echo [2/6] Staging and committing git changes...
git add -A
git diff --cached --quiet
if errorlevel 1 (
    git commit -m "Release v7.5.0: real bathymetry chart, mask drills, 56 gear stats, in-app APK updater & visual fixes" || goto fail
) else (
    echo [INFO] No new staged changes to commit.
)

echo [3/6] Tagging and pushing main + tags...
git tag -f v7.5.0 || goto fail
git push origin main --tags --force-with-lease || git push origin main && git push origin v7.5.0 --force || goto fail

echo [4/6] Deploying dist/ to GitHub Pages (gh-pages)...
call npx.cmd gh-pages -d dist -m "Deploy v7.5.0" || goto fail

echo [5/6] Creating or updating GitHub Release v7.5.0 APK...
gh release view v7.5.0 >nul 2>&1
if errorlevel 1 (
    gh release create v7.5.0 "dist-standalone\PolarBearDiving.apk" --title "PolarBearDiving v7.5.0" --notes "Real bathymetry nautical chart, mask fogging/flooding drills, 56-item gear stats, in-app APK updater fallback, entry/DSMB animations & seabed visual fixes." || goto fail
) else (
    gh release upload v7.5.0 "dist-standalone\PolarBearDiving.apk" --clobber || goto fail
)

echo.
echo ========================================================
echo  [DONE] PolarBearDiving v7.5.0 deployed successfully!
echo  - Web: https://bearlomerlot.github.io/PolarBearDiving/
echo  - APK Release: v7.5.0 uploaded (in-app updater ready)
echo  - Desktop APK updated
echo ========================================================
echo.
pause
exit /b 0

:fail
echo.
echo [ERROR] A deployment step failed. Please screenshot this window.
pause
exit /b 1
