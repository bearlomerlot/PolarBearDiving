import React, { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  BookOpen,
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
import { Translations, getExtraUiForT, getLangForT } from '../i18n/translations';
import { HAND_SIGNALS, HAND_SIGNAL_UI, HandSignalId } from '../i18n/handSignalsI18n';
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
  showYouTubeRef: boolean;
  qualityMode: 'high' | 'eco';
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
  sandKickWarning?: boolean;
  onRestoreTrim?: () => void;
  onBuddySignal?: (signal: HandSignalId) => void;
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
  onToggleYouTubeRef: () => void;
  onToggleQuality: () => void;
  onToggleCleanPhoto?: () => void;
  onCyclePhotoFilter: () => void;
  onToggleFullscreen: () => void;
  onInstructorDepthChange: (depthM: number) => void;
  onInstructorNeutralHover?: () => void;
  onEqualize: () => void;
  onBuddyOk: () => void;
  onTriggerMaskDrill?: (kind: 'fog' | 'flood') => void;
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
  showYouTubeRef,
  qualityMode,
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
  sandKickWarning = false,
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
  onToggleYouTubeRef,
  onToggleQuality,
  onToggleCleanPhoto,
  onCyclePhotoFilter,
  onToggleFullscreen,
  onInstructorDepthChange,
  onInstructorNeutralHover,
  onEqualize,
  onBuddyOk,
  onTriggerMaskDrill,
  onOpenLog,
  onToggleChart,
  onOpenTutorial,
  onExitDive,
}) => {
  const [briefOpen, setBriefOpen] = useState(false);
  const [signalsOpen, setSignalsOpen] = useState(false);
  const [activeSignalGuide, setActiveSignalGuide] = useState<HandSignalId | null>(null);
  const [signalImgFailed, setSignalImgFailed] = useState<Record<string, boolean>>({});
  const hudLang = getLangForT(t);
  const sigUi = HAND_SIGNAL_UI[hudLang];

  const renderHandSignalSvg = (id: HandSignalId) => {
    const stroke = '#e0f2fe';
    const fill = '#38bdf8';
    const warn = '#fbbf24';
    const danger = '#f87171';
    const okCol = '#34d399';
    return (
      <svg viewBox="0 0 180 120" width="100%" height="145" style={{ display: 'block' }}>
        <rect width="180" height="120" rx="10" fill="rgba(4, 24, 43, 0.92)" />
        {id === 'ok' && (
          <g transform="translate(90 62)">
            <circle cx="-12" cy="8" r="18" fill="none" stroke={okCol} strokeWidth="7" />
            <line x1="2" y1="-4" x2="10" y2="-42" stroke={stroke} strokeWidth="8" strokeLinecap="round" />
            <line x1="16" y1="0" x2="32" y2="-32" stroke={stroke} strokeWidth="7" strokeLinecap="round" />
            <line x1="24" y1="12" x2="42" y2="-10" stroke={stroke} strokeWidth="6" strokeLinecap="round" />
            <text x="0" y="48" textAnchor="middle" fill={okCol} fontSize="13" fontWeight="800">OK</text>
          </g>
        )}
        {id === 'up' && (
          <g transform="translate(90 64)">
            <rect x="-20" y="-2" width="40" height="32" rx="10" fill={fill} fillOpacity="0.3" stroke={stroke} strokeWidth="4" />
            <line x1="-6" y1="0" x2="-6" y2="-38" stroke={okCol} strokeWidth="12" strokeLinecap="round" />
            <polygon points="-6,-50 -16,-36 4,-36" fill={okCol} />
            <text x="0" y="46" textAnchor="middle" fill={okCol} fontSize="12" fontWeight="800">UP</text>
          </g>
        )}
        {id === 'down' && (
          <g transform="translate(90 56)">
            <rect x="-20" y="-30" width="40" height="32" rx="10" fill={fill} fillOpacity="0.3" stroke={stroke} strokeWidth="4" />
            <line x1="-6" y1="0" x2="-6" y2="38" stroke={fill} strokeWidth="12" strokeLinecap="round" />
            <polygon points="-6,50 -16,36 4,36" fill={fill} />
            <text x="0" y="-38" textAnchor="middle" fill={fill} fontSize="12" fontWeight="800">DOWN</text>
          </g>
        )}
        {id === 'air-check' && (
          <g transform="translate(90 60)">
            <rect x="-48" y="4" width="96" height="14" rx="7" fill={fill} fillOpacity="0.32" stroke={stroke} strokeWidth="3.5" />
            <line x1="-8" y1="-34" x2="-8" y2="-2" stroke={warn} strokeWidth="9" strokeLinecap="round" />
            <line x1="8" y1="-34" x2="8" y2="-2" stroke={warn} strokeWidth="9" strokeLinecap="round" />
            <text x="0" y="42" textAnchor="middle" fill={warn} fontSize="12" fontWeight="800">AIR ?</text>
          </g>
        )}
        {id === 'half-air' && (
          <g transform="translate(90 58)">
            <rect x="-54" y="-24" width="108" height="16" rx="8" fill={warn} fillOpacity="0.28" stroke={warn} strokeWidth="4" />
            <rect x="-9" y="-8" width="18" height="50" rx="8" fill={fill} fillOpacity="0.35" stroke={stroke} strokeWidth="4" />
            <text x="0" y="-34" textAnchor="middle" fill={warn} fontSize="13" fontWeight="800">T · 100 BAR / 1500 PSI</text>
          </g>
        )}
        {id === 'low-air' && (
          <g transform="translate(90 60)">
            <ellipse cx="0" cy="4" rx="44" ry="38" fill="none" stroke="rgba(148,163,184,0.45)" strokeWidth="3" strokeDasharray="6 4" />
            <rect x="-20" y="-14" width="40" height="34" rx="12" fill={danger} fillOpacity="0.35" stroke={danger} strokeWidth="4" />
            <line x1="-10" y1="-12" x2="-10" y2="10" stroke={stroke} strokeWidth="3" />
            <line x1="0" y1="-12" x2="0" y2="10" stroke={stroke} strokeWidth="3" />
            <line x1="10" y1="-12" x2="10" y2="10" stroke={stroke} strokeWidth="3" />
            <text x="0" y="46" textAnchor="middle" fill={danger} fontSize="12" fontWeight="800">50 BAR / 700 PSI</text>
          </g>
        )}
        {id === 'problem' && (
          <g transform="translate(90 60)">
            <rect x="-36" y="-8" width="72" height="16" rx="8" fill={warn} fillOpacity="0.32" stroke={warn} strokeWidth="4" />
            <path d="M-54,-20 Q-62,0 -54,20" fill="none" stroke={warn} strokeWidth="4" strokeLinecap="round" />
            <path d="M54,-20 Q62,0 54,20" fill="none" stroke={warn} strokeWidth="4" strokeLinecap="round" />
            <text x="0" y="42" textAnchor="middle" fill={warn} fontSize="12" fontWeight="800">PROBLEM</text>
          </g>
        )}
        {id === 'look' && (
          <g transform="translate(90 60)">
            <circle cx="-36" cy="-12" r="9" fill="none" stroke={fill} strokeWidth="3.5" />
            <circle cx="-12" cy="-12" r="9" fill="none" stroke={fill} strokeWidth="3.5" />
            <line x1="-2" y1="12" x2="44" y2="12" stroke={okCol} strokeWidth="9" strokeLinecap="round" />
            <polygon points="56,12 40,2 40,22" fill={okCol} />
            <text x="0" y="42" textAnchor="middle" fill={okCol} fontSize="12" fontWeight="800">LOOK</text>
          </g>
        )}
      </svg>
    );
  };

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
      <div className="compact-hud-bar">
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

          <div className="compact-chip hide-xs" title={`Water Temp ${formatTemp(physics.waterTempC, unitSystem)} · Current ${currentDir}`}>
            <Thermometer size={12} color="#7dd3fc" />
            <strong>{formatTemp(physics.waterTempC, unitSystem)}</strong>
          </div>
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

          {onTriggerMaskDrill && (
            <button
              type="button"
              className="hud-pill compact-pill"
              onClick={() => onTriggerMaskDrill(Math.random() < 0.5 ? 'fog' : 'flood')}
              title="Mask Clearing Drill"
            >
              <span>🥽</span>
            </button>
          )}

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
          <div style={{ pointerEvents: 'auto', display: 'flex', gap: 4, flexWrap: 'wrap', justifyContent: 'flex-end', maxWidth: 300, padding: '6px 8px', borderRadius: 12, background: 'rgba(2, 16, 28, 0.94)', border: '1px solid rgba(56, 189, 248, 0.45)' }}>
            {HAND_SIGNALS.map((sig) => (
              <button
                key={sig.id}
                type="button"
                onClick={() => {
                  onBuddySignal(sig.id);
                  setActiveSignalGuide(sig.id);
                  setSignalsOpen(false);
                }}
                style={{
                  padding: '4px 8px',
                  borderRadius: 999,
                  border: sig.isAirSignal
                    ? '1px solid rgba(250, 204, 21, 0.65)'
                    : '1px solid rgba(56, 189, 248, 0.5)',
                  background: sig.isAirSignal
                    ? 'rgba(113, 63, 18, 0.58)'
                    : 'rgba(14, 116, 144, 0.4)',
                  color: sig.isAirSignal ? '#fef08a' : '#e0f2fe',
                  fontSize: '0.7rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                {sig.copy[hudLang].label}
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
        {(lunarPhaseLabel || bountyTargetName) && (
          <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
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
        {buddyDistanceM < 12.0 && (
          <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap', justifyContent: 'flex-end', pointerEvents: 'auto' }}>
            <button
              type="button"
              onClick={() => {
                if (onBuddySignal) onBuddySignal('ok');
                else onBuddyOk();
                setActiveSignalGuide('ok');
              }}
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
              OK ({buddyDistanceM.toFixed(0)}m)
            </button>
            {onBuddySignal && (
              <>
                <button
                  type="button"
                  title={HAND_SIGNALS[1].copy[hudLang].title}
                  onClick={() => {
                    onBuddySignal('air-check');
                    setActiveSignalGuide('air-check');
                  }}
                  style={{ padding: '3px 6px', borderRadius: 999, border: '1px solid rgba(250,204,21,0.55)', background: 'rgba(113,63,18,0.82)', color: '#fef08a', fontSize: '0.64rem', cursor: 'pointer' }}
                >
                  ⛽
                </button>
                <button
                  type="button"
                  title={HAND_SIGNALS[2].copy[hudLang].title}
                  onClick={() => {
                    onBuddySignal('half-air');
                    setActiveSignalGuide('half-air');
                  }}
                  style={{ padding: '3px 6px', borderRadius: 999, border: '1px solid rgba(56,189,248,0.5)', background: 'rgba(8,47,73,0.84)', color: '#bae6fd', fontSize: '0.64rem', cursor: 'pointer' }}
                >
                  ✋
                </button>
                <button
                  type="button"
                  title={HAND_SIGNALS[3].copy[hudLang].title}
                  onClick={() => {
                    onBuddySignal('low-air');
                    setActiveSignalGuide('low-air');
                  }}
                  style={{ padding: '3px 6px', borderRadius: 999, border: '1px solid rgba(248,113,113,0.55)', background: 'rgba(127,29,29,0.82)', color: '#fecaca', fontSize: '0.64rem', cursor: 'pointer' }}
                >
                  ✊
                </button>
                <button
                  type="button"
                  title={HAND_SIGNALS[7].copy[hudLang].title}
                  onClick={() => {
                    onBuddySignal('look');
                    setActiveSignalGuide('look');
                  }}
                  style={{ padding: '3px 6px', borderRadius: 999, border: '1px solid rgba(52,211,153,0.55)', background: 'rgba(6,78,59,0.82)', color: '#a7f3d0', fontSize: '0.64rem', cursor: 'pointer' }}
                >
                  🦈
                </button>
                <button
                  type="button"
                  title={HAND_SIGNALS[6].copy[hudLang].title}
                  onClick={() => {
                    onBuddySignal('problem');
                    setActiveSignalGuide('problem');
                  }}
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
        {sandKickWarning && (
          <div className="low-vis-strip alert-pulse" style={{ background: 'rgba(180, 83, 9, 0.94)', borderColor: '#fde68a', fontWeight: 800 }}>
            <span>{getExtraUiForT(t).sandKickWarnBanner}</span>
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

      {/* PADI HAND SIGNAL VISUAL TEACHING POP-UP CARD */}
      {activeSignalGuide && (() => {
        const sig = HAND_SIGNALS.find((s) => s.id === activeSignalGuide) || HAND_SIGNALS[0];
        const info = sig.copy[hudLang];
        const showPhoto = Boolean(sig.photoUrl && !signalImgFailed[sig.id]);
        const airBarColor = tankLow ? '#ef4444' : physics.tankPressureBar < 105 ? '#fbbf24' : '#34d399';
        return (
          <div
            style={{
              position: 'fixed',
              left: '50%',
              bottom: 108,
              transform: 'translateX(-50%)',
              zIndex: 85,
              width: 'min(360px, 92vw)',
              pointerEvents: 'auto',
              background: 'linear-gradient(160deg, rgba(7, 25, 45, 0.97), rgba(3, 16, 31, 0.97))',
              border: sig.isAirSignal ? '1.5px solid rgba(250, 204, 21, 0.65)' : '1.5px solid rgba(56, 189, 248, 0.55)',
              borderRadius: 16,
              padding: 12,
              boxShadow: '0 16px 40px rgba(0, 0, 0, 0.6)',
              color: '#e0f2fe',
              display: 'flex',
              flexDirection: 'column',
              gap: 8,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
              <span style={{ fontSize: '0.72rem', fontWeight: 800, color: sig.isAirSignal ? '#fde047' : '#7dd3fc' }}>
                {sigUi.cardHeader}
              </span>
              <button
                type="button"
                aria-label={sigUi.closeLabel}
                onClick={() => setActiveSignalGuide(null)}
                style={{
                  border: '1px solid rgba(148,163,184,0.35)',
                  background: 'rgba(15,23,42,0.8)',
                  color: '#e2e8f0',
                  borderRadius: 8,
                  padding: '2px 8px',
                  fontSize: '0.74rem',
                  cursor: 'pointer',
                }}
              >
                ✕
              </button>
            </div>

            <div
              style={{
                width: '100%',
                borderRadius: 10,
                overflow: 'hidden',
                background: showPhoto ? '#f1f5f9' : 'rgba(4, 24, 43, 0.92)',
                border: '1px solid rgba(56, 189, 248, 0.3)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                maxHeight: 190,
              }}
            >
              {showPhoto ? (
                <img
                  src={sig.photoUrl}
                  alt={info.title}
                  onError={() =>
                    setSignalImgFailed((prev) => ({ ...prev, [sig.id]: true }))
                  }
                  style={{ width: '100%', maxHeight: 186, objectFit: 'contain', display: 'block' }}
                />
              ) : (
                renderHandSignalSvg(sig.id)
              )}
            </div>

            <div style={{ fontSize: '0.92rem', fontWeight: 800, color: '#ffffff' }}>
              {sig.icon} {info.title}
            </div>
            <div style={{ fontSize: '0.74rem', lineHeight: 1.4, color: '#bae6fd' }}>
              <strong>{sigUi.howToLabel}: </strong>{info.gestureHowTo}
            </div>
            <div style={{ fontSize: '0.74rem', lineHeight: 1.4, color: '#cbd5e1' }}>
              <strong>{sigUi.meaningLabel}: </strong>{info.meaning}
            </div>

            {sig.isAirSignal && (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '5px 9px',
                  borderRadius: 8,
                  background: 'rgba(15, 23, 42, 0.85)',
                  border: `1px solid ${airBarColor}88`,
                  fontSize: '0.76rem',
                }}
              >
                <span style={{ color: '#cbd5e1' }}>{sigUi.liveTankLabel}</span>
                <strong style={{ color: airBarColor }}>
                  {formatPressureFull(physics.tankPressureBar, unitSystem)}
                </strong>
              </div>
            )}

            <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap', paddingTop: 4, borderTop: '1px solid rgba(148,163,184,0.2)' }}>
              {HAND_SIGNALS.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setActiveSignalGuide(tab.id);
                    onBuddySignal?.(tab.id);
                  }}
                  style={{
                    padding: '3px 7px',
                    borderRadius: 999,
                    fontSize: '0.68rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                    border: activeSignalGuide === tab.id ? '1px solid #38bdf8' : '1px solid rgba(148,163,184,0.3)',
                    background: activeSignalGuide === tab.id ? 'rgba(2, 132, 199, 0.55)' : 'rgba(15, 23, 42, 0.7)',
                    color: activeSignalGuide === tab.id ? '#ffffff' : '#cbd5e1',
                  }}
                >
                  {tab.icon}
                </button>
              ))}
            </div>
          </div>
        );
      })()}
    </div>
  );
};
