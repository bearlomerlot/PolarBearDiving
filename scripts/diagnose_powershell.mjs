import fs from 'node:fs';
import { spawnSync } from 'node:child_process';

const TIMEOUT_MS = 6000;
const PS64 = 'C:\\Windows\\System32\\WindowsPowerShell\\v1.0\\powershell.exe';
const PS32 = 'C:\\Windows\\SysWOW64\\WindowsPowerShell\\v1.0\\powershell.exe';

function runTimed(label, cmd, args, extraEnv = {}) {
  const start = Date.now();
  try {
    const res = spawnSync(cmd, args, {
      timeout: TIMEOUT_MS,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
      env: { ...process.env, ...extraEnv },
      windowsHide: true,
    });
    const elapsed = Date.now() - start;
    const timedOut = res.error?.code === 'ETIMEDOUT' || res.signal === 'SIGTERM';
    const out = (res.stdout || '').trim().replace(/\r?\n/g, ' | ');
    const err = (res.stderr || '').trim().replace(/\r?\n/g, ' | ');
    if (timedOut) {
      console.log(`[逾時 ${elapsed}ms] ${label}`);
      return { ok: false, timedOut: true, elapsed, out, err };
    }
    const ok = res.status === 0 && /OK/i.test(out);
    console.log(`[${ok ? '正常' : '失敗'} ${elapsed}ms, code=${res.status}] ${label}${out ? ` -> ${out}` : ''}${err ? ` (stderr: ${err})` : ''}`);
    return { ok, timedOut: false, elapsed, out, err };
  } catch (e) {
    console.log(`[例外] ${label}: ${e.message}`);
    return { ok: false, timedOut: false, elapsed: Date.now() - start, out: '', err: e.message };
  }
}

console.log('=== PowerShell 5.1 唯讀卡死診斷報告 ===\n');

// 1. 檢查背景是否有卡死的 powershell.exe 殘留程序
console.log('--- [1/6] 背景 powershell.exe 程序檢查 ---');
const taskRes = spawnSync('tasklist', ['/FI', 'IMAGENAME eq powershell.exe', '/NH'], {
  timeout: TIMEOUT_MS,
  encoding: 'utf8',
  windowsHide: true,
});
const taskLines = (taskRes.stdout || '')
  .split(/\r?\n/)
  .map((l) => l.trim())
  .filter((l) => l && /powershell\.exe/i.test(l));
console.log(`發現 ${taskLines.length} 個執行中的 powershell.exe 程序${taskLines.length > 0 ? ':' : ''}`);
taskLines.slice(0, 12).forEach((l) => console.log('  ' + l));
console.log('');

// 2. 檢查環境變數與 PSModulePath
console.log('--- [2/6] 環境變數與 PSModulePath 檢查 ---');
const psModPath = process.env.PSModulePath || '(未設定)';
console.log('PSModulePath:', psModPath);
const modEntries = psModPath.split(';').filter(Boolean);
for (const dir of modEntries) {
  const isOneDrive = /onedrive/i.test(dir);
  let exists = false;
  try {
    exists = fs.existsSync(dir);
  } catch {
    exists = false;
  }
  console.log(`  - ${dir} [存在=${exists ? '是' : '否'}${isOneDrive ? ', 警告: 位於 OneDrive 雲端同步目錄' : ''}]`);
}
for (const key of ['OneDrive', 'OneDriveCommercial', 'HTTP_PROXY', 'HTTPS_PROXY', 'COMPLUS_Enable64Bit', 'COMPLUS_Version']) {
  if (process.env[key]) console.log(`${key}: ${process.env[key]}`);
}
console.log('');

// 3. 測試 1: 標準 -NoProfile -NonInteractive
console.log('--- [3/6] 測試 1：64-bit 標準 -NoProfile -NonInteractive ---');
const t1 = runTimed(
  'PS64 -NoProfile -NonInteractive',
  PS64,
  ['-NoProfile', '-NonInteractive', '-NoLogo', '-Command', 'Write-Output OK']
);

// 4. 測試 2: 加入 -InputFormat None（排除 stdin / console pipe 死鎖）
console.log('--- [4/6] 測試 2：64-bit 加入 -InputFormat None ---');
const t2 = runTimed(
  'PS64 -NoProfile -NonInteractive -InputFormat None',
  PS64,
  ['-NoProfile', '-NonInteractive', '-NoLogo', '-InputFormat', 'None', '-Command', 'Write-Output OK']
);

// 5. 測試 3: 清除 PSModulePath（排除 OneDrive / 使用者模組資料夾卡住）
console.log('--- [5/6] 測試 3：64-bit 乾淨 PSModulePath ---');
const t3 = runTimed(
  'PS64 乾淨 PSModulePath',
  PS64,
  ['-NoProfile', '-NonInteractive', '-NoLogo', '-InputFormat', 'None', '-Command', 'Write-Output OK'],
  { PSModulePath: 'C:\\Windows\\System32\\WindowsPowerShell\\v1.0\\Modules' }
);

// 6. 測試 4: 32-bit SysWOW64 與 pwsh (PowerShell 7) 檢查
console.log('--- [6/6] 測試 4：32-bit SysWOW64 與 pwsh.exe 檢查 ---');
const t4 = fs.existsSync(PS32)
  ? runTimed(
      'PS32 (SysWOW64)',
      PS32,
      ['-NoProfile', '-NonInteractive', '-NoLogo', '-InputFormat', 'None', '-Command', 'Write-Output OK']
    )
  : { ok: false, timedOut: false };

const pwshCheck = spawnSync('where', ['pwsh.exe'], {
  timeout: TIMEOUT_MS,
  encoding: 'utf8',
  windowsHide: true,
});
const pwshPath = (pwshCheck.stdout || '').trim().split(/\r?\n/)[0] || '';
console.log(`PowerShell 7 (pwsh.exe): ${pwshPath || '尚未安裝'}`);
if (pwshPath) {
  runTimed(
    'pwsh.exe (PowerShell 7)',
    pwshPath,
    ['-NoProfile', '-NonInteractive', '-NoLogo', '-Command', 'Write-Output OK']
  );
}

// 自動診斷結論
console.log('\n=== 自動診斷結論 ===');
if (t1.ok) {
  console.log('✅ 標準 64-bit PowerShell (-NoProfile -NonInteractive) 可正常秒回！');
  console.log('   原因極可能是「原本的 Profile ($PROFILE)」、「PSReadLine」，或先前的互動視窗/殘留程序卡住。');
} else if (t2.ok) {
  console.log('⚠️ 只有加上 -InputFormat None 才正常 -> 屬 stdin / console pipe 句柄卡住。');
} else if (t3.ok) {
  console.log('⚠️ 只有清除 PSModulePath 才正常 -> 確認是 OneDrive / 使用者模組目錄同步鎖住 PowerShell！');
  console.log('   建議：將環境變數 PSModulePath 中含 OneDrive 的路徑移除，或改用本機非同步資料夾。');
} else if (t4.ok) {
  console.log('⚠️ 32-bit PowerShell 正常，但 64-bit 卡死 -> 極可能是 64-bit .NET Framework 4.8 / NGEN 快取損毀。');
  console.log('   建議：以系統管理員開啟 CMD 執行 DISM + sfc /scannow，並重新啟動電腦。');
} else {
  console.log('❌ 所有 PowerShell 5.1 測試（含 32-bit 與乾淨 PSModulePath）皆逾時。');
  console.log('   常見原因：');
  console.log('   1. 背景殘留卡死的 powershell.exe 互鎖 -> 先執行 taskkill /F /IM powershell.exe，或直接重開機');
  console.log('   2. 公司防毒 / EDR / 群組原則掛鉤凍結（如 Defender/CrowdStrike/TrendMicro 掃描異常）-> 聯絡公司 IT 確認');
  console.log('   3. Windows 11 Build 26300 更新等待重啟或系統檔損毀 -> 以管理員 CMD 執行 DISM 與 sfc /scannow');
}
console.log('\n診斷完成（唯讀操作，未修改任何系統設定）。');
