import React, { useEffect, useState } from 'react';
import { Anchor, CheckCircle2, Compass, Footprints, RotateCcw, Waves } from 'lucide-react';
import { EntryMethod } from '../types/dive';
import { audioHaptics } from '../engine/audioHaptics';

export type BoatEntryStyle = 'giant-stride' | 'back-roll';

interface EntryTransitionModalProps {
  open: boolean;
  entryMethod: EntryMethod;
  siteName: string;
  onCompleteEntry: (boatStyle?: BoatEntryStyle) => void;
  onCancel: () => void;
}

const FIVE_STEPS = [
  { id: 1, title: '1. 對正目標與手勢 (Signal)', desc: '與潛伴互相確認 OK 手勢，準備下潛' },
  { id: 2, title: '2. 確定方向 (Orientation)', desc: '對準岸際參考點與指北針方位' },
  { id: 3, title: '3. 換二級頭 (Regulator)', desc: '將呼吸管換成主二級頭並測試順暢呼吸' },
  { id: 4, title: '4. 確認時間 (Time)', desc: '查看潛水電腦錶記錄下潛時間' },
  { id: 5, title: '5. 洩氣並平衡耳壓 (Equalize & Deflate)', desc: '按住 BCD 排氣閥並捏鼻鼓氣平衡耳壓，緩慢下潛' },
];

export const EntryTransitionModal: React.FC<EntryTransitionModalProps> = ({
  open,
  entryMethod,
  siteName,
  onCompleteEntry,
  onCancel,
}) => {
  const [enteredWater, setEnteredWater] = useState(false);
  const [checkedSteps, setCheckedSteps] = useState<number[]>([]);
  const [animLabel, setAnimLabel] = useState<string | null>(null);
  const [animProgress, setAnimProgress] = useState(0);

  useEffect(() => {
    if (!open) {
      setEnteredWater(false);
      setCheckedSteps([]);
      setAnimLabel(null);
      setAnimProgress(0);
    }
  }, [open]);

  if (!open) return null;

  const runTwoSecondTransition = (label: string, boatStyle?: BoatEntryStyle) => {
    audioHaptics.playExhaleBubbles();
    setAnimLabel(label);
    setAnimProgress(0);
    const start = performance.now();
    const duration = 2000; // 2.0s animated entry cutscene
    const step = (now: number) => {
      const p = Math.min(1, (now - start) / duration);
      setAnimProgress(Math.round(p * 100));
      if (p < 1) {
        requestAnimationFrame(step);
      } else {
        setAnimLabel(null);
        setEnteredWater(false);
        setCheckedSteps([]);
        onCompleteEntry(boatStyle);
      }
    };
    requestAnimationFrame(step);
  };

  const toggleStep = (id: number) => {
    audioHaptics.playFlashlightClick();
    setCheckedSteps((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const handleShoreEnter = () => {
    audioHaptics.playExhaleBubbles();
    setEnteredWater(true);
  };

  return (
    <div className="entry-modal-backdrop">
      <div className="dive-computer-card" style={{ maxWidth: 520, width: '92vw', maxHeight: '88vh', overflowY: 'auto' }}>
        <div className="dc-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            {entryMethod === 'shore' ? (
              <Waves size={18} color="#38bdf8" />
            ) : (
              <Anchor size={18} color="#38bdf8" />
            )}
            <span>
              PolarBearDiving · {entryMethod === 'shore' ? '岸潛入水過場' : '船潛入水過場'}
            </span>
          </div>
          <span className="dc-badge">{siteName}</span>
        </div>

        {animLabel ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12, padding: '18px 8px', textAlign: 'center' }}>
            <strong style={{ fontSize: '1.05rem', color: '#7dd3fc' }}>{animLabel}</strong>
            <div style={{ width: '100%', height: 12, borderRadius: 999, background: 'rgba(15, 23, 42, 0.85)', overflow: 'hidden', border: '1px solid rgba(56, 189, 248, 0.4)' }}>
              <div
                style={{
                  width: `${animProgress}%`,
                  height: '100%',
                  background: 'linear-gradient(90deg, #0284c7, #38bdf8, #34d399)',
                  transition: 'width 0.05s linear',
                }}
              />
            </div>
            <span style={{ fontSize: '0.84rem', color: '#cbd5e1' }}>入水過場動畫中… ({animProgress}%)</span>
          </div>
        ) : entryMethod === 'shore' ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginTop: 10 }}>
            {!enteredWater ? (
              <>
                <div className="dc-status-banner ok" style={{ justifyContent: 'center' }}>
                  <span>您正站在沿岸礁石沙灘邊，海浪拍打腳踝，請先入水！</span>
                </div>
                <button type="button" className="primary-dive-btn" onClick={handleShoreEnter}>
                  <Waves size={20} />
                  <span>🌊 入水（步入沿岸海浪）</span>
                </button>
              </>
            ) : (
              <>
                <div className="dc-status-banner ok">
                  <CheckCircle2 size={16} />
                  <span>已順利入水！請依序完成「下潛五步驟」提示：</span>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  {FIVE_STEPS.map((st) => {
                    const done = checkedSteps.includes(st.id);
                    return (
                      <button
                        key={st.id}
                        type="button"
                        className={`chip-btn ${done ? 'active' : ''}`}
                        style={{
                          justifyContent: 'flex-start',
                          borderRadius: 12,
                          padding: '8px 12px',
                          textAlign: 'left',
                          width: '100%',
                        }}
                        onClick={() => toggleStep(st.id)}
                      >
                        <CheckCircle2 size={16} color={done ? '#34d399' : '#64748b'} />
                        <div style={{ display: 'flex', flexDirection: 'column' }}>
                          <strong style={{ fontSize: '0.88rem' }}>{st.title}</strong>
                          <span style={{ fontSize: '0.76rem', color: '#94a3b8' }}>{st.desc}</span>
                        </div>
                      </button>
                    );
                  })}
                </div>
                <button
                  type="button"
                  className="primary-dive-btn"
                  onClick={() =>
                    runTwoSecondTransition('🌊 岸際浪花入水下潛中（2秒動畫過場）…')
                  }
                >
                  <Compass size={19} />
                  <span>
                    {checkedSteps.length >= 5
                      ? '✅ 五步驟完成！進入 2 秒下潛過場'
                      : `🚀 立即下潛 (${checkedSteps.length}/5 步驟)`}
                  </span>
                </button>
              </>
            )}
            <button type="button" className="ghost-btn" onClick={onCancel}>
              返回設定
            </button>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginTop: 10 }}>
            <div className="dc-status-banner ok" style={{ justifyContent: 'center' }}>
              <span>潛水船已抵達潛點並下錨，請選擇船潛入水方式：</span>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              <button
                type="button"
                className="option-card"
                style={{ textAlign: 'center', padding: '16px 10px', cursor: 'pointer' }}
                onClick={() =>
                  runTwoSecondTransition(
                    '🦶 跨步式入水 Splash!! 正在下潛至水下 8 米…',
                    'giant-stride'
                  )
                }
              >
                <Footprints size={28} color="#38bdf8" style={{ margin: '0 auto 6px' }} />
                <div style={{ fontWeight: 700, fontSize: '0.96rem' }}>跨步式入水</div>
                <p style={{ fontSize: '0.78rem', color: '#94a3b8', margin: '4px 0 0' }}>
                  大船甲板適用，扶好面鏡大步跨出船緣
                </p>
              </button>

              <button
                type="button"
                className="option-card"
                style={{ textAlign: 'center', padding: '16px 10px', cursor: 'pointer' }}
                onClick={() =>
                  runTwoSecondTransition(
                    '🔄 背滾式入水 Splash!! 正在下潛至水下 8 米…',
                    'back-roll'
                  )
                }
              >
                <RotateCcw size={28} color="#34d399" style={{ margin: '0 auto 6px' }} />
                <div style={{ fontWeight: 700, fontSize: '0.96rem' }}>背滾入水</div>
                <p style={{ fontSize: '0.78rem', color: '#94a3b8', margin: '4px 0 0' }}>
                  快艇／橡皮艇適用，坐於船舷向後仰滾入水
                </p>
              </button>
            </div>

            <button type="button" className="ghost-btn" onClick={onCancel}>
              返回設定
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
