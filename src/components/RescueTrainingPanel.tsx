import React from 'react';
import { AlertTriangle, Award, Compass, HeartPulse, LifeBuoy, LogOut, Wind } from 'lucide-react';
import { PhysicsState } from '../types/dive';
import { RescueTrainingState } from '../engine/rescueEngine';

interface RescueTrainingPanelProps {
  rescue: RescueTrainingState;
  physics: PhysicsState;
  onCalmPanickedDiver: () => void;
  onInflateVictimBcd: () => void;
  onGiveRescueBreath: () => void;
  onFinishRescue: () => void;
}

export const RescueTrainingPanel: React.FC<RescueTrainingPanelProps> = ({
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
          <LifeBuoy size={16} color="#fb923c" /> PADI 救援潛水訓練 (Rescue Mode)
        </span>
        <span>⏱️ {Math.floor(rescue.elapsedSeconds)}s · 違規 {rescue.safeAscentViolations}</span>
      </div>

      {rescue.stage === 'stage1-panic' && (
        <>
          <div style={{ fontSize: '0.84rem', color: '#fde68a' }}>
            <AlertTriangle size={14} style={{ verticalAlign: 'middle' }} /> <strong>關卡 1：安撫恐慌潛伴</strong>
            <div style={{ fontSize: '0.78rem', color: '#cbd5e1', marginTop: 2 }}>
              潛伴在方位 {targetBearingDeg}°（距離 {rescue.distanceToVictimM.toFixed(1)}m）處恐慌急衝！請游近 &lt; 6m 遞出備用二級頭。
            </div>
          </div>
          {rescue.distanceToVictimM <= 6.5 && (
            <button type="button" className="chip-btn active" onClick={onCalmPanickedDiver}>
              ✋ 穩定抓握＋遞出備用二級頭 (Octopus)
            </button>
          )}
        </>
      )}

      {rescue.stage === 'stage2-search' && (
        <>
          <div style={{ fontSize: '0.84rem', color: '#fca5a5' }}>
            <Compass size={14} style={{ verticalAlign: 'middle' }} /> <strong>關卡 2A：搜尋水底無意識潛伴</strong>
            <div style={{ fontSize: '0.78rem', color: '#cbd5e1', marginTop: 2 }}>
              依指北針前往方位 <strong>{targetBearingDeg}°</strong>（距離 {rescue.distanceToVictimM.toFixed(1)}m），靠近 &lt; 6m 檢查並充氣打撈。
            </div>
          </div>
          {rescue.distanceToVictimM <= 6.5 && (
            <button type="button" className="chip-btn active" onClick={onInflateVictimBcd}>
              ⬆️ 卸除配重＋幫傷患 BCD 充氣開始打撈
            </button>
          )}
        </>
      )}

      {rescue.stage === 'stage2-ascend' && (
        <div style={{ fontSize: '0.84rem', color: '#7dd3fc' }}>
          <Wind size={14} style={{ verticalAlign: 'middle' }} /> <strong>關卡 2B：控制安全上升速率 (≤ 18 m/min)</strong>
          <div style={{ fontSize: '0.78rem', color: '#cbd5e1', marginTop: 2 }}>
            目前深度 {physics.depthM.toFixed(1)}m → 請帶傷患平穩上升至水面（&lt; 1.5m），切勿超速！
          </div>
        </div>
      )}

      {rescue.stage === 'stage3-tow' && (
        <>
          <div style={{ fontSize: '0.84rem', color: '#a7f3d0' }}>
            <HeartPulse size={14} style={{ verticalAlign: 'middle' }} /> <strong>關卡 3：水面人工呼吸與拖帶回船/岸</strong>
            <div style={{ fontSize: '0.78rem', color: '#cbd5e1', marginTop: 2 }}>
              已吹氣 {rescue.breathsGiven}/2 口；完成後游回起點（目前距起點 {Math.hypot(physics.posX, physics.posZ).toFixed(1)}m，需 &lt; 12m）。
            </div>
          </div>
          {rescue.breathsGiven < 2 && (
            <button type="button" className="chip-btn active" onClick={onGiveRescueBreath}>
              💨 執行水面人工呼吸 ({rescue.breathsGiven}/2)
            </button>
          )}
        </>
      )}

      {rescue.stage === 'completed' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, color: '#6ee7b7', fontWeight: 800 }}>
            <Award size={22} color="#fbbf24" />
            <span>救援訓練完成！PADI Rescue 評級：{rescue.rank} 級</span>
          </div>
          <button type="button" className="primary-dive-btn" onClick={onFinishRescue}>
            <LogOut size={16} />
            <span>結束救援訓練並返回</span>
          </button>
        </div>
      )}
    </div>
  );
};
