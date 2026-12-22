import React from 'react';
import {
  ArrowDown,
  ArrowUp,
  BookOpen,
  Clock,
  Compass,
  Eye,
  Flashlight,
  LogOut,
  Smartphone,
  Thermometer,
  Trophy,
  Users,
  Video,
  Waves,
  Wind,
} from 'lucide-react';
import { CurrentChallengeState, DiveSite, EntryMethod, GameMode, PhotoFilterMode, PhysicsState } from '../types/dive';
import { DiveMission } from '../engine/diveMissions';
import { MultiplayerSnapshot } from '../engine/multiplayerRoom';
import { formatDirectionLabel } from '../engine/environmentEngine';
import { computePressureGroup } from '../engine/buoyancyPhysics';
import { Translations } from '../i18n/translations';

interface DiveHUDProps {
  t: Translations;
  site: DiveSite;
  entryMethod: EntryMethod;
  maxAllowedDepthM: number;
  physics: PhysicsState;
  headingDeg: number;
  score: number;
  currentChallenge: CurrentChallengeState;
  discoveredCount: number;
  totalSpeciesCount: number;
  gyroEnabled: boolean;
  showYouTubeRef: boolean;
  qualityMode: 'high' | 'eco';
  proViewMode: boolean;
  gameMode: GameMode;
  photoFilter: PhotoFilterMode;
  buddyDistanceM: number;
  equalizeNeeded: boolean;
  missions: DiveMission[];
  multiplayer: MultiplayerSnapshot;
  onLeaveRoom: () => void;
  onToggleGyro: () => void;
  onToggleYouTubeRef: () => void;
  onToggleQuality: () => void;
  onToggleProView: () => void;
  onCyclePhotoFilter: () => void;
  onToggleFullscreen: () => void;
  onInstructorDepthChange: (depthM: number) => void;
  onEqualize: () => void;
  onBuddyOk: () => void;
  onOpenLog: () => void;
  onToggleChart: () => void;
  onOpenTutorial: () => void;
  onExitDive: () => void;
}

export const DiveHUD: React.FC<DiveHUDProps> = ({
  t,
  site,
  entryMethod,
  maxAllowedDepthM,
  physics,
  headingDeg,
  score,
  currentChallenge,
  discoveredCount,
  totalSpeciesCount,
  gyroEnabled,
  showYouTubeRef,
  qualityMode,
  proViewMode,
  gameMode,
  photoFilter,
  buddyDistanceM,
  equalizeNeeded,
  missions,
  multiplayer,
  onLeaveRoom,
  onToggleGyro,
  onToggleYouTubeRef,
  onToggleQuality,
  onToggleProView,
  onCyclePhotoFilter,
  onToggleFullscreen,
  onInstructorDepthChange,
  onEqualize,
  onBuddyOk,
  onOpenLog,
  onToggleChart,
  onOpenTutorial,
  onExitDive,
}) => {
  const buoyancyClass =
    physics.buoyancyState === 'Neutral'
      ? 'neutral'
      : physics.buoyancyState === 'Positive'
        ? 'positive'
        : 'negative';

  const buoyancyLabel =
    physics.buoyancyState === 'Neutral'
      ? t.neutral
      : physics.buoyancyState === 'Positive'
        ? t.positive
        : t.negative;

  const tankLow = physics.tankPressureBar < 50;
  const currentDir = formatDirectionLabel(site.currentDirectionDeg);
  const normalizedHeading = Math.round(((headingDeg % 360) + 360) % 360);
  const diveMins = Math.floor(physics.elapsedSeconds / 60);
  const diveSecs = Math.floor(physics.elapsedSeconds % 60);
  const diveTimeStr = `${String(diveMins).padStart(2, '0')}:${String(diveSecs).padStart(2, '0')}`;
  const pressureGroup = computePressureGroup(physics.nitrogenMinutes);

  const gaugePercent = Math.max(
    0,
    Math.min(100, 50 + (physics.netBuoyancyKg / 5) * 50)
  );

  return (
    <div className="dive-hud">
      {/* Top Left: Core Dive Computer Metrics */}
      <div className="hud-cluster">
        <div className="hud-metric">
          <span className="hud-label">{t.depth} (MAX {maxAllowedDepthM}m)</span>
          <strong className="hud-value">{physics.depthM.toFixed(1)}m</strong>
          <span className="hud-sub">NDL {Math.round(physics.ndlMinutes)}m · PO₂ {physics.po2Bar.toFixed(2)}</span>
        </div>

        <div className="hud-metric">
          <span className="hud-label" style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
            <Clock size={11} /> 潛水時間
            <span
              style={{
                width: 6,
                height: 6,
                borderRadius: '50%',
                backgroundColor: Math.floor(physics.elapsedSeconds) % 2 === 0 ? '#38bdf8' : 'rgba(56,189,248,0.28)',
                display: 'inline-block',
              }}
            />
          </span>
          <strong className="hud-value" style={{ fontVariantNumeric: 'tabular-nums' }}>
            {diveTimeStr}
          </strong>
          <span className="hud-sub">
            N₂ {physics.nitrogenMinutes.toFixed(1)}m · PG {pressureGroup}
          </span>
        </div>

        {!proViewMode && (
          <div className="hud-metric">
            <span className="hud-label">
              <Thermometer size={11} /> {t.temp}
            </span>
            <strong className="hud-value">{physics.waterTempC.toFixed(1)}°C</strong>
            <span className="hud-sub">
              {physics.depthM >= site.thermoclineDepthM ? t.thermocline : t.surfaceLayer}
            </span>
          </div>
        )}

        <div className={`hud-metric ${tankLow || physics.lowAirWarning !== 'none' ? 'alert' : ''}`}>
          <span className="hud-label">
            <Wind size={11} /> {t.tank}
          </span>
          <strong className="hud-value">{Math.round(physics.tankPressureBar)} bar</strong>
          <span className="hud-sub">
            {physics.lowAirWarning === 'critical'
              ? '⚠️ <50 bar 立即安全停留'
              : physics.lowAirWarning === 'reserve'
                ? '⚠️ 進入備用氣源'
                : `BCD ${physics.bcdAirLiters.toFixed(1)}L`}
          </span>
        </div>
      </div>

      {/* Top Center: Buoyancy State & Vertical Indicator */}
      <div className={`hud-buoyancy ${buoyancyClass}`}>
        <div className="buoyancy-header">
          <span className="buoyancy-badge">{buoyancyLabel}</span>
          <span className="vel-readout">
            {physics.verticalVelocityMs < -0.05 ? (
              <>
                <ArrowUp size={13} /> {Math.abs(physics.verticalVelocityMs).toFixed(2)} m/s
              </>
            ) : physics.verticalVelocityMs > 0.05 ? (
              <>
                <ArrowDown size={13} /> {physics.verticalVelocityMs.toFixed(2)} m/s
              </>
            ) : (
              t.hovering
            )}
          </span>
        </div>
        <div className="buoyancy-bar-track" title="Green zone = Neutral Buoyancy (+5 pts/s)">
          <div className="neutral-zone-band" />
          <div className="buoyancy-bar-center" />
          <div
            className="buoyancy-bar-thumb"
            style={{ left: `${gaugePercent}%` }}
          />
        </div>
        <div className="current-strip" style={{ gap: 8, alignItems: 'center' }}>
          <div
            aria-label={`Compass ${normalizedHeading}° ${formatDirectionLabel(headingDeg)}`}
            style={{
              position: 'relative',
              width: 34,
              height: 34,
              flexShrink: 0,
              borderRadius: '50%',
              background: 'rgba(15, 23, 42, 0.85)',
              border: '1.5px solid rgba(56, 189, 248, 0.6)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <svg width="32" height="32" viewBox="0 0 36 36">
              {/* Fixed lubber triangle at top */}
              <polygon points="18,1 15,6 21,6" fill="#fde047" />
              {/* Rotating compass rose */}
              <g transform={`rotate(${-normalizedHeading} 18 18)`}>
                <circle cx="18" cy="18" r="13" fill="none" stroke="rgba(148,163,184,0.35)" strokeWidth="1" />
                <text x="18" y="10.5" textAnchor="middle" fontSize="6.5" fontWeight="800" fill="#ef4444">N</text>
                <text x="27.5" y="20" textAnchor="middle" fontSize="5.5" fontWeight="700" fill="#cbd5e1">E</text>
                <text x="18" y="29.5" textAnchor="middle" fontSize="5.5" fontWeight="700" fill="#cbd5e1">S</text>
                <text x="8.5" y="20" textAnchor="middle" fontSize="5.5" fontWeight="700" fill="#cbd5e1">W</text>
                {/* Current direction marker */}
                <circle
                  cx={18 + Math.sin((site.currentDirectionDeg * Math.PI) / 180) * 12}
                  cy={18 - Math.cos((site.currentDirectionDeg * Math.PI) / 180) * 12}
                  r="2.2"
                  fill="#38bdf8"
                />
              </g>
            </svg>
          </div>
          <span>
            <Compass size={11} style={{ verticalAlign: 'middle', marginRight: 3 }} />
            <strong>{normalizedHeading}° {formatDirectionLabel(headingDeg)}</strong> ·{' '}
            {entryMethod === 'boat' ? '🚤' : '🏖️'} {t.current} {currentDir} ·{' '}
            {physics.effectiveCurrentAlongHeadingMs >= 0.05
              ? `${t.tailwind} +${physics.effectiveCurrentAlongHeadingMs.toFixed(2)}`
              : physics.effectiveCurrentAlongHeadingMs <= -0.05
                ? `${t.headwind} ${physics.effectiveCurrentAlongHeadingMs.toFixed(2)}`
                : t.crossCurrent}
          </span>
        </div>

        {currentChallenge.status === 'active' && (
          <div className="challenge-strip">
            <Waves size={12} />
            <span>
              {currentChallenge.level === 'washing-machine' ? '🌀 洗衣機流' : `🌊 ${currentChallenge.level.toUpperCase()}`} · 中性浮力 {Math.floor(currentChallenge.neutralSecondsHeld)}/{currentChallenge.targetSeconds}s (+{currentChallenge.rewardPoints})
            </span>
          </div>
        )}

        {physics.lowVisibilityActive && (
          <div className="low-vis-strip">
            <Flashlight size={12} />
            <span>能見度驟降！請開手電筒才能得分</span>
          </div>
        )}

        {physics.ascentRateAlert && (
          <div className="low-vis-strip" style={{ background: 'rgba(220, 38, 38, 0.85)', borderColor: '#fca5a5' }}>
            <span>⚠️ 上升過快 (&gt;18m/min)！請放慢或排氣</span>
          </div>
        )}

        {physics.po2Warning && (
          <div className="low-vis-strip" style={{ background: 'rgba(217, 119, 6, 0.88)', borderColor: '#fde68a' }}>
            <span>⚠️ PO₂ {physics.po2Bar.toFixed(2)} bar 超標！請上浮</span>
          </div>
        )}

        {equalizeNeeded && (
          <button
            type="button"
            onClick={onEqualize}
            style={{
              marginTop: 4,
              padding: '5px 10px',
              borderRadius: 999,
              border: '1.5px solid #fde047',
              background: 'rgba(234, 179, 8, 0.92)',
              color: '#0f172a',
              fontWeight: 800,
              fontSize: '0.76rem',
              cursor: 'pointer',
            }}
          >
            👂 點此平衡耳壓 (+20 分)
          </button>
        )}

        {!proViewMode && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap', justifyContent: 'center', marginTop: 3 }}>
            <span style={{ fontSize: '0.7rem', color: buddyDistanceM > 18 ? '#fca5a5' : '#bae6fd', fontWeight: 700 }}>
              <Users size={11} style={{ verticalAlign: 'middle' }} /> 潛伴 {buddyDistanceM.toFixed(1)}m
              {buddyDistanceM > 18 ? ' ⚠️過遠' : ''}
            </span>
            {buddyDistanceM < 8.5 && (
              <button
                type="button"
                onClick={onBuddyOk}
                style={{
                  padding: '2px 7px',
                  borderRadius: 999,
                  border: '1px solid rgba(52,211,153,0.6)',
                  background: 'rgba(6,78,59,0.8)',
                  color: '#a7f3d0',
                  fontSize: '0.68rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                👌 OK手勢
              </button>
            )}
            <span style={{ fontSize: '0.7rem', color: '#fde68a', fontWeight: 700 }}>
              {t.ui.missionsLabel} {missions.filter((m) => m.completed).length}/{missions.length}
            </span>
            {multiplayer.status === 'connected' && (
              <button
                type="button"
                onClick={onLeaveRoom}
                title="點擊離開多人房間"
                style={{
                  padding: '2px 7px',
                  borderRadius: 999,
                  border: '1px solid rgba(56,189,248,0.6)',
                  background: 'rgba(8,47,73,0.85)',
                  color: '#bae6fd',
                  fontSize: '0.68rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                👥 {multiplayer.roomCode} ({multiplayer.peers.length + 1}人) · 離開
              </button>
            )}
          </div>
        )}

        {gameMode === 'zen' && (
          <div style={{ fontSize: '0.7rem', color: '#6ee7b7', fontWeight: 700, marginTop: 2 }}>
            🧘 無壓力漫遊（不耗氣・不扣分）
          </div>
        )}

        {gameMode === 'instructor' && (
          <div style={{ marginTop: 4, display: 'flex', flexDirection: 'column', gap: 2, width: '100%' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.68rem', color: '#fde68a' }}>
              <span>🎓 教練深度滑桿: {physics.depthM.toFixed(1)}m</span>
              <span>波以耳體積: {Math.round(100 / physics.pressureATA)}%</span>
            </div>
            <input
              type="range"
              min={1}
              max={40}
              step={0.5}
              value={physics.depthM}
              onChange={(e) => onInstructorDepthChange(Number(e.target.value))}
              style={{ width: '100%', accentColor: '#38bdf8' }}
            />
          </div>
        )}
      </div>

      {/* Top Right: Action Pills */}
      <div className="hud-actions">
        <button
          type="button"
          className="hud-pill"
          onClick={onCyclePhotoFilter}
          title="切換水下攝影色溫濾鏡"
        >
          <span>{photoFilter === 'red-filter' ? '🔴紅鏡' : photoFilter === 'vivid' ? '✨鮮豔' : '🎨原色'}</span>
        </button>
        <button
          type="button"
          className="hud-pill"
          onClick={onToggleFullscreen}
          title="全螢幕＋橫向鎖定"
        >
          <span>⛶</span>
        </button>
        <button
          type="button"
          className={`hud-pill ${proViewMode ? 'active' : ''}`}
          onClick={onToggleProView}
          title="純淨觀景模式 (Pro HUD)"
        >
          <Eye size={14} />
        </button>
        <div className="hud-pill active" title="Dive Score">
          <Trophy size={14} color="#fbbf24" />
          <span>SCORE {score}</span>
        </div>

        <button type="button" className="hud-pill" onClick={onOpenLog}>
          <BookOpen size={15} />
          <span>
            {discoveredCount}/{totalSpeciesCount}
          </span>
        </button>

        {site.panorama.youtubeVideoId && (
          <button
            type="button"
            className={`hud-pill ${showYouTubeRef ? 'active' : ''}`}
            onClick={onToggleYouTubeRef}
          >
            <Video size={15} />
            <span className="hide-xs">{t.videoRef}</span>
          </button>
        )}

        <button
          type="button"
          className={`hud-pill ${qualityMode === 'high' ? 'active' : ''}`}
          onClick={onToggleQuality}
          title="Graphics Quality (HD / Eco)"
        >
          <span>{qualityMode === 'high' ? 'HD' : 'ECO'}</span>
        </button>

        <button
          type="button"
          className={`hud-pill ${gyroEnabled ? 'active' : ''}`}
          onClick={onToggleGyro}
          title="手機陀螺儀 360° 轉向"
        >
          <Smartphone size={15} />
        </button>

        <button
          type="button"
          className="hud-pill"
          onClick={onToggleChart}
          title={t.ui.chartViewBtn}
        >
          <span>{t.ui.chartViewBtn}</span>
        </button>

        <button
          type="button"
          className="hud-pill"
          onClick={onOpenTutorial}
          title={t.ui.tutBtn}
        >
          <span>{t.ui.tutShort}</span>
        </button>

        <button type="button" className="hud-pill danger" onClick={onExitDive}>
          <LogOut size={17} />
          <span>{t.ui.endDiveBtn}</span>
        </button>
      </div>
    </div>
  );
};
