import React, { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  BookOpen,
  Camera,
  Clock,
  Compass,
  Eye,
  EyeOff,
  Flashlight,
  LogOut,
  Smartphone,
  Thermometer,
  Trophy,
  Video,
  Waves,
} from 'lucide-react';
import { CurrentChallengeState, DiveSite, EntryMethod, GameMode, PhotoFilterMode, PhysicsState } from '../types/dive';
import { DiveMission } from '../engine/diveMissions';
import { MultiplayerSnapshot } from '../engine/multiplayerRoom';
import { formatDirectionLabel } from '../engine/environmentEngine';
import { computePressureGroup } from '../engine/buoyancyPhysics';
import { Translations, getExtraUiForT } from '../i18n/translations';
import { GEAR_SHOP_CATALOG } from '../engine/progressionStore';
import {
  UnitSystem,
  formatAscentRate,
  formatDepth,
  formatPressureFull,
  formatPressureShort,
  formatTemp,
} from '../engine/diveUnits';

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
  photoCount?: number;
  onOpenPhotoGallery?: () => void;
  gyroEnabled: boolean;
  arCameraEnabled?: boolean;
  showYouTubeRef: boolean;
  qualityMode: 'high' | 'eco';
  proViewMode: boolean;
  cleanPhotoMode?: boolean;
  unitSystem?: UnitSystem;
  onToggleUnitSystem?: () => void;
  gameMode: GameMode;
  photoFilter: PhotoFilterMode;
  buddyDistanceM: number;
  equalizeNeeded: boolean;
  equalizeUrgent?: boolean;
  thermalWarning?: 'ok' | 'cold' | 'hot';
  trimLost?: boolean;
  drysuitLegGasHigh?: boolean;
  onRestoreTrim?: () => void;
  onBuddySignal?: (signal: 'ok' | 'half-air' | 'look' | 'problem') => void;
  onPadiSkillExam?: () => void;
  lunarPhaseLabel?: string;
  bountyTargetName?: string;
  colorblindMode?: boolean;
  missions: DiveMission[];
  padiExamDone?: boolean;
  equippedGear?: string[];
  multiplayer: MultiplayerSnapshot;
  onLeaveRoom: () => void;
  onToggleGyro: () => void;
  onToggleArCamera?: () => void;
  onToggleYouTubeRef: () => void;
  onToggleQuality: () => void;
  onToggleProView: () => void;
  onToggleCleanPhoto?: () => void;
  onCyclePhotoFilter: () => void;
  onToggleFullscreen: () => void;
  onInstructorDepthChange: (depthM: number) => void;
  onInstructorNeutralHover?: () => void;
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
  photoCount = 0,
  onOpenPhotoGallery,
  gyroEnabled,
  arCameraEnabled = false,
  showYouTubeRef,
  qualityMode,
  proViewMode,
  cleanPhotoMode = false,
  unitSystem = 'metric',
  onToggleUnitSystem,
  gameMode,
  photoFilter,
  buddyDistanceM,
  equalizeNeeded,
  equalizeUrgent = false,
  thermalWarning = 'ok',
  trimLost = false,
  drysuitLegGasHigh = false,
  onRestoreTrim,
  onBuddySignal,
  onPadiSkillExam,
  lunarPhaseLabel,
  bountyTargetName,
  colorblindMode = false,
  missions: _missions,
  padiExamDone = false,
  equippedGear = [],
  multiplayer,
  onLeaveRoom,
  onToggleGyro,
  onToggleArCamera,
  onToggleYouTubeRef,
  onToggleQuality,
  onToggleProView,
  onToggleCleanPhoto,
  onCyclePhotoFilter,
  onToggleFullscreen,
  onInstructorDepthChange,
  onInstructorNeutralHover,
  onEqualize,
  onBuddyOk,
  onOpenLog,
  onToggleChart,
  onOpenTutorial,
  onExitDive,
}) => {
  const [briefOpen, setBriefOpen] = useState(false);
  const [signalsOpen, setSignalsOpen] = useState(false);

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
  const ndlLow = physics.ndlMinutes < 6;
  const actionsDragRef = React.useRef<{ active: boolean; startX: number; scrollLeft: number; moved: boolean }>({
    active: false,
    startX: 0,
    scrollLeft: 0,
    moved: false,
  });
  const criticalAlert = tankLow || physics.ascentRateAlert || ndlLow;
  const anchorZ = _entryMethod === 'shore' ? 22 : 0;
  const anchorBearingDeg =
    ((Math.atan2(-physics.posX, physics.posZ - anchorZ) * 180) / Math.PI + 360) % 360;
  const anchorDistM = Math.round(Math.hypot(physics.posX, physics.posZ - anchorZ));
  const nitrogenPct = Math.min(100, (physics.nitrogenMinutes / 35) * 100);
  const nitrogenColor =
    nitrogenPct < 45 ? '#34d399' : nitrogenPct < 78 ? '#f59e0b' : '#ef4444';

  const gaugePercent = Math.max(
    0,
    Math.min(100, 50 + (physics.netBuoyancyKg / 5) * 50)
  );

  if (cleanPhotoMode && onToggleCleanPhoto) {
    return (
      <div
        className="dive-hud compact-hud-root"
        style={{ pointerEvents: 'none', justifyContent: 'flex-end', alignItems: 'flex-start' }}
      >
        <div style={{ position: 'fixed', top: 10, right: 10, pointerEvents: 'auto', display: 'flex', gap: 6, zIndex: 35 }}>
          <button
            type="button"
            className="hud-pill active compact-pill"
            style={{ background: 'rgba(2, 16, 28, 0.62)', backdropFilter: 'blur(6px)' }}
            onClick={onToggleCleanPhoto}
            title={getExtraUiForT(t).cleanPhotoExitBtn}
          >
            <Eye size={13} />
            <span>{getExtraUiForT(t).cleanPhotoExitBtn}</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className={`dive-hud compact-hud-root ${colorblindMode ? 'colorblind-mode' : ''} ${physics.isNightDive ? 'night-vision-hud' : ''}`}>
      {/* Unified Compact Graphical Top Bar */}
      <div className="compact-hud-bar" style={proViewMode ? { opacity: 0.62, transition: 'opacity 0.2s' } : undefined}>
        {/* Left: Compass + Core Dive Metrics (Graphical, minimal text) */}
        <div className="compact-hud-metrics">
          {/* Rotating SVG Dive Compass with Current + Anchor Waypoint */}
          <div
            className="compact-compass"
            title={`Compass ${normalizedHeading}° ${formatDirectionLabel(headingDeg)} · Anchor ${Math.round(anchorBearingDeg)}° (${anchorDistM}m)`}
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
                <circle
                  cx={18 + Math.sin((anchorBearingDeg * Math.PI) / 180) * 12}
                  cy={18 - Math.cos((anchorBearingDeg * Math.PI) / 180) * 12}
                  r="2.2"
                  fill="#facc15"
                />
              </g>
            </svg>
            <span className="compact-compass-deg">{normalizedHeading}°</span>
          </div>

          {/* Depth + Arc Gauge */}
          <div className={`compact-chip ${physics.ascentRateAlert ? 'alert alert-pulse' : ''}`} title={`Depth ${formatDepth(physics.depthM, unitSystem)} / Max ${formatDepth(maxAllowedDepthM, unitSystem)} · NDL ${Math.round(physics.ndlMinutes)}m`}>
            <svg width="18" height="18" viewBox="0 0 20 20">
              <circle cx="10" cy="10" r="7.5" fill="none" stroke="rgba(148,163,184,0.25)" strokeWidth="2.6" />
              <circle
                cx="10"
                cy="10"
                r="7.5"
                fill="none"
                stroke={physics.depthM >= maxAllowedDepthM * 0.9 ? '#f59e0b' : '#38bdf8'}
                strokeWidth="2.6"
                strokeDasharray={`${Math.min(47, (physics.depthM / Math.max(1, maxAllowedDepthM)) * 47)} 47`}
                transform="rotate(-90 10 10)"
              />
            </svg>
            <strong>{formatDepth(physics.depthM, unitSystem)}</strong>
          </div>

          {/* Real-Time Dive Timer + 3-Color Tissue Nitrogen Bar */}
          <div className={`compact-chip ${ndlLow ? 'alert alert-pulse' : ''}`} title={`Dive Time · N₂ ${physics.nitrogenMinutes.toFixed(1)}m (PG ${pressureGroup})`}>
            <Clock size={12} color="#7dd3fc" />
            <div style={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
              <strong style={{ fontVariantNumeric: 'tabular-nums', lineHeight: 1 }}>{diveTimeStr}</strong>
              <div className="mini-bar-track" style={{ width: 32, height: 3 }}>
                <div className="mini-bar-fill" style={{ width: `${nitrogenPct}%`, background: nitrogenColor }} />
              </div>
            </div>
          </div>

          {/* NDL (No-Decompression Limit) Chip */}
          <div
            className={`compact-chip ${ndlLow ? 'alert alert-pulse' : ''}`}
            title={`No-Decompression Limit: ${Math.round(physics.ndlMinutes)} min · PG ${pressureGroup}`}
          >
            <span style={{ fontSize: '0.62rem', fontWeight: 800, color: physics.ndlMinutes <= 0 ? '#fca5a5' : '#7dd3fc' }}>
              NDL
            </span>
            <strong style={{ color: physics.ndlMinutes <= 0 ? '#ef4444' : ndlLow ? '#fde047' : '#e0f2fe' }}>
              {physics.ndlMinutes <= 0 ? 'DECO' : `${Math.round(physics.ndlMinutes)}m`}
            </strong>
          </div>

          {/* Tank Pressure + Arc Gauge */}
          <div
            className={`compact-chip ${criticalAlert && (tankLow || physics.lowAirWarning !== 'none') ? 'alert alert-pulse' : ''}`}
            title={`Tank ${formatPressureFull(physics.tankPressureBar, unitSystem)} · BCD ${physics.bcdAirLiters.toFixed(1)}L`}
          >
            <svg width="18" height="18" viewBox="0 0 20 20">
              <circle cx="10" cy="10" r="7.5" fill="none" stroke="rgba(148,163,184,0.25)" strokeWidth="2.6" />
              <circle
                cx="10"
                cy="10"
                r="7.5"
                fill="none"
                stroke={tankLow ? '#ef4444' : physics.tankPressureBar < 80 ? '#f59e0b' : '#34d399'}
                strokeWidth="2.6"
                strokeDasharray={`${Math.min(47, (physics.tankPressureBar / 200) * 47)} 47`}
                transform="rotate(-90 10 10)"
              />
            </svg>
            <strong>{formatPressureShort(physics.tankPressureBar, unitSystem)}</strong>
          </div>

          {/* Graphical Buoyancy Balance + Vertical Velocity */}
          <div className={`compact-chip buoyancy-${buoyancyClass}`} title={buoyancyLabel}>
            <div className="buoyancy-bar-track compact-gauge">
              <div className="neutral-zone-band" />
              <div className="buoyancy-bar-thumb" style={{ left: `${gaugePercent}%` }} />
            </div>
            <span className="compact-vel" style={{ display: 'inline-flex', alignItems: 'center', gap: 2 }}>
              {physics.verticalVelocityMs < -0.05 ? (
                <>
                  <ArrowUp size={12} color={-physics.verticalVelocityMs * 60 > 9 ? '#ef4444' : -physics.verticalVelocityMs * 60 > 6 ? '#fbbf24' : '#34d399'} />
                  <span style={{ fontSize: '0.64rem', fontWeight: 800, color: -physics.verticalVelocityMs * 60 > 9 ? '#fca5a5' : -physics.verticalVelocityMs * 60 > 6 ? '#fde047' : '#6ee7b7' }}>
                    {formatAscentRate(-physics.verticalVelocityMs * 60, unitSystem)}
                  </span>
                </>
              ) : physics.verticalVelocityMs > 0.05 ? (
                <ArrowDown size={12} color="#fbbf24" />
              ) : (
                <span style={{ color: '#34d399', fontSize: '0.68rem' }}>●</span>
              )}
            </span>
          </div>

          {!proViewMode && (
            <div className="compact-chip hide-xs" title={`Water Temp ${formatTemp(physics.waterTempC, unitSystem)} · Current ${currentDir}`}>
              <Thermometer size={12} color="#7dd3fc" />
              <strong>{formatTemp(physics.waterTempC, unitSystem)}</strong>
            </div>
          )}
        </div>

        {/* Right: Compact Icon Actions (Draggable/Scrollable in Portrait) + Pinned End Dive */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0, maxWidth: '100%' }}>
        <div
          className="compact-hud-actions"
          onPointerDown={(e) => {
            const el = e.currentTarget;
            actionsDragRef.current = { active: true, startX: e.clientX, scrollLeft: el.scrollLeft, moved: false };
          }}
          onPointerMove={(e) => {
            const st = actionsDragRef.current;
            if (!st.active) return;
            const dx = e.clientX - st.startX;
            if (Math.abs(dx) > 4) st.moved = true;
            e.currentTarget.scrollLeft = st.scrollLeft - dx;
          }}
          onPointerUp={() => {
            actionsDragRef.current.active = false;
          }}
          onPointerCancel={() => {
            actionsDragRef.current.active = false;
          }}
        >
          <div className="hud-pill active compact-pill" title={t.ui.totalScoreLabel}>
            <Trophy size={13} color="#fbbf24" />
            <span>{score}</span>
          </div>

          <button type="button" className="hud-pill compact-pill" onClick={onOpenLog} title={t.speciesLogTitle}>
            <BookOpen size={13} />
            <span>{discoveredCount}/{totalSpeciesCount}</span>
          </button>

          {onOpenPhotoGallery && (
            <button
              type="button"
              className={`hud-pill compact-pill ${photoCount > 0 ? 'active' : ''}`}
              onClick={onOpenPhotoGallery}
              title={getExtraUiForT(t).photoGalleryTitle}
            >
              <span>🖼️ {photoCount}</span>
            </button>
          )}

          <button type="button" className="hud-pill compact-pill" onClick={onCyclePhotoFilter} title={photoFilter}>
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
              {onToggleUnitSystem && (
                <button
                  type="button"
                  className={`hud-pill compact-pill ${unitSystem === 'imperial' ? 'active' : ''}`}
                  onClick={onToggleUnitSystem}
                  title={getExtraUiForT(t).unitToggleTitle}
                >
                  <span>{unitSystem === 'imperial' ? 'ft/psi' : 'm/bar'}</span>
                </button>
              )}
              <button
                type="button"
                className={`hud-pill compact-pill ${gyroEnabled ? 'active' : ''}`}
                onClick={onToggleGyro}
                title="Gyro 360°"
              >
                <Smartphone size={13} />
              </button>
              {onToggleArCamera && (
                <button
                  type="button"
                  className={`hud-pill compact-pill ${arCameraEnabled ? 'active' : ''}`}
                  onClick={onToggleArCamera}
                  title={getExtraUiForT(t).arHudBtn}
                >
                  <Camera size={13} />
                  <span>AR</span>
                </button>
              )}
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
          <button type="button" className="hud-pill compact-pill" onClick={() => setBriefOpen((v) => !v)} title={getExtraUiForT(t).briefingTitle}>
            <span>📋</span>
          </button>
          {onBuddySignal && (
            <button
              type="button"
              className={`hud-pill compact-pill ${signalsOpen ? 'active' : ''}`}
              onClick={() => setSignalsOpen((v) => !v)}
              title={getExtraUiForT(t).signalsBtnTitle}
            >
              <span>🖐️</span>
            </button>
          )}
          <button type="button" className="hud-pill compact-pill" onClick={onOpenTutorial} title={t.ui.tutBtn}>
            <span>?</span>
          </button>
          {onPadiSkillExam && (
            <button
              type="button"
              className={`hud-pill compact-pill ${padiExamDone ? 'active' : ''}`}
              style={padiExamDone ? { opacity: 0.65 } : undefined}
              onClick={onPadiSkillExam}
              title={getExtraUiForT(t).padiSkillTitle}
            >
              <span>{padiExamDone ? getExtraUiForT(t).padiSkillDone : getExtraUiForT(t).padiSkillTodo}</span>
            </button>
          )}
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
          {onToggleCleanPhoto && (
            <button
              type="button"
              className="hud-pill compact-pill"
              onClick={onToggleCleanPhoto}
              title={getExtraUiForT(t).cleanPhotoBtn}
            >
              <EyeOff size={13} />
            </button>
          )}
        </div>
          <button
            type="button"
            className="hud-pill danger compact-pill"
            style={{ flexShrink: 0 }}
            onClick={onExitDive}
            title={t.ui.endDiveBtn}
          >
            <LogOut size={14} />
          </button>
        </div>
      </div>

      {/* TOP-RIGHT PASSIVE STATUS DOCK (Lunar, Bounty, Challenge, Buddy Signals, Room, Instructor) */}
      <div className="hud-passive-dock">
        {signalsOpen && onBuddySignal && (
          <div style={{ pointerEvents: 'auto', display: 'flex', gap: 4, flexWrap: 'wrap', justifyContent: 'flex-end', maxWidth: 280, padding: '6px 8px', borderRadius: 12, background: 'rgba(2, 16, 28, 0.92)', border: '1px solid rgba(56, 189, 248, 0.45)' }}>
            {(
              [
                { key: 'ok', label: getExtraUiForT(t).sigOk },
                { key: 'half-air', label: getExtraUiForT(t).sigUp },
                { key: 'problem', label: getExtraUiForT(t).sigProblem },
                { key: 'look', label: getExtraUiForT(t).sigLook },
              ] as const
            ).map((sig) => (
              <button
                key={sig.key}
                type="button"
                onClick={() => {
                  onBuddySignal(sig.key);
                  setSignalsOpen(false);
                }}
                style={{
                  padding: '4px 8px',
                  borderRadius: 999,
                  border: '1px solid rgba(56, 189, 248, 0.5)',
                  background: 'rgba(14, 116, 144, 0.4)',
                  color: '#e0f2fe',
                  fontSize: '0.7rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                {sig.label}
              </button>
            ))}
          </div>
        )}
        {briefOpen && (
          <div style={{ pointerEvents: 'auto', padding: '8px 10px', borderRadius: 12, background: 'rgba(2, 16, 28, 0.92)', border: '1px solid rgba(56, 189, 248, 0.45)', fontSize: '0.72rem', color: '#e0f2fe', maxWidth: 260, lineHeight: 1.45 }}>
            <div style={{ fontWeight: 800, color: '#7dd3fc', marginBottom: 3 }}>📋 {site.name}</div>
            <div>{getExtraUiForT(t).briefMaxDepth}: {maxAllowedDepthM}m · {getExtraUiForT(t).briefVis}: {site.visibilityM}m</div>
            {site.altitudeM ? <div>{getExtraUiForT(t).briefAltitude} {site.altitudeM}m</div> : null}
            <div>MOD: {physics.modDepthM ?? 56.7}m · CNS: {(physics.cnsPercent ?? 0).toFixed(1)}% · PG: {pressureGroup}</div>
            <div>
              {buoyancyLabel}: {physics.netBuoyancyKg >= 0 ? '+' : ''}
              {physics.netBuoyancyKg.toFixed(2)} kg · SAC:{' '}
              {(
                (Math.max(0, 200 - physics.tankPressureBar) * 11.1) /
                (Math.max(0.25, physics.elapsedSeconds / 60) * (1 + physics.depthM / 10))
              ).toFixed(1)}{' '}
              L/min
            </div>
            {physics.distanceTraveledM > 15 && (
              <div>
                {getExtraUiForT(t).briefReturnBearing}: {Math.round(anchorBearingDeg)}° · {getExtraUiForT(t).anchorDistLabel}: {anchorDistM}m
              </div>
            )}
          </div>
        )}
        {(lunarPhaseLabel || bountyTargetName || arCameraEnabled) && (
          <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
            {arCameraEnabled && (
              <span style={{ padding: '2px 7px', borderRadius: 999, background: 'rgba(14,116,144,0.88)', border: '1px solid rgba(56,189,248,0.75)', color: '#e0f2fe', fontSize: '0.66rem', fontWeight: 700 }}>
                📷 {getExtraUiForT(t).arLiveBadge}
              </span>
            )}
            {lunarPhaseLabel && (
              <span style={{ padding: '2px 7px', borderRadius: 999, background: 'rgba(15,23,42,0.72)', border: '1px solid rgba(148,163,184,0.32)', color: '#cbd5e1', fontSize: '0.66rem' }}>
                {lunarPhaseLabel}
              </span>
            )}
            {bountyTargetName && (
              <span style={{ padding: '2px 7px', borderRadius: 999, background: 'rgba(113,63,18,0.75)', border: '1px solid rgba(250,204,21,0.45)', color: '#fef08a', fontSize: '0.66rem' }}>
                📸 {bountyTargetName} (+100)
              </span>
            )}
          </div>
        )}
        {currentChallenge.status === 'active' && (
          <div className="challenge-strip">
            <Waves size={12} />
            <span>
              {currentChallenge.level === 'washing-machine' ? '🌀' : '🌊'} {Math.floor(currentChallenge.neutralSecondsHeld)}/{currentChallenge.targetSeconds}s (+{currentChallenge.rewardPoints})
            </span>
          </div>
        )}
        {!proViewMode && buddyDistanceM < 12.0 && (
          <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap', justifyContent: 'flex-end', pointerEvents: 'auto' }}>
            <button
              type="button"
              onClick={() => (onBuddySignal ? onBuddySignal('ok') : onBuddyOk())}
              style={{
                padding: '3px 7px',
                borderRadius: 999,
                border: '1px solid rgba(52,211,153,0.6)',
                background: 'rgba(6,78,59,0.84)',
                color: '#a7f3d0',
                fontSize: '0.66rem',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              👌 OK ({buddyDistanceM.toFixed(0)}m)
            </button>
            {onBuddySignal && (
              <>
                <button
                  type="button"
                  onClick={() => onBuddySignal('half-air')}
                  style={{ padding: '3px 6px', borderRadius: 999, border: '1px solid rgba(56,189,248,0.5)', background: 'rgba(8,47,73,0.84)', color: '#bae6fd', fontSize: '0.64rem', cursor: 'pointer' }}
                >
                  ⛽
                </button>
                <button
                  type="button"
                  onClick={() => onBuddySignal('look')}
                  style={{ padding: '3px 6px', borderRadius: 999, border: '1px solid rgba(250,204,21,0.55)', background: 'rgba(113,63,18,0.82)', color: '#fef08a', fontSize: '0.64rem', cursor: 'pointer' }}
                >
                  🦈
                </button>
                <button
                  type="button"
                  onClick={() => onBuddySignal('problem')}
                  style={{ padding: '3px 6px', borderRadius: 999, border: '1px solid rgba(248,113,113,0.55)', background: 'rgba(127,29,29,0.82)', color: '#fecaca', fontSize: '0.64rem', cursor: 'pointer' }}
                >
                  ⚠️
                </button>
              </>
            )}
          </div>
        )}
        {equippedGear.length > 0 && (
          <div
            style={{
              padding: '2px 7px',
              borderRadius: 999,
              background: 'rgba(15, 23, 42, 0.76)',
              border: '1px solid rgba(56, 189, 248, 0.36)',
              color: '#7dd3fc',
              fontSize: '0.64rem',
              display: 'flex',
              alignItems: 'center',
              gap: 3,
              maxWidth: '100%',
              overflow: 'hidden',
            }}
            title={`${getExtraUiForT(t).equippedGearTitle} (${equippedGear.length})`}
          >
            <span>🎒</span>
            {equippedGear.slice(0, 6).map((gid) => {
              const g = GEAR_SHOP_CATALOG.find((x) => x.id === gid);
              return g ? <span key={gid}>{g.icon}</span> : null;
            })}
            {equippedGear.length > 6 && <span>+{equippedGear.length - 6}</span>}
          </div>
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
              fontSize: '0.68rem',
              fontWeight: 700,
              cursor: 'pointer',
              pointerEvents: 'auto',
            }}
          >
            👥 {multiplayer.roomCode} ({multiplayer.peers.length + 1}) ✕
          </button>
        )}
        {gameMode === 'instructor' && (
          <div style={{ pointerEvents: 'auto', background: 'rgba(3,19,32,0.85)', padding: '4px 8px', borderRadius: 12, display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.7rem', color: '#fde68a', border: '1px solid rgba(56,189,248,0.35)' }}>
            <span>🎓 {physics.depthM.toFixed(1)}m</span>
            <input
              type="range"
              min={1}
              max={40}
              step={0.5}
              value={physics.depthM}
              onChange={(e) => onInstructorDepthChange(Number(e.target.value))}
              style={{ width: 76, accentColor: '#38bdf8' }}
            />
            {onInstructorNeutralHover && (
              <button
                type="button"
                onClick={onInstructorNeutralHover}
                style={{
                  padding: '2px 7px',
                  borderRadius: 999,
                  border: '1px solid #34d399',
                  background: 'rgba(6, 78, 59, 0.9)',
                  color: '#a7f3d0',
                  fontWeight: 800,
                  fontSize: '0.68rem',
                  cursor: 'pointer',
                }}
              >
                {getExtraUiForT(t).hoverBtn}
              </button>
            )}
          </div>
        )}
      </div>

      {/* BOTTOM-CENTER ACTIONABLE WARNINGS (Leaves center 60% of 3D viewport completely unobstructed) */}
      <div className="compact-alert-stack">
        {physics.ascentRateAlert && (
          <div className="low-vis-strip" style={{ background: 'rgba(220, 38, 38, 0.9)', borderColor: '#fca5a5' }}>
            <span>{getExtraUiForT(t).fastAscent}</span>
          </div>
        )}
        {equalizeNeeded && (
          <button
            type="button"
            onClick={onEqualize}
            className={equalizeUrgent ? 'alert-pulse' : undefined}
            style={{
              padding: equalizeUrgent ? '6px 14px' : '4px 11px',
              borderRadius: 999,
              border: equalizeUrgent ? '2px solid #fca5a5' : '1.5px solid #fde047',
              background: equalizeUrgent ? 'rgba(220, 38, 38, 0.94)' : 'rgba(234, 179, 8, 0.94)',
              color: equalizeUrgent ? '#ffffff' : '#0f172a',
              fontWeight: 900,
              fontSize: equalizeUrgent ? '0.84rem' : '0.74rem',
              cursor: 'pointer',
              pointerEvents: 'auto',
              boxShadow: equalizeUrgent ? '0 0 18px rgba(239, 68, 68, 0.75)' : undefined,
            }}
          >
            {equalizeUrgent ? `⚠️ ${getExtraUiForT(t).equalizeBtn} !!` : getExtraUiForT(t).equalizeBtn}
          </button>
        )}
        {physics.po2Warning && (
          <div className="low-vis-strip" style={{ background: 'rgba(217, 119, 6, 0.9)', borderColor: '#fde68a' }}>
            <span>⚠️ PO₂ {physics.po2Bar.toFixed(2)}</span>
          </div>
        )}
        {physics.lowVisibilityActive && (
          <div className="low-vis-strip">
            <Flashlight size={12} />
            <span>{getExtraUiForT(t).turnOnLight}</span>
          </div>
        )}
        {thermalWarning !== 'ok' && (
          <div
            className="low-vis-strip alert-pulse"
            style={{
              background: thermalWarning === 'cold' ? 'rgba(30, 64, 175, 0.92)' : 'rgba(194, 65, 12, 0.92)',
              borderColor: thermalWarning === 'cold' ? '#93c5fd' : '#fdba74',
              fontWeight: 800,
            }}
          >
            <Thermometer size={12} />
            <span>
              {thermalWarning === 'cold'
                ? getExtraUiForT(t).thermalColdWarn
                : getExtraUiForT(t).thermalHotWarn}
            </span>
          </div>
        )}
        {(trimLost || drysuitLegGasHigh) && onRestoreTrim && (
          <button
            type="button"
            onClick={onRestoreTrim}
            className="alert-pulse"
            style={{
              padding: '5px 12px',
              borderRadius: 999,
              border: '1.5px solid #fde047',
              background: drysuitLegGasHigh ? 'rgba(220, 38, 38, 0.94)' : 'rgba(234, 179, 8, 0.94)',
              color: drysuitLegGasHigh ? '#ffffff' : '#0f172a',
              fontWeight: 900,
              fontSize: '0.74rem',
              cursor: 'pointer',
              pointerEvents: 'auto',
            }}
          >
            {drysuitLegGasHigh
              ? getExtraUiForT(t).drysuitGasAlert
              : getExtraUiForT(t).trimLostAlert}
          </button>
        )}
      </div>
    </div>
  );
};
