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
  entryMethod: _entryMethod,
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
  missions: _missions,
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
    <div className="dive-hud compact-hud-root">
      {/* Unified Compact Graphical Top Bar */}
      <div className="compact-hud-bar">
        {/* Left: Compass + Core Dive Metrics (Graphical, minimal text) */}
        <div className="compact-hud-metrics">
          {/* Rotating SVG Dive Compass */}
          <div
            className="compact-compass"
            title={`Compass ${normalizedHeading}° ${formatDirectionLabel(headingDeg)}`}
          >
            <svg width="28" height="28" viewBox="0 0 36 36">
              <polygon points="18,1 15,6 21,6" fill="#fde047" />
              <g transform={`rotate(${-normalizedHeading} 18 18)`}>
                <circle cx="18" cy="18" r="13" fill="none" stroke="rgba(148,163,184,0.35)" strokeWidth="1.2" />
                <text x="18" y="10.5" textAnchor="middle" fontSize="6.5" fontWeight="800" fill="#ef4444">N</text>
                <text x="27.5" y="20" textAnchor="middle" fontSize="5.5" fontWeight="700" fill="#cbd5e1">E</text>
                <text x="18" y="29.5" textAnchor="middle" fontSize="5.5" fontWeight="700" fill="#cbd5e1">S</text>
                <text x="8.5" y="20" textAnchor="middle" fontSize="5.5" fontWeight="700" fill="#cbd5e1">W</text>
                <circle
                  cx={18 + Math.sin((site.currentDirectionDeg * Math.PI) / 180) * 12}
                  cy={18 - Math.cos((site.currentDirectionDeg * Math.PI) / 180) * 12}
                  r="2.2"
                  fill="#38bdf8"
                />
              </g>
            </svg>
            <span className="compact-compass-deg">{normalizedHeading}°</span>
          </div>

          {/* Depth + Mini Depth Bar */}
          <div className="compact-chip" title={`Depth ${physics.depthM.toFixed(1)}m / Max ${maxAllowedDepthM}m · NDL ${Math.round(physics.ndlMinutes)}m`}>
            <ArrowDown size={12} color="#38bdf8" />
            <strong>{physics.depthM.toFixed(1)}m</strong>
            <div className="mini-bar-track">
              <div
                className="mini-bar-fill"
                style={{
                  width: `${Math.min(100, (physics.depthM / Math.max(1, maxAllowedDepthM)) * 100)}%`,
                  background: physics.depthM >= maxAllowedDepthM * 0.9 ? '#f59e0b' : '#38bdf8',
                }}
              />
            </div>
          </div>

          {/* Real-Time Dive Timer */}
          <div className="compact-chip" title={`Dive Time · N₂ ${physics.nitrogenMinutes.toFixed(1)}m (PG ${pressureGroup})`}>
            <Clock size={12} color="#7dd3fc" />
            <strong style={{ fontVariantNumeric: 'tabular-nums' }}>{diveTimeStr}</strong>
            <span
              style={{
                width: 5,
                height: 5,
                borderRadius: '50%',
                backgroundColor: Math.floor(physics.elapsedSeconds) % 2 === 0 ? '#38bdf8' : 'rgba(56,189,248,0.25)',
                display: 'inline-block',
              }}
            />
          </div>

          {/* Tank Pressure + Mini Graphical Bar */}
          <div
            className={`compact-chip ${tankLow || physics.lowAirWarning !== 'none' ? 'alert' : ''}`}
            title={`Tank ${Math.round(physics.tankPressureBar)} bar · BCD ${physics.bcdAirLiters.toFixed(1)}L`}
          >
            <Wind size={12} color={tankLow ? '#f87171' : '#7dd3fc'} />
            <strong>{Math.round(physics.tankPressureBar)}</strong>
            <div className="mini-bar-track">
              <div
                className="mini-bar-fill"
                style={{
                  width: `${Math.min(100, (physics.tankPressureBar / 200) * 100)}%`,
                  background: tankLow ? '#ef4444' : physics.tankPressureBar < 80 ? '#f59e0b' : '#34d399',
                }}
              />
            </div>
          </div>

          {/* Graphical Buoyancy Balance + Vertical Velocity */}
          <div className={`compact-chip buoyancy-${buoyancyClass}`} title={buoyancyLabel}>
            <div className="buoyancy-bar-track compact-gauge">
              <div className="neutral-zone-band" />
              <div className="buoyancy-bar-thumb" style={{ left: `${gaugePercent}%` }} />
            </div>
            <span className="compact-vel">
              {physics.verticalVelocityMs < -0.05 ? (
                <ArrowUp size={12} color="#34d399" />
              ) : physics.verticalVelocityMs > 0.05 ? (
                <ArrowDown size={12} color="#fbbf24" />
              ) : (
                <span style={{ color: '#34d399', fontSize: '0.68rem' }}>●</span>
              )}
            </span>
          </div>

          {!proViewMode && (
            <div className="compact-chip hide-xs" title={`Water Temp · Current ${currentDir}`}>
              <Thermometer size={12} color="#7dd3fc" />
              <strong>{Math.round(physics.waterTempC)}°</strong>
            </div>
          )}
        </div>

        {/* Right: Compact Icon Actions */}
        <div className="compact-hud-actions">
          <div className="hud-pill active compact-pill" title="Score">
            <Trophy size={13} color="#fbbf24" />
            <span>{score}</span>
          </div>

          <button type="button" className="hud-pill compact-pill" onClick={onOpenLog} title="Species Log">
            <BookOpen size={13} />
            <span>{discoveredCount}/{totalSpeciesCount}</span>
          </button>

          <button type="button" className="hud-pill compact-pill" onClick={onCyclePhotoFilter} title="Photo Filter">
            <span>{photoFilter === 'red-filter' ? '🔴' : photoFilter === 'vivid' ? '✨' : '🎨'}</span>
          </button>

          <button type="button" className="hud-pill compact-pill" onClick={onToggleChart} title={t.ui.chartViewBtn}>
            <Compass size={13} />
          </button>

          {!proViewMode && (
            <>
              <button
                type="button"
                className={`hud-pill compact-pill ${qualityMode === 'high' ? 'active' : ''}`}
                onClick={onToggleQuality}
                title="HD / ECO"
              >
                <span>{qualityMode === 'high' ? 'HD' : 'ECO'}</span>
              </button>
              <button
                type="button"
                className={`hud-pill compact-pill ${gyroEnabled ? 'active' : ''}`}
                onClick={onToggleGyro}
                title="Gyro 360°"
              >
                <Smartphone size={13} />
              </button>
              {site.panorama.youtubeVideoId && (
                <button
                  type="button"
                  className={`hud-pill compact-pill ${showYouTubeRef ? 'active' : ''}`}
                  onClick={onToggleYouTubeRef}
                  title={t.videoRef}
                >
                  <Video size={13} />
                </button>
              )}
              <button type="button" className="hud-pill compact-pill" onClick={onToggleFullscreen} title="Fullscreen">
                <span>⛶</span>
              </button>
              <button type="button" className="hud-pill compact-pill" onClick={onOpenTutorial} title={t.ui.tutBtn}>
                <span>?</span>
              </button>
            </>
          )}

          <button
            type="button"
            className={`hud-pill compact-pill ${proViewMode ? 'active' : ''}`}
            onClick={onToggleProView}
            title="Pro View"
          >
            <Eye size={13} />
          </button>

          <button type="button" className="hud-pill danger compact-pill" onClick={onExitDive} title={t.ui.endDiveBtn}>
            <LogOut size={14} />
          </button>
        </div>
      </div>

      {/* Contextual Slim Alert Strip (only shown when active) */}
      <div className="compact-alert-stack">
        {currentChallenge.status === 'active' && (
          <div className="challenge-strip">
            <Waves size={12} />
            <span>
              {currentChallenge.level === 'washing-machine' ? '🌀' : '🌊'} {Math.floor(currentChallenge.neutralSecondsHeld)}/{currentChallenge.targetSeconds}s (+{currentChallenge.rewardPoints})
            </span>
          </div>
        )}
        {physics.lowVisibilityActive && (
          <div className="low-vis-strip">
            <Flashlight size={12} />
            <span>請開手電筒！</span>
          </div>
        )}
        {physics.ascentRateAlert && (
          <div className="low-vis-strip" style={{ background: 'rgba(220, 38, 38, 0.85)', borderColor: '#fca5a5' }}>
            <span>⚠️ 上升過快！</span>
          </div>
        )}
        {physics.po2Warning && (
          <div className="low-vis-strip" style={{ background: 'rgba(217, 119, 6, 0.88)', borderColor: '#fde68a' }}>
            <span>⚠️ PO₂ {physics.po2Bar.toFixed(2)}</span>
          </div>
        )}
        {equalizeNeeded && (
          <button
            type="button"
            onClick={onEqualize}
            style={{
              padding: '4px 10px',
              borderRadius: 999,
              border: '1.5px solid #fde047',
              background: 'rgba(234, 179, 8, 0.92)',
              color: '#0f172a',
              fontWeight: 800,
              fontSize: '0.74rem',
              cursor: 'pointer',
              pointerEvents: 'auto',
            }}
          >
            👂 平衡耳壓 +20
          </button>
        )}
        {!proViewMode && buddyDistanceM < 8.5 && (
          <button
            type="button"
            onClick={onBuddyOk}
            style={{
              padding: '3px 8px',
              borderRadius: 999,
              border: '1px solid rgba(52,211,153,0.6)',
              background: 'rgba(6,78,59,0.8)',
              color: '#a7f3d0',
              fontSize: '0.7rem',
              fontWeight: 700,
              cursor: 'pointer',
              pointerEvents: 'auto',
            }}
          >
            👌 OK ({buddyDistanceM.toFixed(0)}m)
          </button>
        )}
        {multiplayer.status === 'connected' && (
          <button
            type="button"
            onClick={onLeaveRoom}
            style={{
              padding: '3px 8px',
              borderRadius: 999,
              border: '1px solid rgba(56,189,248,0.6)',
              background: 'rgba(8,47,73,0.85)',
              color: '#bae6fd',
              fontSize: '0.7rem',
              fontWeight: 700,
              cursor: 'pointer',
              pointerEvents: 'auto',
            }}
          >
            👥 {multiplayer.roomCode} ({multiplayer.peers.length + 1}) ✕
          </button>
        )}
        {gameMode === 'instructor' && (
          <div style={{ pointerEvents: 'auto', background: 'rgba(3,19,32,0.82)', padding: '3px 8px', borderRadius: 10, display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.7rem', color: '#fde68a' }}>
            <span>🎓 {physics.depthM.toFixed(1)}m</span>
            <input
              type="range"
              min={1}
              max={40}
              step={0.5}
              value={physics.depthM}
              onChange={(e) => onInstructorDepthChange(Number(e.target.value))}
              style={{ width: 90, accentColor: '#38bdf8' }}
            />
          </div>
        )}
      </div>
    </div>
  );
};
