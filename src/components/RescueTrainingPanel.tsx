import React from 'react';
import { AlertTriangle, Award, Compass, HeartPulse, LifeBuoy, LogOut, Wind } from 'lucide-react';
import { PhysicsState } from '../types/dive';
import { RescueTrainingState } from '../engine/rescueEngine';
import { Translations, getExtraUiForT } from '../i18n/translations';

interface RescueTrainingPanelProps {
  t: Translations;
  rescue: RescueTrainingState;
  physics: PhysicsState;
  onCalmPanickedDiver: () => void;
  onInflateVictimBcd: () => void;
  onGiveRescueBreath: () => void;
  onFinishRescue: () => void;
}

export const RescueTrainingPanel: React.FC<RescueTrainingPanelProps> = ({
  t,
  rescue,
  physics,
  onCalmPanickedDiver,
  onInflateVictimBcd,
  onGiveRescueBreath,
  onFinishRescue,
}) => {
  if (rescue.stage === 'idle') return null;

  const targetBearingDeg = Math.round(
    ((Math.atan2(rescue.victimPos[0] - physics.posX, -(rescue.victimPos[2] - physics.posZ)) * 180) /
      Math.PI +
      360) %
      360
  );

  return (
    <div
      style={{
        position: 'fixed',
        top: 94,
        left: '50%',
        transform: 'translateX(-50%)',
        zIndex: 35,
        width: 'min(420px, calc(100vw - 24px))',
        background: 'rgba(15, 23, 42, 0.92)',
        border: `2px solid ${rescue.stage === 'completed' ? '#34d399' : '#f97316'}`,
        borderRadius: 16,
        padding: '10px 14px',
        backdropFilter: 'blur(10px)',
        boxShadow: '0 10px 28px rgba(0,0,0,0.55)',
        display: 'flex',
        flexDirection: 'column',
        gap: 8,
        color: '#f8fafc',
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.78rem', fontWeight: 800, color: '#fed7aa' }}>
        <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <LifeBuoy size={16} color="#fb923c" /> {getExtraUiForT(t).rescueTitle}
        </span>
        <span>⏱️ {Math.floor(rescue.elapsedSeconds)}s · {getExtraUiForT(t).rescueViolations}: {rescue.safeAscentViolations}</span>
      </div>

      {rescue.stage === 'stage1-panic' && (
        <>
          <div style={{ fontSize: '0.84rem', color: '#fde68a' }}>
            <AlertTriangle size={14} style={{ verticalAlign: 'middle' }} /> <strong>{getExtraUiForT(t).rescueStage1Title}</strong>
            <div style={{ fontSize: '0.78rem', color: '#cbd5e1', marginTop: 2 }}>
              {targetBearingDeg}° · {Math.abs(rescue.victimPos[1]).toFixed(1)}m · {rescue.distanceToVictimM.toFixed(1)}m (&lt; 6m)
            </div>
          </div>
          {rescue.distanceToVictimM <= 6.5 ? (
            <button type="button" className="chip-btn active" onClick={onCalmPanickedDiver}>
              {getExtraUiForT(t).rescueStage1Btn}
            </button>
          ) : (
            <div style={{ height: 6, borderRadius: 999, background: 'rgba(15,23,42,0.85)', overflow: 'hidden' }}>
              <div
                style={{
                  width: `${Math.round(Math.max(8, Math.min(100, (1 - Math.max(0, rescue.distanceToVictimM - 6.5) / 15) * 100)))}%`,
                  height: '100%',
                  background: '#fbbf24',
                  transition: 'width 0.25s ease',
                }}
              />
            </div>
          )}
        </>
      )}

      {rescue.stage === 'stage2-search' && (
        <>
          <div style={{ fontSize: '0.84rem', color: '#fca5a5' }}>
            <Compass size={14} style={{ verticalAlign: 'middle' }} /> <strong>{getExtraUiForT(t).rescueStage2aTitle}</strong>
            <div style={{ fontSize: '0.78rem', color: '#cbd5e1', marginTop: 2 }}>
              🧭 <strong>{targetBearingDeg}°</strong> · {Math.abs(rescue.victimPos[1]).toFixed(1)}m · {rescue.distanceToVictimM.toFixed(1)}m (&lt; 6m)
            </div>
          </div>
          {rescue.distanceToVictimM <= 6.5 ? (
            <button type="button" className="chip-btn active" onClick={onInflateVictimBcd}>
              {getExtraUiForT(t).rescueStage2aBtn}
            </button>
          ) : (
            <div style={{ height: 6, borderRadius: 999, background: 'rgba(15,23,42,0.85)', overflow: 'hidden' }}>
              <div
                style={{
                  width: `${Math.round(Math.max(8, Math.min(100, (1 - Math.max(0, rescue.distanceToVictimM - 6.5) / 15) * 100)))}%`,
                  height: '100%',
                  background: '#f87171',
                  transition: 'width 0.25s ease',
                }}
              />
            </div>
          )}
        </>
      )}

      {rescue.stage === 'stage2-ascend' && (
        <div style={{ fontSize: '0.84rem', color: '#7dd3fc' }}>
          <Wind size={14} style={{ verticalAlign: 'middle' }} /> <strong>{getExtraUiForT(t).rescueStage2bTitle}</strong>
          <div style={{ fontSize: '0.78rem', color: '#cbd5e1', marginTop: 2, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span>{physics.depthM.toFixed(1)}m → 0.0m</span>
            <span style={{ color: Math.max(0, -(physics.totalVerticalVelocityMs ?? physics.verticalVelocityMs) * 60) > 9 ? '#fca5a5' : '#6ee7b7', fontWeight: 700 }}>
              {Math.max(0, -(physics.totalVerticalVelocityMs ?? physics.verticalVelocityMs) * 60).toFixed(1)} / 9.0 m/min
            </span>
          </div>
        </div>
      )}

      {rescue.stage === 'stage3-tow' && (
        <>
          <div style={{ fontSize: '0.84rem', color: '#a7f3d0' }}>
            <HeartPulse size={14} style={{ verticalAlign: 'middle' }} /> <strong>{getExtraUiForT(t).rescueStage3Title}</strong>
            <div style={{ fontSize: '0.78rem', color: '#cbd5e1', marginTop: 2 }}>
              {rescue.breathsGiven}/2 · {Math.hypot(physics.posX, physics.posZ).toFixed(1)}m (&lt; 12m)
            </div>
          </div>
          {rescue.breathsGiven < 2 && (
            <button type="button" className="chip-btn active" onClick={onGiveRescueBreath}>
              {getExtraUiForT(t).rescueStage3Btn} ({rescue.breathsGiven}/2)
            </button>
          )}
        </>
      )}

      {rescue.stage === 'completed' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, color: '#6ee7b7', fontWeight: 800 }}>
            <Award size={22} color="#fbbf24" />
            <span>{getExtraUiForT(t).rescueCompletedTitle} {rescue.rank}</span>
          </div>
          <button type="button" className="primary-dive-btn" onClick={onFinishRescue}>
            <LogOut size={16} />
            <span>{getExtraUiForT(t).rescueFinishBtn}</span>
          </button>
        </div>
      )}
    </div>
  );
};
