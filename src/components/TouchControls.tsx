import React, { useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Camera,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Flashlight,
  Wind,
} from 'lucide-react';
import { ControlInputs, FlashlightMode } from '../types/dive';
import { GpsPedometerSnapshot } from '../engine/gpsPedometerEngine';
import { audioHaptics } from '../engine/audioHaptics';
import { Translations, getExtraUiForT } from '../i18n/translations';

interface TouchControlsProps {
  t: Translations;
  controls: ControlInputs;
  isDrysuit: boolean;
  bcdFillRatio: number;
  gpsModeEnabled: boolean;
  gpsSnapshot: GpsPedometerSnapshot;
  onToggleGpsMode: () => void;
  onGpsSimulateStep: (dir: 1 | -1) => void;
  onGpsSimulateTurn: (deltaDeg: number) => void;
  onGpsSimulateAdvance: (meters: number) => void;
  onGpsSetDirection: (dir: 1 | -1) => void;
  photoCount: number;
  proViewMode: boolean;
  flashlightBattery: number;
  dpvBattery: number;
  useJoystick?: boolean;
  thirdPerson?: boolean;
  onToggleThirdPerson?: () => void;
  onTakePhoto: () => void;
  onUpdateControls: (patch: Partial<ControlInputs>) => void;
  trimLost?: boolean;
  drysuitLegGasHigh?: boolean;
  onRestoreTrim?: () => void;
}

export const TouchControls: React.FC<TouchControlsProps> = ({
  t,
  controls,
  isDrysuit,
  bcdFillRatio,
  gpsModeEnabled,
  gpsSnapshot,
  onToggleGpsMode,
  onGpsSimulateStep,
  onGpsSimulateTurn,
  onGpsSimulateAdvance,
  onGpsSetDirection,
  photoCount,
  proViewMode,
  flashlightBattery,
  dpvBattery,
  useJoystick = false,
  thirdPerson = false,
  onToggleThirdPerson,
  onTakePhoto,
  onUpdateControls,
  trimLost = false,
  drysuitLegGasHigh = false,
  onRestoreTrim,
}) => {
  const [shutterFlash, setShutterFlash] = useState(false);
  const [joyKnob, setJoyKnob] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const joyOriginRef = useRef<{ x: number; y: number } | null>(null);
  const bindHold = (
    key:
      | 'bcdInflate'
      | 'bcdDeflate'
      | 'drysuitInflate'
      | 'drysuitDeflate'
      | 'moveForward'
      | 'moveBackward'
      | 'turnLeft'
      | 'turnRight',
    hapticBcd?: boolean
  ) => ({
    onPointerDown: (e: React.PointerEvent) => {
      e.preventDefault();
      e.stopPropagation();
      try {
        (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
      } catch {
        // ignore if unsupported
      }
      onUpdateControls({ [key]: true });
      if (hapticBcd !== undefined) {
        audioHaptics.playBcdHiss(hapticBcd);
      } else {
        audioHaptics.triggerHaptic(10);
      }
    },
    onPointerUp: (e: React.PointerEvent) => {
      e.preventDefault();
      e.stopPropagation();
      try {
        (e.currentTarget as HTMLElement).releasePointerCapture?.(e.pointerId);
      } catch {
        // ignore
      }
      onUpdateControls({ [key]: false });
    },
    onPointerLeave: () => onUpdateControls({ [key]: false }),
    onPointerCancel: () => onUpdateControls({ [key]: false }),
  });

  const cycleFlashlight = (e: React.PointerEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (flashlightBattery <= 0) {
      audioHaptics.triggerHaptic(18);
      onUpdateControls({ flashlightMode: 'off' });
      return;
    }
    const order: FlashlightMode[] = ['off', 'low', 'high'];
    const next = order[(order.indexOf(controls.flashlightMode) + 1) % order.length];
    audioHaptics.playFlashlightClick();
    onUpdateControls({ flashlightMode: next });
  };

  return (
    <>
      {/* Shutter Flash Effect */}
      {shutterFlash && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: '#ffffff',
            opacity: 0.55,
            pointerEvents: 'none',
            zIndex: 60,
          }}
        />
      )}

      {/* TOP-LEFT: Instant Camera Shutter + Underwater Flashlight (with icon-integrated battery) + 3rd-Person Cam */}
      <div
        className="top-left-tools"
        style={proViewMode ? { opacity: 0.48, transition: 'opacity 0.2s' } : undefined}
      >
        <button
          type="button"
          className="touch-btn mini-tool-btn"
          aria-label={t.ui.photoBtn}
          onPointerDown={(e) => {
            e.preventDefault();
            e.stopPropagation();
            audioHaptics.playFlashlightClick();
            setShutterFlash(true);
            window.setTimeout(() => setShutterFlash(false), 90);
            onTakePhoto();
          }}
        >
          <Camera size={18} />
          <span>{photoCount > 0 ? `${photoCount}` : t.ui.photoBtn}</span>
        </button>

        <button
          type="button"
          className={`touch-btn mini-tool-btn torch-btn mode-${controls.flashlightMode} ${flashlightBattery > 0 && flashlightBattery < 0.15 ? 'low-battery-pulse' : ''}`}
          style={flashlightBattery <= 0 ? { opacity: 0.45 } : undefined}
          onPointerDown={cycleFlashlight}
        >
          <Flashlight size={18} />
          <div
            aria-hidden="true"
            style={{
              width: 30,
              height: 4,
              borderRadius: 999,
              background: 'rgba(15, 23, 42, 0.72)',
              border: '1px solid rgba(148, 163, 184, 0.45)',
              overflow: 'hidden',
            }}
          >
            <div
              style={{
                width: `${Math.max(0, Math.min(100, flashlightBattery * 100))}%`,
                height: '100%',
                borderRadius: 999,
                transition: 'width 0.3s linear, background-color 0.3s ease',
                backgroundColor:
                  flashlightBattery > 0.45
                    ? '#38bdf8'
                    : flashlightBattery > 0.18
                      ? '#f59e0b'
                      : '#ef4444',
              }}
            />
          </div>
        </button>

        {onToggleThirdPerson && (
          <button
            type="button"
            className={`touch-btn mini-tool-btn ${thirdPerson ? 'pressed' : ''}`}
            onPointerDown={(e) => {
              e.preventDefault();
              e.stopPropagation();
              audioHaptics.triggerHaptic(10);
              onToggleThirdPerson();
            }}
            title={t.ui.chartViewBtn}
          >
            <span style={{ fontSize: '0.95rem' }}>🎥</span>
            <span style={{ fontSize: '0.6rem' }}>{thirdPerson ? '3P' : '1P'}</span>
          </button>
        )}
      </div>

      <div className="touch-controls-layer" style={proViewMode ? { opacity: 0.36, transition: 'opacity 0.2s' } : undefined}>
        {/* LEFT SIDE: Left-Thumb Up / Down (BCD + / BCD −) */}
        <div className="control-zone left-zone">
          <div className="bcd-meter">
            <div
              className="bcd-meter-fill"
              style={{ height: `${Math.round(bcdFillRatio * 100)}%` }}
            />
          </div>

          <div className="bcd-stack">
            <button
              type="button"
              className={`touch-btn bcd-btn ${controls.bcdInflate ? 'pressed inflate' : ''}`}
              {...bindHold('bcdInflate', true)}
            >
              <ArrowUp size={22} />
              <span>{getExtraUiForT(t).bcdInflateBtn}</span>
            </button>

            <button
              type="button"
              className={`touch-btn bcd-btn ${controls.bcdDeflate ? 'pressed deflate' : ''}`}
              {...bindHold('bcdDeflate', false)}
            >
              <ArrowDown size={22} />
              <span>{getExtraUiForT(t).bcdDeflateBtn}</span>
            </button>

            {isDrysuit && (
              <div className="drysuit-mini-row">
                <button
                  type="button"
                  className={`touch-btn mini-btn ${controls.drysuitInflate ? 'pressed inflate' : ''}`}
                  {...bindHold('drysuitInflate', true)}
                  title={getExtraUiForT(t).drysuitInflateBtn}
                >
                  <Wind size={14} /> <span>{getExtraUiForT(t).drysuitInflateBtn}</span>
                </button>
                <button
                  type="button"
                  className={`touch-btn mini-btn ${controls.drysuitDeflate ? 'pressed deflate' : ''}`}
                  {...bindHold('drysuitDeflate', false)}
                  title={getExtraUiForT(t).drysuitDeflateBtn}
                >
                  <Wind size={14} /> <span>{getExtraUiForT(t).drysuitDeflateBtn}</span>
                </button>
              </div>
            )}

            {(trimLost || drysuitLegGasHigh) && onRestoreTrim && (
              <button
                type="button"
                className="touch-btn alert-pulse"
                onPointerDown={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  onRestoreTrim();
                }}
                style={{
                  marginTop: 4,
                  padding: '7px 10px',
                  borderRadius: 12,
                  border: '1.5px solid #fde047',
                  background: drysuitLegGasHigh ? 'rgba(220, 38, 38, 0.92)' : 'rgba(234, 179, 8, 0.92)',
                  color: drysuitLegGasHigh ? '#ffffff' : '#0f172a',
                  fontWeight: 900,
                  fontSize: '0.74rem',
                  pointerEvents: 'auto',
                }}
              >
                ⚖️ {drysuitLegGasHigh ? getExtraUiForT(t).drysuitLegGasTrimBtn : getExtraUiForT(t).restoreTrimBtn}
              </button>
            )}
          </div>
        </div>

        {/* RIGHT SIDE: DPV Scooter + Kick Style + Right-Thumb Left/Right/Forward/Backward */}
        <div className="control-zone right-zone right-dpad-cluster">
          {/* DPV Underwater Scooter Toggle + Speed + Battery Bar */}
          <div className="dpv-bar-row" onPointerDown={(e) => e.stopPropagation()}>
            <button
              type="button"
              className={`kick-pill ${controls.dpvEnabled && dpvBattery > 0 ? 'active' : ''} ${dpvBattery > 0 && dpvBattery < 0.15 ? 'low-battery-pulse' : ''}`}
              style={dpvBattery <= 0 ? { opacity: 0.45 } : undefined}
              onPointerDown={(e) => {
                e.preventDefault();
                e.stopPropagation();
                if (dpvBattery <= 0) return;
                audioHaptics.playFlashlightClick();
                onUpdateControls({ dpvEnabled: !controls.dpvEnabled });
              }}
            >
              🛵 {getExtraUiForT(t).dpvBtn}
              <span
                style={{
                  display: 'inline-block',
                  width: 24,
                  height: 5,
                  marginLeft: 5,
                  borderRadius: 999,
                  background: 'rgba(15,23,42,0.8)',
                  border: '1px solid rgba(148,163,184,0.45)',
                  overflow: 'hidden',
                  verticalAlign: 'middle',
                }}
              >
                <span
                  style={{
                    display: 'block',
                    width: `${Math.round(dpvBattery * 100)}%`,
                    height: '100%',
                    background:
                      dpvBattery > 0.4 ? '#34d399' : dpvBattery > 0.18 ? '#f59e0b' : '#ef4444',
                  }}
                />
              </span>
            </button>

            {controls.dpvEnabled && dpvBattery > 0 && (
              <div className="dpv-speed-pills">
                {([1, 2, 3] as const).map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    className={`kick-pill ${controls.dpvSpeedLevel === lvl ? 'active' : ''}`}
                    onPointerDown={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      audioHaptics.triggerHaptic(10);
                      onUpdateControls({ dpvSpeedLevel: lvl });
                    }}
                  >
                    {lvl}{getExtraUiForT(t).dpvGearUnit}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="kick-toggle-row" title={t.ui.frogKickBtn + ' / ' + t.ui.flutterKickBtn}>
            <button
              type="button"
              className={`kick-pill ${controls.kickStyle === 'frog' ? 'active' : ''}`}
              onPointerDown={(e) => {
                e.preventDefault();
                e.stopPropagation();
                audioHaptics.triggerHaptic(12);
                onUpdateControls({ kickStyle: 'frog' });
              }}
            >
              {t.ui.frogKickBtn}
            </button>
            <button
              type="button"
              className={`kick-pill ${controls.kickStyle === 'flutter' ? 'active' : ''}`}
              onPointerDown={(e) => {
                e.preventDefault();
                e.stopPropagation();
                audioHaptics.triggerHaptic(12);
                onUpdateControls({ kickStyle: 'flutter' });
              }}
            >
              {t.ui.flutterKickBtn}
            </button>
            <button
              type="button"
              className={`kick-pill ${gpsModeEnabled ? 'active' : ''}`}
              onPointerDown={(e) => {
                e.preventDefault();
                e.stopPropagation();
                audioHaptics.triggerHaptic(12);
                onToggleGpsMode();
              }}
            >
              {gpsModeEnabled ? t.ui.gpsActiveBtn : t.ui.btnModeBtn}
            </button>
          </div>

          {!gpsModeEnabled ? (
            useJoystick ? (
              <div
                style={{
                  width: 124,
                  height: 124,
                  borderRadius: '50%',
                  background: 'rgba(3, 19, 32, 0.72)',
                  border: '2px solid rgba(56, 189, 248, 0.55)',
                  position: 'relative',
                  touchAction: 'none',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
                onPointerDown={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
                  const rect = e.currentTarget.getBoundingClientRect();
                  joyOriginRef.current = {
                    x: rect.left + rect.width / 2,
                    y: rect.top + rect.height / 2,
                  };
                }}
                onPointerMove={(e) => {
                  if (!joyOriginRef.current) return;
                  const dx = e.clientX - joyOriginRef.current.x;
                  const dy = e.clientY - joyOriginRef.current.y;
                  const maxR = 42;
                  const dist = Math.hypot(dx, dy);
                  const nx = dist > maxR ? (dx / dist) * maxR : dx;
                  const ny = dist > maxR ? (dy / dist) * maxR : dy;
                  setJoyKnob({ x: nx, y: ny });
                  onUpdateControls({
                    turnLeft: nx < -10,
                    turnRight: nx > 10,
                    moveForward: ny < -10,
                    moveBackward:
                      ny > 10 &&
                      (controls.kickStyle === 'frog' || (controls.dpvEnabled && dpvBattery > 0)),
                  });
                }}
                onPointerUp={() => {
                  joyOriginRef.current = null;
                  setJoyKnob({ x: 0, y: 0 });
                  onUpdateControls({
                    turnLeft: false,
                    turnRight: false,
                    moveForward: false,
                    moveBackward: false,
                  });
                }}
                onPointerCancel={() => {
                  joyOriginRef.current = null;
                  setJoyKnob({ x: 0, y: 0 });
                  onUpdateControls({
                    turnLeft: false,
                    turnRight: false,
                    moveForward: false,
                    moveBackward: false,
                  });
                }}
              >
                <div
                  style={{
                    width: 46,
                    height: 46,
                    borderRadius: '50%',
                    background: 'rgba(56, 189, 248, 0.85)',
                    border: '2px solid #e0f2fe',
                    transform: `translate(${joyKnob.x}px, ${joyKnob.y}px)`,
                    pointerEvents: 'none',
                  }}
                />
              </div>
            ) : (
            <div className="dpad-grid">
              <div className="dpad-spacer" />
              <button
                type="button"
                className={`touch-btn dpad-btn ${controls.moveForward ? 'pressed' : ''}`}
                aria-label={t.fwd}
                {...bindHold('moveForward')}
              >
                <ChevronUp size={22} />
              </button>
              <div className="dpad-spacer" />

              <button
                type="button"
                className={`touch-btn dpad-btn dpad-lr ${controls.turnLeft ? 'pressed' : ''}`}
                aria-label="Turn Left"
                {...bindHold('turnLeft')}
              >
                <ChevronLeft size={24} />
              </button>
              <div className="dpad-center-dot" />
              <button
                type="button"
                className={`touch-btn dpad-btn dpad-lr ${controls.turnRight ? 'pressed' : ''}`}
                aria-label="Turn Right"
                {...bindHold('turnRight')}
              >
                <ChevronRight size={24} />
              </button>

              <div className="dpad-spacer" />
              <button
                type="button"
                disabled={controls.kickStyle === 'flutter' && !(controls.dpvEnabled && dpvBattery > 0)}
                className={`touch-btn dpad-btn ${controls.moveBackward && (controls.kickStyle === 'frog' || (controls.dpvEnabled && dpvBattery > 0)) ? 'pressed' : ''}`}
                style={
                  controls.kickStyle === 'flutter' && !(controls.dpvEnabled && dpvBattery > 0)
                    ? { opacity: 0.35, cursor: 'not-allowed' }
                    : undefined
                }
                aria-label={t.rev}
                title={controls.kickStyle === 'flutter' ? t.ui.noReverseLabel : t.rev}
                {...(controls.kickStyle === 'flutter' && !(controls.dpvEnabled && dpvBattery > 0)
                  ? {}
                  : bindHold('moveBackward'))}
              >
                <ChevronDown size={22} />
              </button>
              <div className="dpad-spacer" />
            </div>
            )
          ) : (
            <div className="gps-pill-panel" onPointerDown={(e) => e.stopPropagation()}>
              <div className="gps-status-line">
                <span>
                  👣 {gpsSnapshot.steps} · {gpsSnapshot.distanceM.toFixed(1)}m · #{gpsSnapshot.unlockedChunks}
                </span>
                <span className={`gps-dot ${gpsSnapshot.hasLiveGps ? 'live' : 'sim'}`}>
                  {gpsSnapshot.hasLiveGps ? 'GPS' : getExtraUiForT(t).simBadge}
                </span>
              </div>
              {gpsSnapshot.errorReason && (
                <div className="gps-warn-text">{gpsSnapshot.errorReason}</div>
              )}
              <div className="gps-sim-row">
                <button
                  type="button"
                  className="gps-mini-btn"
                  onClick={() => onGpsSetDirection(gpsSnapshot.forwardDirection === 1 ? -1 : 1)}
                >
                  {gpsSnapshot.forwardDirection === 1 ? t.fwd : t.rev}
                </button>
                <button type="button" className="gps-mini-btn" onClick={() => onGpsSimulateTurn(-25)}>
                  {getExtraUiForT(t).turnLeftBtn}
                </button>
                <button type="button" className="gps-mini-btn accent" onClick={() => onGpsSimulateStep(1)}>
                  {getExtraUiForT(t).stepPlusBtn}
                </button>
                <button type="button" className="gps-mini-btn" onClick={() => onGpsSimulateStep(-1)}>
                  {getExtraUiForT(t).stepMinusBtn}
                </button>
                <button type="button" className="gps-mini-btn" onClick={() => onGpsSimulateTurn(25)}>
                  {getExtraUiForT(t).turnRightBtn}
                </button>
                <button type="button" className="gps-mini-btn" onClick={() => onGpsSimulateAdvance(25)}>
                  +25m
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  );
};
