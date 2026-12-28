import React, { useEffect, useState } from 'react';
import { AlertTriangle, Camera, CheckCircle2, Clock, Download, Flag, LogOut, ShieldAlert } from 'lucide-react';
import { DsmbColor, PhysicsState, SafetyStopState } from '../types/dive';
import {
  computePressureGroup,
  computeRecommendedSurfaceIntervalMin,
} from '../engine/buoyancyPhysics';
import { Translations, getExtraUiForT, getLangForT } from '../i18n/translations';
import { SAFETY_STOP_TEXT } from '../i18n/safetyStopI18n';
import { UnitSystem, formatDepth, formatPressureFull } from '../engine/diveUnits';
import type { DiveHighlightFrame } from '../scene/DiveSceneCanvas';

interface SafetyStopComputerProps {
  t: Translations;
  safetyStop: SafetyStopState;
  physics: PhysicsState;
  unitSystem?: UnitSystem;
  score: number;
  capturedPhotos: string[];
  highlightReel?: DiveHighlightFrame[];
  siteName?: string;
  onClearPhotos: () => void;
  onSelectDsmb: (color: DsmbColor) => void;
  onDeployDsmb: () => void;
  onFinishExit: () => void;
  onCancelSafetyStop: () => void;
}

export const SafetyStopComputer: React.FC<SafetyStopComputerProps> = ({
  t,
  safetyStop,
  physics,
  unitSystem = 'metric',
  score,
  capturedPhotos,
  highlightReel = [],
  siteName = '',
  onClearPhotos,
  onSelectDsmb,
  onDeployDsmb,
  onFinishExit,
  onCancelSafetyStop,
}) => {
  const [savingPhotos, setSavingPhotos] = useState(false);
  const [dsmbAnimPct, setDsmbAnimPct] = useState<number | null>(null);
  const [reelIndex, setReelIndex] = useState(0);
  const [reelPlaying, setReelPlaying] = useState(true);
  const [showExitChoice, setShowExitChoice] = useState(false);

  useEffect(() => {
    if (safetyStop.phase === 'idle') {
      setShowExitChoice(false);
      return;
    }
    if (!reelPlaying || highlightReel.length <= 1) return;
    if (safetyStop.phase !== 'completed' && !showExitChoice) return;
    const id = window.setInterval(() => {
      setReelIndex((prev) => (prev + 1) % highlightReel.length);
    }, 1800);
    return () => window.clearInterval(id);
  }, [reelPlaying, highlightReel.length, safetyStop.phase, showExitChoice]);

  if (safetyStop.phase === 'idle') return null;

  const triggerDsmbDeployAnim = () => {
    setDsmbAnimPct(0);
    const start = performance.now();
    const step = (now: number) => {
      const p = Math.min(1, (now - start) / 2000);
      setDsmbAnimPct(Math.round(p * 100));
      if (p < 1) {
        requestAnimationFrame(step);
      } else {
        setDsmbAnimPct(null);
        onDeployDsmb();
      }
    };
    requestAnimationFrame(step);
  };

  const handleSaveAllPhotos = async () => {
    if (capturedPhotos.length === 0) return;
    setSavingPhotos(true);
    try {
      const files: File[] = await Promise.all(
        capturedPhotos.map(async (dataUrl, idx) => {
          const res = await fetch(dataUrl);
          const blob = await res.blob();
          return new File([blob], `PolarBearDiving_${Date.now()}_${idx + 1}.jpg`, {
            type: 'image/jpeg',
          });
        })
      );

      // Mobile/tablet native share sheet lets users tap "Save Image / 儲存影像" directly to Camera Roll / Photos
      const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
      if (isMobile && navigator.canShare && navigator.canShare({ files })) {
        await navigator.share({
          files,
          title: 'PolarBearDiving Underwater Photos',
        });
      } else {
        // Desktop (or fallback): download directly to the browser's Downloads folder
        capturedPhotos.forEach((dataUrl, idx) => {
          const a = document.createElement('a');
          a.href = dataUrl;
          a.download = `PolarBearDiving_${Date.now()}_${idx + 1}.jpg`;
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
        });
      }
    } catch {
      // Fallback direct download if share was cancelled or unsupported
      capturedPhotos.forEach((dataUrl, idx) => {
        const a = document.createElement('a');
        a.href = dataUrl;
        a.download = `PolarBearDiving_${Date.now()}_${idx + 1}.jpg`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
      });
    } finally {
      setSavingPhotos(false);
    }
  };

  const mins = Math.floor(safetyStop.remainingSeconds / 60);
  const secs = Math.floor(safetyStop.remainingSeconds % 60);
  const timeStr = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  const diveMins = Math.floor(physics.elapsedSeconds / 60);
  const diveSecs = Math.floor(physics.elapsedSeconds % 60);
  const diveDurationStr = `${String(diveMins).padStart(2, '0')}:${String(diveSecs).padStart(2, '0')}`;
  const pressureGroup = computePressureGroup(physics.nitrogenMinutes);
  const recommendedSitMin = computeRecommendedSurfaceIntervalMin(
    physics.nitrogenMinutes,
    safetyStop.maxDepthReachedM
  );
  const padiRank =
    score >= 800 && !physics.ascentRateAlert
      ? 'S'
      : score >= 450
        ? 'A'
        : score >= 200
          ? 'B'
          : 'C';

  const handleGeneratePostcard = async () => {
    const canvas = document.createElement('canvas');
    canvas.width = 900;
    canvas.height = 540;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const grad = ctx.createLinearGradient(0, 0, 900, 540);
    grad.addColorStop(0, '#031325');
    grad.addColorStop(1, '#0c4a6e');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 900, 540);

    if (capturedPhotos.length > 0) {
      await new Promise<void>((resolve) => {
        const img = new Image();
        img.onload = () => {
          ctx.drawImage(img, 36, 90, 520, 340);
          resolve();
        };
        img.onerror = () => resolve();
        img.src = capturedPhotos[capturedPhotos.length - 1];
      });
    } else {
      ctx.fillStyle = 'rgba(15,23,42,0.75)';
      ctx.fillRect(36, 90, 520, 340);
      ctx.fillStyle = '#38bdf8';
      ctx.font = 'bold 28px sans-serif';
      ctx.fillText('PolarBearDiving 360°', 150, 265);
    }

    const exUi = getExtraUiForT(t);
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 34px sans-serif';
    ctx.fillText('PolarBearDiving · 360° Dive Log', 36, 56);
    ctx.font = 'bold 26px sans-serif';
    ctx.fillStyle = '#fde047';
    ctx.fillText(`PADI Rank: ${padiRank}`, 590, 130);
    ctx.fillStyle = '#e0f2fe';
    ctx.font = '22px sans-serif';
    ctx.fillText(`${t.ui.maxDepthLabel}: ${formatDepth(safetyStop.maxDepthReachedM, unitSystem)}`, 590, 185);
    ctx.fillText(`${t.ui.logDuration}: ${diveDurationStr}`, 590, 230);
    ctx.fillText(`${t.ui.remainingAirLabel}: ${formatPressureFull(physics.tankPressureBar, unitSystem)}`, 590, 275);
    ctx.fillText(`${t.ui.totalScoreLabel}: ${score} pts`, 590, 320);
    ctx.fillText(`${exUi.recSurfaceRest}${recommendedSitMin} ${exUi.sitMinUnit}`, 590, 365);
    ctx.fillStyle = '#7dd3fc';
    ctx.font = '18px sans-serif';
    ctx.fillText(`${exUi.pgLabel} ${pressureGroup} · ${new Date().toLocaleDateString()}`, 590, 420);

    const url = canvas.toDataURL('image/jpeg', 0.92);
    const a = document.createElement('a');
    a.href = url;
    a.download = `PolarBearDiving_Postcard_${Date.now()}.jpg`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const handleSaveHighlightCollage = async () => {
    if (highlightReel.length === 0) return;
    const frames = highlightReel.slice(0, 6);
    const cols = frames.length <= 4 ? 2 : 3;
    const rows = Math.ceil(frames.length / cols);
    const canvas = document.createElement('canvas');
    canvas.width = 1280;
    canvas.height = 860;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const grad = ctx.createLinearGradient(0, 0, 1280, 860);
    grad.addColorStop(0, '#031325');
    grad.addColorStop(1, '#083344');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1280, 860);

    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 34px sans-serif';
    ctx.fillText(`PolarBearDiving · Highlight Reel${siteName ? ` · ${siteName}` : ''}`, 36, 56);
    ctx.fillStyle = '#7dd3fc';
    ctx.font = '20px sans-serif';
    ctx.fillText(
      `Max ${formatDepth(safetyStop.maxDepthReachedM, unitSystem)}  ·  ${diveDurationStr}  ·  ${score} pts  ·  PADI Rank ${padiRank}`,
      36,
      90
    );

    const padX = 36;
    const topY = 114;
    const gap = 18;
    const cellW = Math.floor((1280 - padX * 2 - gap * (cols - 1)) / cols);
    const cellH = Math.floor((860 - topY - 40 - gap * (rows - 1)) / rows);

    for (let i = 0; i < frames.length; i++) {
      const f = frames[i];
      const cx = padX + (i % cols) * (cellW + gap);
      const cy = topY + Math.floor(i / cols) * (cellH + gap);
      ctx.fillStyle = 'rgba(2, 16, 28, 0.72)';
      ctx.fillRect(cx, cy, cellW, cellH);
      await new Promise<void>((resolve) => {
        const img = new Image();
        img.onload = () => {
          ctx.drawImage(img, cx, cy, cellW, cellH);
          resolve();
        };
        img.onerror = () => resolve();
        img.src = f.dataUrl;
      });
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.65)';
      ctx.lineWidth = 2;
      ctx.strokeRect(cx, cy, cellW, cellH);
      const mm = String(Math.floor(f.timestampSec / 60)).padStart(2, '0');
      const ss = String(f.timestampSec % 60).padStart(2, '0');
      ctx.fillStyle = 'rgba(2, 16, 28, 0.76)';
      ctx.fillRect(cx, cy + cellH - 30, cellW, 30);
      ctx.fillStyle = '#e0f2fe';
      ctx.font = 'bold 15px sans-serif';
      ctx.fillText(`#${i + 1}  ${mm}:${ss} · ${formatDepth(f.depthM, unitSystem)}  ${f.label}`, cx + 10, cy + cellH - 10);
    }

    const blob: Blob | null = await new Promise((resolve) =>
      canvas.toBlob((b) => resolve(b), 'image/jpeg', 0.92)
    );
    const filename = `PolarBearDiving_Highlight_${Date.now()}.jpg`;
    if (blob) {
      const file = new File([blob], filename, { type: 'image/jpeg' });
      const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
      if (isMobile && navigator.canShare && navigator.canShare({ files: [file] })) {
        try {
          await navigator.share({ files: [file], title: 'PolarBearDiving Highlight Reel' });
          return;
        } catch {
          // fallback to download below
        }
      }
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }
  };

  const handleSaveAllAndExit = async () => {
    setSavingPhotos(true);
    try {
      if (highlightReel.length > 0) {
        await handleSaveHighlightCollage();
      }
      if (capturedPhotos.length > 0) {
        await handleSaveAllPhotos();
      }
      if (highlightReel.length === 0 && capturedPhotos.length === 0) {
        await handleGeneratePostcard();
      }
    } finally {
      setSavingPhotos(false);
      onFinishExit();
    }
  };

  const lang = getLangForT(t);
  const st = SAFETY_STOP_TEXT[lang];
  const depthDiff = physics.depthM - 5.0;
  const guideHint =
    physics.depthM > 6.0
      ? st.guideDeep(Math.abs(depthDiff).toFixed(1))
      : physics.depthM < 4.0
        ? st.guideShallow(Math.abs(depthDiff).toFixed(1))
        : st.guideInZone;

  return (
    <div className="dive-computer-overlay">
      <div className={`dive-computer-card phase-${safetyStop.phase}`}>
        <div className="dc-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <Clock size={16} color="#38bdf8" />
            <span>{st.headerTitle}</span>
          </div>
          <span className="dc-badge">
            {safetyStop.phase === 'completed'
              ? 'COMPLETED'
              : safetyStop.inZone
                ? 'IN ZONE'
                : 'ADJUST DEPTH'}
          </span>
        </div>

        {safetyStop.phase === 'completed' ? (
          <div className="dc-summary">
            <div className="dc-complete-banner">
              <CheckCircle2 size={24} color="#34d399" />
              <div>
                <strong>{t.ui.safetyStopComplete}</strong>
                <div style={{ fontSize: '0.76rem', color: '#a7f3d0' }}>
                  {st.completedSub}
                </div>
              </div>
            </div>

            <div className="dc-metrics-grid">
              <div>
                <span>{t.ui.maxDepthLabel}</span>
                <strong>{formatDepth(safetyStop.maxDepthReachedM, unitSystem)}</strong>
              </div>
              <div>
                <span>{t.ui.logDuration}</span>
                <strong>{diveDurationStr}</strong>
              </div>
              <div>
                <span>{t.ui.remainingAirLabel}</span>
                <strong>{formatPressureFull(physics.tankPressureBar, unitSystem)}</strong>
              </div>
              <div>
                <span>{t.ui.totalScoreLabel}</span>
                <strong>{score} pts</strong>
              </div>
            </div>

            <div
              style={{
                padding: '10px 12px',
                borderRadius: 12,
                background: 'rgba(14, 116, 144, 0.25)',
                border: '1px solid rgba(56, 189, 248, 0.45)',
                display: 'flex',
                flexDirection: 'column',
                gap: 6,
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.88rem' }}>
                <span style={{ color: '#bae6fd' }}>⏱️ {getExtraUiForT(t).recSurfaceRest}</span>
                <strong style={{ color: '#fde047', fontSize: '1.05rem' }}>{recommendedSitMin} {getExtraUiForT(t).sitMinUnit}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.84rem' }}>
                <span style={{ color: '#cbd5e1' }}>{getExtraUiForT(t).nitrogenAccumLabel}</span>
                <strong style={{ color: '#7dd3fc' }}>
                  {physics.nitrogenMinutes.toFixed(1)} {getExtraUiForT(t).sitMinUnit} ({getExtraUiForT(t).pgLabel} {pressureGroup})
                </strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.84rem' }}>
                <span style={{ color: '#cbd5e1' }}>{getExtraUiForT(t).noFlyLabel}</span>
                <strong style={{ color: '#fca5a5' }}>
                  {safetyStop.maxDepthReachedM > 25 || physics.nitrogenMinutes > 18 ? '18 h' : '12 h'}
                </strong>
              </div>
              <div style={{ fontSize: '0.75rem', color: '#94a3b8' }}>
                {getExtraUiForT(t).sitKeepOpenNote}
              </div>
            </div>

            {/* Dive Profile Curve & PADI Rank */}
            <div style={{ padding: '8px 12px', borderRadius: 12, background: 'rgba(15,23,42,0.72)', border: '1px solid rgba(148,163,184,0.28)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
              <svg width="160" height="44" viewBox="0 0 160 44" aria-label="Dive Depth Profile">
                <path
                  d={`M 4 6 L 28 ${Math.min(38, 8 + safetyStop.maxDepthReachedM * 0.75)} L 105 ${Math.min(38, 8 + safetyStop.maxDepthReachedM * 0.7)} L 132 14 L 154 6`}
                  fill="none"
                  stroke="#38bdf8"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <circle cx="132" cy="14" r="3" fill="#34d399" />
              </svg>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: '0.72rem', color: '#94a3b8' }}>PADI Rank</div>
                <strong style={{ fontSize: '1.25rem', color: padiRank === 'S' ? '#fde047' : '#34d399' }}>
                  {padiRank}
                </strong>
              </div>
            </div>

            <button
              type="button"
              className="chip-btn"
              onClick={handleGeneratePostcard}
              style={{ width: '100%', padding: '7px 10px', fontSize: '0.82rem' }}
            >
              {st.postcardBtn}
            </button>

            {highlightReel.length > 0 && (() => {
              const safeIdx = reelIndex % highlightReel.length;
              const curFrame = highlightReel[safeIdx];
              const mm = String(Math.floor(curFrame.timestampSec / 60)).padStart(2, '0');
              const ss = String(curFrame.timestampSec % 60).padStart(2, '0');
              return (
                <div style={{ padding: 10, borderRadius: 10, background: 'rgba(8, 47, 73, 0.55)', border: '1px solid rgba(56, 189, 248, 0.45)', display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '0.82rem', color: '#e0f2fe' }}>
                    <strong>{st.highlightTitle} ({highlightReel.length} {st.highlightFramesUnit})</strong>
                    <button
                      type="button"
                      className="ghost-btn"
                      style={{ padding: '2px 8px', fontSize: '0.72rem' }}
                      onClick={() => setReelPlaying((p) => !p)}
                    >
                      {reelPlaying ? st.highlightPause : st.highlightPlay}
                    </button>
                  </div>
                  <div style={{ position: 'relative', width: '100%', aspectRatio: '16 / 9', borderRadius: 8, overflow: 'hidden', border: '1px solid rgba(56,189,248,0.4)' }}>
                    <img src={curFrame.dataUrl} alt={`Highlight ${safeIdx + 1}`} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
                    <div style={{ position: 'absolute', bottom: 4, left: 6, right: 6, display: 'flex', justifyContent: 'space-between', fontSize: '0.68rem', color: '#f8fafc', background: 'rgba(2,16,28,0.72)', padding: '2px 6px', borderRadius: 6 }}>
                      <span>#{safeIdx + 1}/{highlightReel.length} · {mm}:{ss} · {formatDepth(curFrame.depthM, unitSystem)}</span>
                      <span>{curFrame.label}</span>
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: 5, overflowX: 'auto' }}>
                    {highlightReel.map((f, i) => (
                      <button
                        key={i}
                        type="button"
                        onClick={() => {
                          setReelPlaying(false);
                          setReelIndex(i);
                        }}
                        style={{
                          padding: 0,
                          borderRadius: 5,
                          overflow: 'hidden',
                          border: i === safeIdx ? '2px solid #38bdf8' : '1px solid rgba(148,163,184,0.35)',
                          background: 'transparent',
                          cursor: 'pointer',
                          flexShrink: 0,
                        }}
                      >
                        <img src={f.dataUrl} alt={`Reel ${i + 1}`} style={{ width: 52, height: 32, objectFit: 'cover', display: 'block' }} />
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    className="chip-btn active"
                    onClick={handleSaveHighlightCollage}
                    style={{ width: '100%', padding: '6px 10px', fontSize: '0.78rem' }}
                  >
                    {st.saveHighlightBtn}
                  </button>
                </div>
              );
            })()}

            {capturedPhotos.length > 0 && (
              <div style={{ padding: 10, borderRadius: 10, background: 'rgba(15, 23, 42, 0.7)', border: '1px solid rgba(56, 189, 248, 0.35)', display: 'flex', flexDirection: 'column', gap: 8 }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '0.8rem', color: '#bae6fd' }}>
                  <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <Camera size={14} /> {st.photosCountPrefix}{capturedPhotos.length}{st.photosCountSuffix}
                  </span>
                  <button type="button" className="ghost-btn" style={{ padding: '2px 8px', fontSize: '0.72rem' }} onClick={onClearPhotos}>
                    {t.ui.discardPhotosBtn}
                  </button>
                </div>
                <div style={{ display: 'flex', gap: 6, overflowX: 'auto', paddingBottom: 2 }}>
                  {capturedPhotos.map((src, i) => (
                    <img key={i} src={src} alt={`Dive ${i + 1}`} style={{ width: 64, height: 42, objectFit: 'cover', borderRadius: 6, border: '1px solid rgba(148,163,184,0.4)' }} />
                  ))}
                </div>
                <button
                  type="button"
                  className="chip-btn active"
                  disabled={savingPhotos}
                  onClick={handleSaveAllPhotos}
                  style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, padding: '8px 10px' }}
                >
                  <Download size={14} />
                  <span>{savingPhotos ? t.ui.savingPhotosBtn : t.ui.savePhotosBtn}</span>
                </button>
              </div>
            )}

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
              <button type="button" className="primary-dive-btn" disabled={savingPhotos} onClick={handleSaveAllAndExit} style={{ fontSize: '0.84rem', padding: '10px 8px' }}>
                <Download size={16} />
                <span>{savingPhotos ? t.ui.savingPhotosBtn : st.saveAndExitBtn}</span>
              </button>
              <button
                type="button"
                className="ghost-btn"
                onClick={onFinishExit}
                style={{ fontSize: '0.84rem', padding: '10px 8px', borderColor: 'rgba(148,163,184,0.45)', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}
              >
                <LogOut size={15} />
                <span>{st.exitDirectBtn}</span>
              </button>
            </div>
          </div>
        ) : (
          <>
            <div className="dc-timer-row">
              <div className="dc-timer">{timeStr}</div>
              <div className="dc-depth-col">
                <div>
                  {st.curDepth} <strong>{formatDepth(physics.depthM, unitSystem)}</strong>
                </div>
                <div>
                  {st.targetZone} <strong>{unitSystem === 'imperial' ? '13 – 20 ft' : '4.0 – 6.0 m'}</strong>
                </div>
                <div>
                  {st.remAir} <strong>{formatPressureFull(physics.tankPressureBar, unitSystem)}</strong>
                </div>
              </div>
            </div>

            {/* v5.3.0: Visual Safety-Stop Target Corridor (0-10m) & Countdown Progress Bar */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6, margin: '4px 0 8px' }}>
              <div style={{ position: 'relative', height: 14, borderRadius: 999, background: 'rgba(15, 23, 42, 0.85)', border: '1px solid rgba(56, 189, 248, 0.35)', overflow: 'hidden' }}>
                <div style={{ position: 'absolute', left: '40%', width: '20%', top: 0, bottom: 0, background: 'rgba(52, 211, 153, 0.38)', borderLeft: '1px solid #34d399', borderRight: '1px solid #34d399' }} />
                <div
                  style={{
                    position: 'absolute',
                    left: `${Math.max(2, Math.min(98, (physics.depthM / 10) * 100))}%`,
                    top: 1,
                    bottom: 1,
                    width: 6,
                    transform: 'translateX(-50%)',
                    borderRadius: 999,
                    background: safetyStop.inZone ? '#34d399' : '#fbbf24',
                    boxShadow: safetyStop.inZone ? '0 0 8px #34d399' : '0 0 8px #fbbf24',
                  }}
                />
              </div>
              <div style={{ height: 5, borderRadius: 999, background: 'rgba(15, 23, 42, 0.85)', overflow: 'hidden' }}>
                <div
                  style={{
                    width: `${Math.max(0, Math.min(100, ((180 - safetyStop.remainingSeconds) / 180) * 100))}%`,
                    height: '100%',
                    background: 'linear-gradient(90deg, #38bdf8, #34d399)',
                    transition: 'width 0.25s ease',
                  }}
                />
              </div>
            </div>

            <div className={`dc-status-banner ${safetyStop.inZone ? 'ok' : 'warn'}`}>
              {safetyStop.inZone ? (
                <CheckCircle2 size={16} />
              ) : (
                <AlertTriangle size={16} />
              )}
              <span>{guideHint}</span>
            </div>

            <div className="dc-dsmb-box" style={{ marginTop: 10, padding: '10px 12px', borderRadius: 12, background: 'rgba(15, 23, 42, 0.72)', border: '1px solid rgba(125, 211, 252, 0.25)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8, fontSize: '0.9rem', fontWeight: 700 }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <Flag size={16} color="#fb923c" /> {st.dsmbTitle}
                </span>
                {safetyStop.dsmbDeployed && (
                  <span style={{ color: '#34d399', fontSize: '0.82rem' }}>{st.dsmbDeployed}</span>
                )}
              </div>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                {(['orange', 'yellow', 'none'] as DsmbColor[]).map((c) => (
                  <button
                    key={c}
                    type="button"
                    className={`chip-btn ${safetyStop.dsmbChoice === c ? 'active' : ''}`}
                    style={{ fontSize: '0.85rem', padding: '6px 12px' }}
                    onClick={() => onSelectDsmb(c)}
                  >
                    {c === 'orange' ? st.dsmbOrange : c === 'yellow' ? st.dsmbYellow : st.dsmbNone}
                  </button>
                ))}
                {safetyStop.dsmbChoice !== 'none' && !safetyStop.dsmbDeployed && dsmbAnimPct === null && (
                  <button
                    type="button"
                    className="primary-dive-btn"
                    style={{ padding: '6px 14px', fontSize: '0.88rem', width: 'auto' }}
                    onClick={triggerDsmbDeployAnim}
                  >
                    {st.dsmbDeployBtn}
                  </button>
                )}
              </div>
              {dsmbAnimPct !== null && (() => {
                const p = dsmbAnimPct / 100;
                const frameIdx = p < 0.34 ? 1 : p < 0.68 ? 2 : 3;
                const buoyColor = safetyStop.dsmbChoice === 'yellow' ? '#facc15' : '#f97316';
                return (
                  <div style={{ marginTop: 10 }}>
                    <div
                      style={{
                        position: 'relative',
                        width: '100%',
                        aspectRatio: '16 / 9',
                        borderRadius: 12,
                        overflow: 'hidden',
                        border: `1.5px solid ${buoyColor}`,
                        background: 'linear-gradient(180deg, #38bdf8 0%, #0369a1 28%, #041c32 100%)',
                        boxShadow: '0 10px 28px rgba(0,0,0,0.48)',
                      }}
                    >
                      {[1, 2, 3].map((idx) => {
                        const localP =
                          idx === 1
                            ? p < 0.34
                              ? 1
                              : Math.max(0, 1 - (p - 0.34) / 0.14)
                            : idx === 2
                              ? p < 0.24
                                ? 0
                                : p < 0.38
                                  ? (p - 0.24) / 0.14
                                  : p < 0.66
                                    ? 1
                                    : Math.max(0, 1 - (p - 0.66) / 0.14)
                              : p < 0.58
                                ? 0
                                : Math.min(1, (p - 0.58) / 0.14);
                        return (
                          <img
                            key={`smb-${idx}`}
                            src={`./images/animations/smb_deploy_${idx}.jpg`}
                            alt="DSMB deployment"
                            onError={(e) => {
                              const img = e.currentTarget as HTMLImageElement;
                              if (!img.dataset.fallback) {
                                img.dataset.fallback = '1';
                                img.src = idx === 3 ? './images/animations/smb_deploy_2.jpg' : './images/encyclopedia/shark.jpg';
                              }
                            }}
                            style={{
                              position: 'absolute',
                              inset: 0,
                              width: '100%',
                              height: '100%',
                              objectFit: 'cover',
                              opacity: localP * 0.72,
                              transform: `scale(${(1 + p * 0.12).toFixed(3)})`,
                              transition: 'opacity 0.18s linear',
                              display: 'block',
                            }}
                          />
                        );
                      })}
                      {/* Animated Snell's Window Surface Glow */}
                      <div
                        style={{
                          position: 'absolute',
                          top: -18,
                          left: '50%',
                          transform: 'translateX(-50%)',
                          width: '74%',
                          height: 46,
                          borderRadius: '50%',
                          background: 'radial-gradient(ellipse, rgba(224,242,254,0.85), rgba(56,189,248,0.18) 65%, transparent)',
                          pointerEvents: 'none',
                        }}
                      />
                      {/* Taut Guide Line & Ascending High-Visibility Inflated DSMB */}
                      <div
                        style={{
                          position: 'absolute',
                          left: '50%',
                          bottom: 12,
                          transform: 'translateX(-50%)',
                          width: 2,
                          height: `${Math.round(14 + p * 74)}%`,
                          background: 'rgba(248,250,252,0.92)',
                          boxShadow: '0 0 6px rgba(255,255,255,0.6)',
                        }}
                      />
                      <div
                        style={{
                          position: 'absolute',
                          left: '50%',
                          bottom: `${Math.round(14 + p * 68)}%`,
                          transform: 'translateX(-50%)',
                          width: 18 + Math.round(p * 8),
                          height: 24 + Math.round(p * 34),
                          borderRadius: 10,
                          background: `linear-gradient(90deg, ${buoyColor}, #fff7ed 48%, ${buoyColor})`,
                          boxShadow: `0 0 20px ${buoyColor}`,
                          border: '1.5px solid rgba(255,255,255,0.85)',
                          transition: 'bottom 0.08s linear, height 0.08s linear',
                        }}
                      />
                      {/* Purged Inflation Bubbles */}
                      {[42, 47, 52, 57].map((lp, idx) => (
                        <span
                          key={lp}
                          style={{
                            position: 'absolute',
                            left: `${lp}%`,
                            bottom: `${((p * 110 + idx * 14) % 85) + 6}%`,
                            width: 5 + (idx % 3) * 3,
                            height: 5 + (idx % 3) * 3,
                            borderRadius: '50%',
                            border: '1px solid rgba(240,249,255,0.85)',
                            background: 'rgba(224,242,254,0.35)',
                          }}
                        />
                      ))}
                      <div
                        style={{
                          position: 'absolute',
                          top: 7,
                          left: 9,
                          padding: '2px 8px',
                          borderRadius: 999,
                          background: 'rgba(2,16,28,0.82)',
                          color: '#fde68a',
                          fontSize: '0.68rem',
                          fontWeight: 800,
                        }}
                      >
                        DSMB · {frameIdx === 1 ? 'UNROLL' : frameIdx === 2 ? 'PURGE AIR' : 'ASCENDING'}
                      </div>
                    </div>
                    <div style={{ fontSize: '0.76rem', color: '#7dd3fc', textAlign: 'center', marginTop: 4 }}>
                      {st.dsmbDeploying} ({dsmbAnimPct}%)
                    </div>
                  </div>
                );
              })()}
            </div>

            {showExitChoice && (highlightReel.length > 0 || capturedPhotos.length > 0) && (
              <div style={{ marginTop: 8, padding: 10, borderRadius: 10, background: 'rgba(15,23,42,0.92)', border: '1px solid rgba(56,189,248,0.5)', display: 'flex', flexDirection: 'column', gap: 8 }}>
                <div style={{ fontSize: '0.78rem', color: '#e0f2fe', fontWeight: 700 }}>{st.exitConfirmPrompt}</div>
                {highlightReel.length > 0 && (
                  <div style={{ display: 'flex', gap: 4, overflowX: 'auto' }}>
                    {highlightReel.slice(0, 6).map((f, idx) => (
                      <img key={idx} src={f.dataUrl} alt={`Clip ${idx + 1}`} style={{ width: 54, height: 34, objectFit: 'cover', borderRadius: 4, border: idx === reelIndex % highlightReel.length ? '2px solid #38bdf8' : '1px solid rgba(148,163,184,0.35)' }} />
                    ))}
                  </div>
                )}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
                  <button type="button" className="chip-btn active" disabled={savingPhotos} onClick={handleSaveAllAndExit} style={{ fontSize: '0.74rem', padding: '6px 8px' }}>
                    {savingPhotos ? t.ui.savingPhotosBtn : st.saveAndExitBtn}
                  </button>
                  <button type="button" className="chip-btn" onClick={onFinishExit} style={{ fontSize: '0.74rem', padding: '6px 8px', borderColor: '#f87171', color: '#fca5a5' }}>
                    {st.exitDirectBtn}
                  </button>
                </div>
              </div>
            )}

            <div className="dc-actions-row">
              <button
                type="button"
                className="ghost-btn"
                onClick={() => {
                  setShowExitChoice(false);
                  onCancelSafetyStop();
                }}
              >
                {t.ui.continueDiveBtn}
              </button>
              <button
                type="button"
                className="dc-emergency-btn"
                onClick={() => {
                  if (highlightReel.length > 0 || capturedPhotos.length > 0) {
                    setShowExitChoice((v) => !v);
                  } else {
                    onFinishExit();
                  }
                }}
                title={t.ui.emergencyExitBtn}
              >
                <ShieldAlert size={13} /> {t.ui.emergencyExitBtn}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
