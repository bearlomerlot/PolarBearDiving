import React, { useState } from 'react';
import { AlertTriangle, Camera, CheckCircle2, Clock, Download, Flag, LogOut, ShieldAlert } from 'lucide-react';
import { DsmbColor, PhysicsState, SafetyStopState } from '../types/dive';
import {
  computePressureGroup,
  computeRecommendedSurfaceIntervalMin,
} from '../engine/buoyancyPhysics';
import { LanguageCode, Translations, getExtraUiForT, getLangForT } from '../i18n/translations';

const SAFETY_STOP_TEXT: Record<
  LanguageCode,
  {
    headerTitle: string;
    completedSub: string;
    curDepth: string;
    targetZone: string;
    remAir: string;
    dsmbTitle: string;
    dsmbDeployed: string;
    dsmbOrange: string;
    dsmbYellow: string;
    dsmbNone: string;
    dsmbDeployBtn: string;
    dsmbDeploying: string;
    postcardBtn: string;
    photosCountPrefix: string;
    photosCountSuffix: string;
    confirmSave: (n: number) => string;
    guideDeep: (d: string) => string;
    guideShallow: (d: string) => string;
    guideInZone: string;
  }
> = {
  'zh-TW': {
    headerTitle: 'DIVE COMPUTER · 5M 安全停留',
    completedSub: '已完成 5 米 / 3 分鐘減壓安全停留',
    curDepth: '目前深度：',
    targetZone: '目標停留：',
    remAir: '剩餘殘壓：',
    dsmbTitle: '浮力帶 (DSMB) 選擇與施放',
    dsmbDeployed: '已施放 (+150 pts)',
    dsmbOrange: '🟠 橘色標準 DSMB',
    dsmbYellow: '🟡 黃色夜潛 DSMB',
    dsmbNone: '不使用',
    dsmbDeployBtn: '🎈 立即施放浮力帶 (2秒動畫)',
    dsmbDeploying: '🎈 正在施放浮力帶升至水面…',
    postcardBtn: '🖼️ 一鍵生成潛水戰報圖卡 (可分享 LINE/IG)',
    photosCountPrefix: '本次拍攝 ',
    photosCountSuffix: ' 張水下照片',
    confirmSave: (n) => `您拍攝了 ${n} 張水下照片，要在結束前儲存嗎？（電腦存於下載資料夾／手機存至相簿）`,
    guideDeep: (d) => `請使用 BCD + 緩慢上升 ${d}m 至 5.0m 停留區間`,
    guideShallow: (d) => `過淺！請使用 BCD − 微幅下沉 ${d}m 回到 5.0m 區間`,
    guideInZone: '已進入 4.0m–6.0m 安全停留區間，請維持中性浮力！',
  },
  'zh-CN': {
    headerTitle: 'DIVE COMPUTER · 5M 安全停留',
    completedSub: '已完成 5 米 / 3 分钟减压安全停留',
    curDepth: '当前深度：',
    targetZone: '目标停留：',
    remAir: '剩余残压：',
    dsmbTitle: '浮力袋 (DSMB) 选择与施放',
    dsmbDeployed: '已施放 (+150 pts)',
    dsmbOrange: '🟠 橙色标准 DSMB',
    dsmbYellow: '🟡 黄色夜潜 DSMB',
    dsmbNone: '不使用',
    dsmbDeployBtn: '🎈 立即施放浮力袋 (2秒动画)',
    dsmbDeploying: '🎈 正在施放浮力袋升至水面…',
    postcardBtn: '🖼️ 一键生成潜水战报图卡 (可分享微信/小红书)',
    photosCountPrefix: '本次拍摄 ',
    photosCountSuffix: ' 张水下照片',
    confirmSave: (n) => `您拍摄了 ${n} 张水下照片，要在结束前保存吗？`,
    guideDeep: (d) => `请使用 BCD + 缓慢上升 ${d}m 至 5.0m 停留区间`,
    guideShallow: (d) => `过浅！请使用 BCD − 微幅下沉 ${d}m 回到 5.0m 区间`,
    guideInZone: '已进入 4.0m–6.0m 安全停留区间，请维持中性浮力！',
  },
  ja: {
    headerTitle: 'DIVE COMPUTER · 5M 安全停止',
    completedSub: '水深5m / 3分間の安全停止が完了しました',
    curDepth: '現在水深：',
    targetZone: '目標範囲：',
    remAir: '残圧：',
    dsmbTitle: 'シグナルフロート (DSMB) 選択＆打上げ',
    dsmbDeployed: '展開完了 (+150 pts)',
    dsmbOrange: '🟠 オレンジ標準 DSMB',
    dsmbYellow: '🟡 イエロー夜間 DSMB',
    dsmbNone: '使用しない',
    dsmbDeployBtn: '🎈 今すぐフロートを打上げる (2秒)',
    dsmbDeploying: '🎈 フロートを水面へ展開中…',
    postcardBtn: '🖼️ ダイブ戦績カード画像を生成',
    photosCountPrefix: '撮影枚数：',
    photosCountSuffix: ' 枚',
    confirmSave: (n) => `${n}枚の水中写真を終了前に保存しますか？`,
    guideDeep: (d) => `BCD + で ${d}m ゆっくり浮上して 5.0m 付近へ移動してください`,
    guideShallow: (d) => `浅すぎます！BCD − で ${d}m 潜降して 5.0m 範囲へ戻ってください`,
    guideInZone: '4.0m–6.0m 安全停止ゾーンに入りました。中性浮力を維持してください！',
  },
  en: {
    headerTitle: 'DIVE COMPUTER · 5M SAFETY STOP',
    completedSub: '5m / 3-minute decompression safety stop completed',
    curDepth: 'Depth:',
    targetZone: 'Target:',
    remAir: 'Tank:',
    dsmbTitle: 'Surface Marker Buoy (DSMB)',
    dsmbDeployed: 'Deployed (+150 pts)',
    dsmbOrange: '🟠 Orange Standard DSMB',
    dsmbYellow: '🟡 Yellow Night DSMB',
    dsmbNone: 'None',
    dsmbDeployBtn: '🎈 Deploy DSMB Now (2s Anim)',
    dsmbDeploying: '🎈 Deploying DSMB to surface…',
    postcardBtn: '🖼️ Export Dive Summary Card (JPG)',
    photosCountPrefix: 'Captured ',
    photosCountSuffix: ' underwater photos',
    confirmSave: (n) => `Save ${n} captured underwater photos before exiting?`,
    guideDeep: (d) => `Use BCD + to ascend slowly ${d}m into the 5.0m stop zone`,
    guideShallow: (d) => `Too shallow! Use BCD − to descend ${d}m back into the 5.0m zone`,
    guideInZone: 'In 4.0m–6.0m safety stop zone — hold neutral buoyancy!',
  },
  fr: {
    headerTitle: 'ORDINATEUR · PALIER DE SÉCURITÉ 5M',
    completedSub: 'Palier de sécurité 5m / 3 min terminé',
    curDepth: 'Prof. :',
    targetZone: 'Cible :',
    remAir: 'Bloc :',
    dsmbTitle: 'Parachute de Palier (DSMB)',
    dsmbDeployed: 'Déployé (+150 pts)',
    dsmbOrange: '🟠 DSMB Orange Standard',
    dsmbYellow: '🟡 DSMB Jaune Nuit',
    dsmbNone: 'Aucun',
    dsmbDeployBtn: '🎈 Lancer le DSMB (2s)',
    dsmbDeploying: '🎈 Envoi du parachute en surface…',
    postcardBtn: '🖼️ Exporter la Carte Bilan (JPG)',
    photosCountPrefix: 'Photos prises : ',
    photosCountSuffix: '',
    confirmSave: (n) => `Enregistrer les ${n} photos sous-marines avant de quitter ?`,
    guideDeep: (d) => `Utilisez BCD + pour remonter doucement de ${d}m vers 5.0m`,
    guideShallow: (d) => `Trop peu profond ! Utilisez BCD − pour descendre de ${d}m vers 5.0m`,
    guideInZone: 'Dans la zone 4.0m–6.0m — maintenez la flottabilité neutre !',
  },
};

interface SafetyStopComputerProps {
  t: Translations;
  safetyStop: SafetyStopState;
  physics: PhysicsState;
  score: number;
  capturedPhotos: string[];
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
  score,
  capturedPhotos,
  onClearPhotos,
  onSelectDsmb,
  onDeployDsmb,
  onFinishExit,
  onCancelSafetyStop,
}) => {
  const [savingPhotos, setSavingPhotos] = useState(false);
  const [dsmbAnimPct, setDsmbAnimPct] = useState<number | null>(null);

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
          title: 'PolarBearDiving 水下攝影紀錄',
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

    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 34px sans-serif';
    ctx.fillText('PolarBearDiving · 潛水戰報圖卡', 36, 56);
    ctx.font = 'bold 26px sans-serif';
    ctx.fillStyle = '#fde047';
    ctx.fillText(`PADI 評級: ${padiRank} 級`, 590, 130);
    ctx.fillStyle = '#e0f2fe';
    ctx.font = '22px sans-serif';
    ctx.fillText(`最大深度: ${safetyStop.maxDepthReachedM.toFixed(1)} m`, 590, 185);
    ctx.fillText(`潛水時間: ${diveDurationStr}`, 590, 230);
    ctx.fillText(`剩餘殘壓: ${Math.round(physics.tankPressureBar)} bar`, 590, 275);
    ctx.fillText(`本次總分: ${score} pts`, 590, 320);
    ctx.fillText(`建議休息: ${recommendedSitMin} 分鐘`, 590, 365);
    ctx.fillStyle = '#7dd3fc';
    ctx.font = '18px sans-serif';
    ctx.fillText(`壓力組別 ${pressureGroup} · ${new Date().toLocaleDateString()}`, 590, 420);

    const url = canvas.toDataURL('image/jpeg', 0.92);
    const a = document.createElement('a');
    a.href = url;
    a.download = `PolarBearDiving_Postcard_${Date.now()}.jpg`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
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
                <strong>{safetyStop.maxDepthReachedM.toFixed(1)} m</strong>
              </div>
              <div>
                <span>{t.ui.logDuration}</span>
                <strong>{diveDurationStr}</strong>
              </div>
              <div>
                <span>{t.ui.remainingAirLabel}</span>
                <strong>{Math.round(physics.tankPressureBar)} bar</strong>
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
                <div style={{ fontSize: '0.72rem', color: '#94a3b8' }}>PADI 潛水表現評等</div>
                <strong style={{ fontSize: '1.25rem', color: padiRank === 'S' ? '#fde047' : '#34d399' }}>
                  {padiRank} 級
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

            <button type="button" className="primary-dive-btn" onClick={onFinishExit}>
              <LogOut size={17} />
              <span>{t.ui.finishExitBtn}</span>
            </button>
          </div>
        ) : (
          <>
            <div className="dc-timer-row">
              <div className="dc-timer">{timeStr}</div>
              <div className="dc-depth-col">
                <div>
                  {st.curDepth} <strong>{physics.depthM.toFixed(1)} m</strong>
                </div>
                <div>
                  {st.targetZone} <strong>4.0 – 6.0 m</strong>
                </div>
                <div>
                  {st.remAir} <strong>{Math.round(physics.tankPressureBar)} bar</strong>
                </div>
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
              {dsmbAnimPct !== null && (
                <div style={{ marginTop: 10 }}>
                  <svg
                    viewBox="0 0 280 110"
                    style={{
                      width: '100%',
                      borderRadius: 10,
                      background: 'linear-gradient(180deg, #0ea5e9 0%, #0369a1 30%, #041c32 100%)',
                      border: '1px solid rgba(56, 189, 248, 0.35)',
                    }}
                  >
                    <line x1="0" y1="22" x2="280" y2="22" stroke="#bae6fd" strokeWidth="1.5" strokeDasharray="4 3" />
                    {/* Diver releasing reel at bottom */}
                    <ellipse cx="140" cy="92" rx="18" ry="6" fill="#0f172a" stroke="#38bdf8" strokeWidth="1.2" />
                    {/* Spool line extending up */}
                    <line
                      x1="140"
                      y1="88"
                      x2="140"
                      y2={84 - (dsmbAnimPct / 100) * 66}
                      stroke="#f8fafc"
                      strokeWidth="1.5"
                    />
                    {/* Rising & inflating DSMB */}
                    <rect
                      x="133"
                      y={84 - (dsmbAnimPct / 100) * 72}
                      width="14"
                      height={10 + (dsmbAnimPct / 100) * 26}
                      rx="6"
                      fill={safetyStop.dsmbChoice === 'yellow' ? '#facc15' : '#f97316'}
                      stroke="#ffffff"
                      strokeWidth="1.2"
                    />
                    <circle cx="130" cy={80 - (dsmbAnimPct / 100) * 55} r="2.5" fill="#e0f2fe" opacity="0.8" />
                    <circle cx="150" cy={82 - (dsmbAnimPct / 100) * 62} r="3" fill="#bae6fd" opacity="0.7" />
                  </svg>
                  <div style={{ fontSize: '0.76rem', color: '#7dd3fc', textAlign: 'center', marginTop: 4 }}>
                    {st.dsmbDeploying} ({dsmbAnimPct}%)
                  </div>
                </div>
              )}
            </div>

            <div className="dc-actions-row">
              <button
                type="button"
                className="ghost-btn"
                onClick={onCancelSafetyStop}
              >
                {t.ui.continueDiveBtn}
              </button>
              <button
                type="button"
                className="dc-emergency-btn"
                onClick={async () => {
                  if (capturedPhotos.length > 0 && window.confirm(st.confirmSave(capturedPhotos.length))) {
                    await handleSaveAllPhotos();
                  }
                  onFinishExit();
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
