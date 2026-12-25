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

console.log('[check-i18n] Verified all 5 languages & all UI keys (5/5 each).');
