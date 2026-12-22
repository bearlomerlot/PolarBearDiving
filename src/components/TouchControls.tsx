import React from 'react';
import {
  ArrowDown,
  ArrowUp,
  Camera,
  ChevronDown,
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
      | 'moveBackward',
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

      {/* CENTER: Mode Switch (Button vs GPS+Pedometer) + Kick Style + Navigation */}
      <div className="control-zone center-zone">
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
          <>
            <button
              type="button"
              className={`touch-btn nav-arrow ${controls.moveForward ? 'pressed' : ''}`}
              aria-label={t.fwd}
              {...bindHold('moveForward')}
            >
              <ChevronUp size={28} />
              <span>{t.fwd}</span>
            </button>

            <button
              type="button"
              disabled={controls.kickStyle === 'flutter'}
              className={`touch-btn nav-arrow ${controls.moveBackward && controls.kickStyle === 'frog' ? 'pressed' : ''}`}
              style={controls.kickStyle === 'flutter' ? { opacity: 0.4, cursor: 'not-allowed' } : undefined}
              aria-label={t.rev}
              title={controls.kickStyle === 'flutter' ? '自由踢不可後退，請切換至蛙踢' : t.rev}
              {...(controls.kickStyle === 'flutter' ? {} : bindHold('moveBackward'))}
            >
              <ChevronDown size={28} />
              <span>{controls.kickStyle === 'flutter' ? t.ui.noReverseLabel : t.rev}</span>
            </button>
          </>
        ) : (
          <div className="gps-pill-panel" onPointerDown={(e) => e.stopPropagation()}>
            <div className="gps-status-line">
              <span>
                👣 {gpsSnapshot.steps} 步 · {gpsSnapshot.distanceM.toFixed(1)}m · 🗺️ 區塊 #{gpsSnapshot.unlockedChunks}
              </span>
              <span className={`gps-dot ${gpsSnapshot.hasLiveGps ? 'live' : 'sim'}`}>
                {gpsSnapshot.hasLiveGps ? 'GPS連線' : '感測/模擬'}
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
                {gpsSnapshot.forwardDirection === 1 ? '方向:前進' : '方向:後退'}
              </button>
              <button type="button" className="gps-mini-btn" onClick={() => onGpsSimulateTurn(-25)}>
                ↺ 左轉
              </button>
              <button type="button" className="gps-mini-btn accent" onClick={() => onGpsSimulateStep(1)}>
                👣 +1步
              </button>
              <button type="button" className="gps-mini-btn" onClick={() => onGpsSimulateStep(-1)}>
                後退步
              </button>
              <button type="button" className="gps-mini-btn" onClick={() => onGpsSimulateTurn(25)}>
                ↻ 右轉
              </button>
              <button type="button" className="gps-mini-btn" onClick={() => onGpsSimulateAdvance(25)}>
                +25m新區
              </button>
            </div>
          </div>
        )}
      </div>

      {/* RIGHT SIDE: Instant Camera Shutter + Underwater Flashlight */}
      <div className="control-zone right-zone" style={{ display: 'flex', flexDirection: 'column', gap: 10, alignItems: 'center' }}>
        <button
          type="button"
          className="touch-btn mini-btn"
          style={{ width: 68, height: 50, borderRadius: 14, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 2 }}
          onPointerDown={(e) => {
            e.preventDefault();
            e.stopPropagation();
            audioHaptics.playFlashlightClick();
            onTakePhoto();
          }}
        >
          <Camera size={18} />
          <span style={{ fontSize: '0.66rem' }}>{t.ui.photoBtn}{photoCount > 0 ? `(${photoCount})` : ''}</span>
        </button>

        <button
          type="button"
          className={`touch-btn torch-btn mode-${controls.flashlightMode}`}
          style={flashlightBattery <= 0 ? { opacity: 0.45 } : undefined}
          onPointerDown={cycleFlashlight}
        >
          <Flashlight size={24} />
          <div
            aria-hidden="true"
            style={{
              width: 36,
              height: 5,
              borderRadius: 999,
              background: 'rgba(15, 23, 42, 0.72)',
              border: '1px solid rgba(148, 163, 184, 0.45)',
              overflow: 'hidden',
              marginTop: 2,
              marginBottom: 1,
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
          <span>
            {controls.flashlightMode === 'off'
              ? t.lightOff
              : controls.flashlightMode === 'low'
                ? t.lowBeam
                : t.highBeam}
          </span>
        </button>
      </div>
    </div>
  );
};
