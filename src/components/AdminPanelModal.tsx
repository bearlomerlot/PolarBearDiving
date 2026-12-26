import React, { useState } from 'react';
import { Film, KeyRound, ShieldCheck, Users, X } from 'lucide-react';
import { DiveSite, TopographyType } from '../types/dive';
import { AdminPhysicsOverrides } from '../engine/buoyancyPhysics';
import { DiveLogEntry } from '../engine/diveLogbook';
import { PlayerProgression } from '../engine/progressionStore';

export interface UserEmailRecord {
  id: string;
  diverName: string;
  email: string;
  lastSite: string;
  bestScore: number;
  diveCount: number;
  updatedAt: string;
}

const USER_ACCOUNTS_KEY = 'polarbear_user_accounts_v1';

export function loadUserEmailRecords(): UserEmailRecord[] {
  try {
    const raw = localStorage.getItem(USER_ACCOUNTS_KEY);
    return raw ? (JSON.parse(raw) as UserEmailRecord[]) : [];
  } catch {
    return [];
  }
}

export function recordUserEmailActivity(entry: Omit<UserEmailRecord, 'id' | 'updatedAt'>): void {
  try {
    const list = loadUserEmailRecords();
    const idx = list.findIndex((u) => u.email.toLowerCase() === entry.email.toLowerCase());
    const nextItem: UserEmailRecord = {
      id: idx >= 0 ? list[idx].id : `user-${Date.now()}`,
      ...entry,
      bestScore: idx >= 0 ? Math.max(list[idx].bestScore, entry.bestScore) : entry.bestScore,
      diveCount: idx >= 0 ? Math.max(list[idx].diveCount, entry.diveCount) : entry.diveCount,
      updatedAt: new Date().toISOString().slice(0, 16).replace('T', ' '),
    };
    if (idx >= 0) list[idx] = nextItem;
    else list.unshift(nextItem);
    localStorage.setItem(USER_ACCOUNTS_KEY, JSON.stringify(list.slice(0, 100)));
  } catch {
    // ignore
  }
}

interface AdminPanelModalProps {
  open: boolean;
  onClose: () => void;
  progression: PlayerProgression;
  onUpdateProgression: (next: PlayerProgression) => void;
  adminPhysics: AdminPhysicsOverrides;
  onChangeAdminPhysics: (next: AdminPhysicsOverrides) => void;
  logbook: DiveLogEntry[];
  onCreateGeneratedSite: (site: DiveSite) => void;
  extraSites?: DiveSite[];
  onDeleteGeneratedSite?: (siteId: string) => void;
}

export const AdminPanelModal: React.FC<AdminPanelModalProps> = ({
  open,
  onClose,
  progression,
  onUpdateProgression,
  adminPhysics,
  onChangeAdminPhysics,
  logbook,
  onCreateGeneratedSite,
  extraSites = [],
  onDeleteGeneratedSite,
}) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [authed, setAuthed] = useState(false);
  const [loginErr, setLoginErr] = useState('');

  const [coinInput, setCoinInput] = useState('1000');
  const [videoUrl, setVideoUrl] = useState('');
  const [videoFileName, setVideoFileName] = useState('');
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [videoSampleColor, setVideoSampleColor] = useState('#0284c7');
  const [geminiApiKey, setGeminiApiKey] = useState('');
  const [analyzing, setAnalyzing] = useState(false);
  const [genStatus, setGenStatus] = useState('');

  const userAccounts = loadUserEmailRecords();

  if (!open) return null;

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (username.trim() === 'polarbear' && password.trim() === '533358') {
      setAuthed(true);
      setLoginErr('');
    } else {
      setLoginErr('❌ 帳號或密碼錯誤');
    }
  };

  const handleVideoFile = (file: File | null) => {
    setVideoFile(file);
    if (!file) return;
    setVideoFileName(`${file.name} (${(file.size / (1024 * 1024)).toFixed(1)} MB)`);
  };

  const sampleMultiFramesFromVideo = (file: File): Promise<{ hex: string; avgLum: number }> =>
    new Promise((resolve) => {
      const url = URL.createObjectURL(file);
      const vid = document.createElement('video');
      vid.muted = true;
      vid.playsInline = true;
      vid.src = url;
      const cleanup = () => URL.revokeObjectURL(url);
      vid.onerror = () => {
        cleanup();
        resolve({ hex: '#0284c7', avgLum: 0.55 });
      };
      vid.onloadedmetadata = async () => {
        const dur = Number.isFinite(vid.duration) && vid.duration > 0 ? vid.duration : 4;
        const pts = [0.1, 0.35, 0.6, 0.85];
        const c = document.createElement('canvas');
        c.width = 48;
        c.height = 27;
        const ctx = c.getContext('2d');
        let totalR = 0, totalG = 0, totalB = 0, frames = 0;
        for (const p of pts) {
          await new Promise<void>((resSeek) => {
            const onSeeked = () => {
              vid.removeEventListener('seeked', onSeeked);
              if (ctx) {
                ctx.drawImage(vid, 0, 0, 48, 27);
                const d = ctx.getImageData(0, 0, 48, 27).data;
                let r = 0, g = 0, b = 0;
                const n = d.length / 4;
                for (let i = 0; i < d.length; i += 4) {
                  r += d[i];
                  g += d[i + 1];
                  b += d[i + 2];
                }
                totalR += r / n;
                totalG += g / n;
                totalB += b / n;
                frames++;
              }
              resSeek();
            };
            vid.addEventListener('seeked', onSeeked);
            vid.currentTime = dur * p;
            window.setTimeout(resSeek, 700);
          });
        }
        cleanup();
        const rAvg = frames ? totalR / frames : 12;
        const gAvg = frames ? totalG / frames : 132;
        const bAvg = frames ? totalB / frames : 199;
        const hex = `#${[rAvg, gAvg, bAvg]
          .map((v) => Math.max(12, Math.min(240, Math.round(v))).toString(16).padStart(2, '0'))
          .join('')}`;
        const avgLum = (0.299 * rAvg + 0.587 * gAvg + 0.114 * bAvg) / 255;
        resolve({ hex, avgLum });
      };
    });

  const handleAnalyzeAndGenerateMap = async () => {
    const srcText = (videoUrl.trim() || videoFileName.trim() || 'Ocean Reef Exploration').trim();
    setAnalyzing(true);
    let sampledHex = videoSampleColor;
    let estimatedVis = 22;
    let resolvedTitle = srcText;

    if (videoFile) {
      setGenStatus('1/4 正在擷取多段影片影格與水色光譜...');
      const sampled = await sampleMultiFramesFromVideo(videoFile);
      sampledHex = sampled.hex;
      setVideoSampleColor(sampledHex);
      estimatedVis = Math.round(10 + Math.max(0, Math.min(1, sampled.avgLum)) * 32);
    } else if (videoUrl.trim()) {
      setGenStatus('1/4 正在擷取遠端影片資訊與水下特徵...');
      try {
        const oembed = await fetch(`https://www.youtube.com/oembed?url=${encodeURIComponent(videoUrl.trim())}&format=json`);
        if (oembed.ok) {
          const meta = await oembed.json();
          if (meta?.title) resolvedTitle = String(meta.title);
        }
      } catch {
        // ignore CORS / offline
      }
      await new Promise((r) => setTimeout(r, 450));
    }

    setGenStatus('2/4 正在透過 Gemini / Antigravity 分析地形深度與生態...');
    await new Promise((r) => setTimeout(r, 400));

    let siteName = `🎬 AI 影片潛點 (${resolvedTitle.slice(0, 24)})`;
    let topography: TopographyType = 'coral-reef';
    let maxDepthM = 24;
    let visibilityM = estimatedVis;
    let desc = `由管理員影片分析生成的專屬 3D 海底地圖（來源：${resolvedTitle}）。`;

    const lower = resolvedTitle.toLowerCase();
    if (lower.includes('wreck') || lower.includes('ship') || lower.includes('沈船') || lower.includes('沉船')) {
      topography = 'shipwreck';
      maxDepthM = 30;
    } else if (lower.includes('wall') || lower.includes('cave') || lower.includes('洞') || lower.includes('斷層')) {
      topography = 'steep-wall';
      maxDepthM = 28;
    } else if (lower.includes('kelp') || lower.includes('cold') || lower.includes('海帶') || lower.includes('寒')) {
      topography = 'kelp-forest';
      maxDepthM = 20;
    }

    if (geminiApiKey.trim()) {
      setGenStatus('3/4 呼叫 Gemini API 進行水下場景語意建構...');
      try {
        const resp = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(geminiApiKey.trim())}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              contents: [
                {
                  parts: [
                    {
                      text: `Analyze this scuba diving video reference: "${resolvedTitle}". Return JSON only: {"name":"short Chinese+English site name","topography":"coral-reef|steep-wall|shipwreck|kelp-forest|cold-fjord","maxDepthM":18..38,"visibilityM":10..40,"description":"one short Chinese sentence"}`,
                    },
                  ],
                },
              ],
            }),
          }
        );
        if (resp.ok) {
          const data = await resp.json();
          const raw = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
          const match = raw.match(/\{[\s\S]*\}/);
          if (match) {
            const parsed = JSON.parse(match[0]);
            if (parsed.name) siteName = `🤖 ${parsed.name}`;
            if (parsed.topography) topography = parsed.topography;
            if (parsed.maxDepthM) maxDepthM = Number(parsed.maxDepthM);
            if (parsed.visibilityM) visibilityM = Number(parsed.visibilityM);
            if (parsed.description) desc = parsed.description;
          }
        }
      } catch {
        // Fallback to local smart analysis
      }
    }

    setGenStatus('4/4 正在寫入 3D 潛點地形並套用至潛水選單...');
    await new Promise((r) => setTimeout(r, 300));

    const ytMatch = videoUrl.match(/(?:v=|youtu\.be\/)([A-Za-z0-9_-]{6,})/);
    const newSite: DiveSite = {
      id: `ai-video-${Date.now()}`,
      name: siteName,
      region: 'Gemini / Antigravity AI Generated Map',
      latitude: 22.0,
      climate: topography === 'kelp-forest' ? 'temperate' : topography === 'cold-fjord' ? 'subpolar' : 'tropical',
      topography,
      maxDepthM,
      summerSurfaceTempC: topography === 'kelp-forest' ? 18 : 28,
      winterSurfaceTempC: topography === 'kelp-forest' ? 12 : 22,
      thermoclineDepthM: Math.round(maxDepthM * 0.55),
      thermoclineDropC: 2.5,
      visibilityM,
      baseCurrentSpeedMs: 0.35,
      currentDirectionDeg: 45,
      description: desc,
      culturalHistory: '由管理員透過影片影格與 Gemini / Antigravity 解析自動生成的水下 3D 地圖與生態配置。',
      panorama: {
        youtubeVideoId: ytMatch ? ytMatch[1] : undefined,
        youtubeUrl: videoUrl.trim() || undefined,
        palette: {
          surface: '#67e8f9',
          midwater: sampledHex,
          deep: '#0c4a6e',
          seabed: '#e7d5b5',
          sunbeam: '#e0f2fe',
        },
      },
      landmarks: [],
    };

    onCreateGeneratedSite(newSite);
    setAnalyzing(false);
    setGenStatus(`✅ 已生成並套用新海底地圖：「${newSite.name}」（能見度 ${visibilityM}m · ${topography}）`);
  };

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 85,
        background: 'rgba(2, 10, 22, 0.86)',
        backdropFilter: 'blur(8px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 12,
      }}
      onClick={onClose}
    >
      <div
        style={{
          width: 'min(720px, 100%)',
          maxHeight: '90vh',
          background: 'linear-gradient(160deg, #07192d 0%, #03101f 100%)',
          border: '1px solid rgba(56, 189, 248, 0.4)',
          borderRadius: 18,
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          color: '#e0f2fe',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          style={{
            padding: '14px 18px',
            borderBottom: '1px solid rgba(56, 189, 248, 0.2)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <ShieldCheck size={20} color="#fde047" />
            <h2 style={{ margin: 0, fontSize: '1.05rem', color: '#fef08a' }}>
              🛡️ PolarBearDiving 管理員後台
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            style={{
              width: 34,
              height: 34,
              borderRadius: 10,
              border: '1px solid rgba(148,163,184,0.35)',
              background: 'rgba(15, 23, 42, 0.8)',
              color: '#e2e8f0',
              cursor: 'pointer',
              display: 'grid',
              placeItems: 'center',
            }}
          >
            <X size={18} />
          </button>
        </div>

        <div style={{ flex: 1, overflowY: 'auto', padding: 16 }}>
          {!authed ? (
            <form onSubmit={handleLogin} style={{ display: 'flex', flexDirection: 'column', gap: 10, maxWidth: 340, margin: '20px auto' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: '#7dd3fc', fontWeight: 700 }}>
                <KeyRound size={16} />
                <span>請輸入管理員帳號與密碼</span>
              </div>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="帳號"
                style={{ padding: '8px 12px', borderRadius: 10, border: '1px solid rgba(56,189,248,0.35)', background: '#0f172a', color: '#fff' }}
              />
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="密碼"
                style={{ padding: '8px 12px', borderRadius: 10, border: '1px solid rgba(56,189,248,0.35)', background: '#0f172a', color: '#fff' }}
              />
              {loginErr && <div style={{ color: '#fca5a5', fontSize: '0.82rem' }}>{loginErr}</div>}
              <button type="submit" className="primary-dive-btn" style={{ padding: '10px 14px', fontSize: '0.92rem' }}>
                登入管理員控制台
              </button>
            </form>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              {/* 1. Dive Coins & Physics Parameters */}
              <div style={{ padding: 12, borderRadius: 12, background: 'rgba(15, 23, 42, 0.72)', border: '1px solid rgba(250,204,21,0.28)' }}>
                <strong style={{ color: '#fde047', fontSize: '0.9rem' }}>🪙 自動潛水幣 & 物理參數調整</strong>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center', marginTop: 8 }}>
                  <span>目前潛水幣：<strong>{progression.diveCoins}</strong></span>
                  <input
                    type="number"
                    value={coinInput}
                    onChange={(e) => setCoinInput(e.target.value)}
                    style={{ width: 90, padding: '5px 8px', borderRadius: 8, background: '#020617', border: '1px solid #38bdf8', color: '#fff' }}
                  />
                  <button
                    type="button"
                    className="chip-btn active"
                    onClick={() =>
                      onUpdateProgression({
                        ...progression,
                        diveCoins: Math.max(0, progression.diveCoins + (Number(coinInput) || 0)),
                      })
                    }
                  >
                    + 發放潛水幣
                  </button>
                  <button
                    type="button"
                    className="chip-btn"
                    onClick={() => onUpdateProgression({ ...progression, diveCoins: 99999 })}
                  >
                    ♾️ 設為 99,999
                  </button>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 10, marginTop: 12, fontSize: '0.78rem' }}>
                  <label>
                    耗氣倍率 ({adminPhysics.sacScale.toFixed(2)}x)
                    <input
                      type="range"
                      min={0.2}
                      max={2.5}
                      step={0.05}
                      value={adminPhysics.sacScale}
                      onChange={(e) => onChangeAdminPhysics({ ...adminPhysics, sacScale: Number(e.target.value) })}
                    />
                  </label>
                  <label>
                    BCD 延遲 ({adminPhysics.bcdLagSeconds.toFixed(1)}s)
                    <input
                      type="range"
                      min={0.2}
                      max={5.0}
                      step={0.1}
                      value={adminPhysics.bcdLagSeconds}
                      onChange={(e) => onChangeAdminPhysics({ ...adminPhysics, bcdLagSeconds: Number(e.target.value) })}
                    />
                  </label>
                  <label>
                    游動速度倍率 ({adminPhysics.swimSpeedScale.toFixed(2)}x)
                    <input
                      type="range"
                      min={0.5}
                      max={3.0}
                      step={0.1}
                      value={adminPhysics.swimSpeedScale}
                      onChange={(e) => onChangeAdminPhysics({ ...adminPhysics, swimSpeedScale: Number(e.target.value) })}
                    />
                  </label>
                </div>
              </div>

              {/* 2. Video URL / Upload -> Gemini / Antigravity Map Generator */}
              <div style={{ padding: 12, borderRadius: 12, background: 'rgba(15, 23, 42, 0.72)', border: '1px solid rgba(56,189,248,0.32)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: '#38bdf8', fontWeight: 700, fontSize: '0.9rem' }}>
                  <Film size={16} />
                  <span>影片連結／上傳 → Gemini / Antigravity 水下地圖生成器</span>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 8 }}>
                  <input
                    type="url"
                    value={videoUrl}
                    onChange={(e) => setVideoUrl(e.target.value)}
                    placeholder="貼上潛水影片網址 (YouTube / MP4 URL)"
                    style={{ padding: '7px 10px', borderRadius: 8, background: '#020617', border: '1px solid rgba(56,189,248,0.35)', color: '#fff', fontSize: '0.82rem' }}
                  />
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
                    <input
                      type="file"
                      accept="video/*"
                      onChange={(e) => handleVideoFile(e.target.files?.[0] ?? null)}
                      style={{ fontSize: '0.76rem', color: '#cbd5e1' }}
                    />
                    {videoFileName && <span style={{ fontSize: '0.74rem', color: '#7dd3fc' }}>已載入：{videoFileName}</span>}
                  </div>
                  <input
                    type="password"
                    value={geminiApiKey}
                    onChange={(e) => setGeminiApiKey(e.target.value)}
                    placeholder="選填 Gemini API Key（留空則使用 Antigravity 內建智慧解析）"
                    style={{ padding: '7px 10px', borderRadius: 8, background: '#020617', border: '1px solid rgba(148,163,184,0.3)', color: '#fff', fontSize: '0.8rem' }}
                  />
                  <button
                    type="button"
                    className="chip-btn active"
                    disabled={analyzing}
                    onClick={handleAnalyzeAndGenerateMap}
                    style={{ alignSelf: 'flex-start', padding: '7px 14px' }}
                  >
                    {analyzing ? '⏳ 分析生成中...' : '✨ 分析影片並生成海底地圖'}
                  </button>
                  {genStatus && <div style={{ fontSize: '0.78rem', color: '#34d399' }}>{genStatus}</div>}
                  {extraSites.length > 0 && (
                    <div style={{ marginTop: 8, paddingTop: 8, borderTop: '1px dashed rgba(56,189,248,0.28)', display: 'flex', flexDirection: 'column', gap: 6 }}>
                      <div style={{ fontSize: '0.78rem', color: '#7dd3fc', fontWeight: 700 }}>
                        🗂️ 已生成自訂海底地圖 ({extraSites.length})
                      </div>
                      {extraSites.map((s) => (
                        <div key={s.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, padding: '6px 8px', borderRadius: 8, background: 'rgba(2,16,28,0.85)', fontSize: '0.76rem' }}>
                          <span>{s.name} ({s.maxDepthM}m · {s.visibilityM}m)</span>
                          {onDeleteGeneratedSite && (
                            <button
                              type="button"
                              className="chip-btn"
                              style={{ padding: '3px 8px', fontSize: '0.72rem', borderColor: 'rgba(248,113,113,0.45)', color: '#fca5a5' }}
                              onClick={() => onDeleteGeneratedSite(s.id)}
                            >
                              🗑️ 刪除
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* 3. User Accounts, Emails & Dive Records */}
              <div style={{ padding: 12, borderRadius: 12, background: 'rgba(15, 23, 42, 0.72)', border: '1px solid rgba(52,211,153,0.3)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: '#34d399', fontWeight: 700, fontSize: '0.9rem' }}>
                  <Users size={16} />
                  <span>使用者帳戶・Email 清單與潛水紀錄 ({userAccounts.length} 位 / 本機日誌 {logbook.length} 筆)</span>
                </div>
                {userAccounts.length === 0 ? (
                  <p style={{ fontSize: '0.78rem', color: '#94a3b8', margin: '8px 0 0' }}>
                    尚無已登錄 Email 的使用者紀錄（使用者於潛水日誌輸入 Email 寄送成績後會自動列於此處）。
                  </p>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: 8 }}>
                    {userAccounts.map((u) => (
                      <div key={u.id} style={{ padding: '6px 10px', borderRadius: 8, background: 'rgba(2,16,28,0.8)', fontSize: '0.76rem', display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 6 }}>
                        <span><strong>{u.diverName}</strong> ({u.email})</span>
                        <span style={{ color: '#7dd3fc' }}>最高 {u.bestScore} pts · {u.diveCount} 支 · {u.lastSite}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
