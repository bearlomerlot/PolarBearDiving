import React from 'react';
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
import { Translations } from '../i18n/translations';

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
  onTakePhoto: () => void;
  onUpdateControls: (patch: Partial<ControlInputs>) => void;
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
  onTakePhoto,
  onUpdateControls,
}) => {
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
      {/* TOP-LEFT: Instant Camera Shutter + Underwater Flashlight (with icon-integrated battery) */}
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
            onTakePhoto();
          }}
        >
          <Camera size={18} />
          <span>{photoCount > 0 ? `${photoCount}` : t.ui.photoBtn}</span>
        </button>

        <button
          type="button"
          className={`touch-btn mini-tool-btn torch-btn mode-${controls.flashlightMode}`}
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
      </div>

      <div className="touch-controls-layer" style={proViewMode ? { opacity: 0.36, transition: 'opacity 0.2s' } : undefined}>
        {/* LEFT SIDE: BCD Inflate / Deflate (+ Drysuit valve if equipped) */}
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
              <span>BCD +</span>
            </button>

            <button
              type="button"
              className={`touch-btn bcd-btn ${controls.bcdDeflate ? 'pressed deflate' : ''}`}
              {...bindHold('bcdDeflate', false)}
            >
              <ArrowDown size={22} />
              <span>BCD −</span>
            </button>

            {isDrysuit && (
              <div className="drysuit-mini-row">
                <button
                  type="button"
                  className={`touch-btn mini-btn ${controls.drysuitInflate ? 'pressed inflate' : ''}`}
                  {...bindHold('drysuitInflate', true)}
                >
                  <Wind size={14} /> +
                </button>
                <button
                  type="button"
                  className={`touch-btn mini-btn ${controls.drysuitDeflate ? 'pressed deflate' : ''}`}
                  {...bindHold('drysuitDeflate', false)}
                >
                  <Wind size={14} /> −
                </button>
              </div>
            )}
          </div>
        </div>

        {/* RIGHT SIDE: Right-thumb D-Pad (Forward / Backward / Left / Right) + Kick Style */}
        <div className="control-zone right-zone right-dpad-cluster">
          <div className="kick-toggle-row" title="切換模式與踢法">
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
            <div className="dpad-grid">
              <div className="dpad-spacer" />
              <button
                type="button"
                className={`touch-btn dpad-btn ${controls.moveForward ? 'pressed' : ''}`}
                aria-label={t.fwd}
                {...bindHold('moveForward')}
              >
                <ChevronUp size={24} />
              </button>
              <div className="dpad-spacer" />

              <button
                type="button"
                className={`touch-btn dpad-btn ${controls.turnLeft ? 'pressed' : ''}`}
                aria-label="Turn Left"
                {...bindHold('turnLeft')}
              >
                <ChevronLeft size={24} />
              </button>
              <div className="dpad-center-dot" />
              <button
                type="button"
                className={`touch-btn dpad-btn ${controls.turnRight ? 'pressed' : ''}`}
                aria-label="Turn Right"
                {...bindHold('turnRight')}
              >
                <ChevronRight size={24} />
              </button>

              <div className="dpad-spacer" />
              <button
                type="button"
                disabled={controls.kickStyle === 'flutter'}
                className={`touch-btn dpad-btn ${controls.moveBackward && controls.kickStyle === 'frog' ? 'pressed' : ''}`}
                style={controls.kickStyle === 'flutter' ? { opacity: 0.35, cursor: 'not-allowed' } : undefined}
                aria-label={t.rev}
                title={controls.kickStyle === 'flutter' ? '自由踢不可後退，請切換至蛙踢' : t.rev}
                {...(controls.kickStyle === 'flutter' ? {} : bindHold('moveBackward'))}
              >
                <ChevronDown size={24} />
              </button>
              <div className="dpad-spacer" />
            </div>
          ) : (
            <div className="gps-pill-panel" onPointerDown={(e) => e.stopPropagation()}>
              <div className="gps-status-line">
                <span>
                  👣 {gpsSnapshot.steps} · {gpsSnapshot.distanceM.toFixed(1)}m · #{gpsSnapshot.unlockedChunks}
                </span>
                <span className={`gps-dot ${gpsSnapshot.hasLiveGps ? 'live' : 'sim'}`}>
                  {gpsSnapshot.hasLiveGps ? 'GPS' : '模擬'}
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
                  {gpsSnapshot.forwardDirection === 1 ? '前進' : '後退'}
                </button>
                <button type="button" className="gps-mini-btn" onClick={() => onGpsSimulateTurn(-25)}>
                  ↺左
                </button>
                <button type="button" className="gps-mini-btn accent" onClick={() => onGpsSimulateStep(1)}>
                  +1步
                </button>
                <button type="button" className="gps-mini-btn" onClick={() => onGpsSimulateStep(-1)}>
                  退步
                </button>
                <button type="button" className="gps-mini-btn" onClick={() => onGpsSimulateTurn(25)}>
                  ↻右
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
