import fs from 'fs';
import path from 'path';

const file = path.join(process.cwd(), 'src', 'i18n', 'translations.ts');
const src = fs.readFileSync(file, 'utf8');
const langs = ['zh-TW', 'zh-CN', 'ja', 'en', 'fr'];

for (const lang of langs) {
  const re = new RegExp(`['"]?${lang}['"]?:\\s*\\{`);
  if (!re.test(src)) {
    console.error(`[check-i18n] Missing language block: ${lang}`);
    process.exit(1);
  }
}

// Verify all ui keys present in zh-TW also exist in all 5 language blocks
const uiKeys = [
  'diverNameLabel', 'randomNameBtn', 'frogKickBtn', 'flutterKickBtn',
  'gpsActiveBtn', 'btnModeBtn', 'photoBtn', 'noReverseLabel',
  'chartViewBtn', 'endDiveBtn', 'tutBtn', 'tutShort', 'logbookBtn',
  'safetyStopComplete', 'maxDepthLabel', 'remainingAirLabel', 'totalScoreLabel',
  'discardPhotosBtn', 'savePhotosBtn', 'savingPhotosBtn', 'finishExitBtn',
  'continueDiveBtn', 'emergencyExitBtn', 'cutsceneLabel', 'cutsceneOn', 'cutsceneOff',
  'bcdInflateBtn', 'bcdDeflateBtn', 'drysuitInflateBtn', 'drysuitDeflateBtn',
  'restoreTrimBtn', 'dpvBtn', 'padiSkillTodo', 'hoverBtn', 'rescueTitle',
  'encyclopediaBtnShort', 'worldMapBtnShort',
  'arHudBtn', 'cleanPhotoBtn', 'chartDepthProfileTitle',
  'logStatsTitle', 'siteFilterAll', 'gasCalcTitle',
  'photoGalleryTitle', 'unitToggleTitle',
];

const missing = [];
for (const k of uiKeys) {
  const matches = src.match(new RegExp(`\\b${k}:`, 'g')) || [];
  if (matches.length < 5) {
    missing.push(`${k} (found ${matches.length}/5)`);
  }
}

if (missing.length > 0) {
  console.error('[check-i18n] Incomplete translations:', missing);
  process.exit(1);
}

// Verify EN & FR blocks in TRANSLATIONS & EXTRA_UI contain zero CJK characters
const cjkRe = /[\u4e00-\u9fff]/;
const checkNoCjkBlock = (label, startMarker, endMarker) => {
  const s = src.indexOf(startMarker);
  const e = src.indexOf(endMarker, s + 1);
  if (s === -1 || e === -1) {
    console.error(`[check-i18n] Could not locate block ${label}`);
    process.exit(1);
  }
  const lines = src.slice(s, e).split('\n');
  const bad = lines.filter((l) => cjkRe.test(l) && !l.trim().startsWith('//'));
  if (bad.length > 0) {
    console.error(`[check-i18n] Found untranslated CJK in ${label}:`, bad.slice(0, 5));
    process.exit(1);
  }
};

checkNoCjkBlock('TRANSLATIONS.en', '  en: {', '  fr: {');
checkNoCjkBlock('TRANSLATIONS.fr', '  fr: {', 'export function generateRandomFunnyName');
const extraStart = src.indexOf('const EXTRA_UI');
const extraEn = src.indexOf('  en: {', extraStart);
const extraFr = src.indexOf('  fr: {', extraEn);
const extraEnd = src.indexOf('export function getExtraUi', extraFr);
const extraEnBad = src.slice(extraEn, extraFr).split('\n').filter((l) => cjkRe.test(l) && !l.trim().startsWith('//'));
const extraFrBad = src.slice(extraFr, extraEnd).split('\n').filter((l) => cjkRe.test(l) && !l.trim().startsWith('//'));
if (extraEnBad.length || extraFrBad.length) {
  console.error('[check-i18n] Found untranslated CJK in EXTRA_UI:', { extraEnBad, extraFrBad });
  process.exit(1);
}

// Verify TouchControls, DiveHUD, PhotoMiniGameModal & RescueTrainingPanel have zero hardcoded CJK in UI JSX
for (const comp of [
  'src/components/TouchControls.tsx',
  'src/components/DiveHUD.tsx',
  'src/components/PhotoMiniGameModal.tsx',
  'src/components/RescueTrainingPanel.tsx',
  'src/components/SafetyStopComputer.tsx',
]) {
  const cLines = fs.readFileSync(path.join(process.cwd(), comp), 'utf8').split('\n');
  const cjkLines = cLines.filter((l) => cjkRe.test(l) && !l.trim().startsWith('//') && !l.trim().startsWith('*'));
  if (cjkLines.length > 0) {
    console.error(`[check-i18n] Hardcoded CJK found in ${comp}:`, cjkLines.slice(0, 5));
    process.exit(1);
  }
}

console.log('[check-i18n] Verified all 5 languages, zero CJK in EN/FR, and clean TouchControls/DiveHUD/PhotoModal/Rescue!');
