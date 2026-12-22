/**
 * Google Apps Script (GAS) Backend + Web App Host for "PolarBearDiving"
 *
 * 透過 @google/clasp 推送（不需記事本全選貼上）：
 *   cd google-apps-script
 *   npx @google/clasp login
 *   npx @google/clasp create --title "PolarBearDiving" --type sheets
 *   npx @google/clasp push
 *   npx @google/clasp deploy --description "PolarBearDiving v1"
 */

const SHEET_NAME = 'Leaderboard';

function getOrCreateSheet() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  if (!ss) return null;
  let sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(SHEET_NAME);
    sheet.appendRow([
      'id',
      'diverName',
      'totalScore',
      'rarestSpeciesName',
      'rarestTier',
      'siteName',
      'recordedAt',
    ]);
  }
  return sheet;
}

function readLeaderboardEntries() {
  const sheet = getOrCreateSheet();
  if (!sheet) {
    const raw = PropertiesService.getScriptProperties().getProperty('LEADERBOARD_JSON');
    return raw ? JSON.parse(raw) : [];
  }
  const rows = sheet.getDataRange().getValues();
  const entries = [];
  for (let i = 1; i < rows.length; i++) {
    const r = rows[i];
    if (!r[1]) continue;
    entries.push({
      id: String(r[0] || i),
      diverName: String(r[1]),
      totalScore: Number(r[2] || 0),
      rarestSpeciesName: String(r[3] || '—'),
      rarestTier: String(r[4] || 'common'),
      siteName: String(r[5] || ''),
      date: String(r[6] || ''),
    });
  }
  entries.sort((a, b) => b.totalScore - a.totalScore);
  return entries.slice(0, 30);
}

function appendLeaderboardEntry(body) {
  const entry = {
    id: String(body.id || Utilities.getUuid()),
    diverName: String(body.diverName || 'Diver').slice(0, 32),
    totalScore: Number(body.totalScore || 0),
    rarestSpeciesName: String(body.rarestSpeciesName || '—'),
    rarestTier: String(body.rarestTier || 'common'),
    siteName: String(body.siteName || ''),
    date: String(body.date || new Date().toISOString().slice(0, 10)),
  };

  const sheet = getOrCreateSheet();
  if (sheet) {
    sheet.appendRow([
      entry.id,
      entry.diverName,
      entry.totalScore,
      entry.rarestSpeciesName,
      entry.rarestTier,
      entry.siteName,
      entry.date,
    ]);
  } else {
    const list = readLeaderboardEntries();
    list.push(entry);
    list.sort((a, b) => b.totalScore - a.totalScore);
    PropertiesService.getScriptProperties().setProperty(
      'LEADERBOARD_JSON',
      JSON.stringify(list.slice(0, 30))
    );
  }
  return readLeaderboardEntries();
}

/** Called directly from client when hosted via HtmlService (google.script.run) */
function getLeaderboard() {
  return readLeaderboardEntries();
}

/** Called directly from client when hosted via HtmlService (google.script.run) */
function submitScore(entry) {
  return appendLeaderboardEntry(entry);
}

function doGet(e) {
  if (e && e.parameter && e.parameter.action === 'leaderboard') {
    return ContentService.createTextOutput(
      JSON.stringify({ ok: true, entries: readLeaderboardEntries() })
    ).setMimeType(ContentService.MimeType.JSON);
  }

  return HtmlService.createHtmlOutputFromFile('PolarBearDiving_Mobile')
    .setTitle('PolarBearDiving — 360° Scuba Diving & Buoyancy Simulator')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL)
    .addMetaTag('viewport', 'width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no');
}

function doPost(e) {
  try {
    const body = JSON.parse(e.postData.contents);
    const entries = appendLeaderboardEntry(body);
    return ContentService.createTextOutput(JSON.stringify({ ok: true, entries: entries }))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService.createTextOutput(JSON.stringify({ ok: false, error: String(err) }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}
