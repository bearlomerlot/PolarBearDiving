import React, { useEffect, useState } from 'react';
import { Anchor, CheckCircle2, Compass, Footprints, RotateCcw, Waves } from 'lucide-react';
import { EntryMethod } from '../types/dive';
import { audioHaptics } from '../engine/audioHaptics';
import { LanguageCode } from '../i18n/translations';

export type BoatEntryStyle = 'giant-stride' | 'back-roll';

interface EntryTransitionModalProps {
  lang?: LanguageCode;
  open: boolean;
  entryMethod: EntryMethod;
  siteName: string;
  onCompleteEntry: (boatStyle?: BoatEntryStyle) => void;
  onCancel: () => void;
}

const ENTRY_I18N: Record<
  LanguageCode,
  {
    shoreTitle: string;
    boatTitle: string;
    animating: string;
    shorePrompt: string;
    shoreBtn: string;
    shoreStepsReady: string;
    shoreDoneBtn: string;
    shoreStartBtn: (done: number) => string;
    boatPrompt: string;
    giantStride: string;
    giantStrideDesc: string;
    giantStrideAnim: string;
    backRoll: string;
    backRollDesc: string;
    backRollAnim: string;
    shoreAnim: string;
    backBtn: string;
    diffTitle: string;
    diffShoreVsBoat: string;
    diffStrideVsRoll: string;
    steps: { id: number; title: string; desc: string }[];
  }
> = {
  'zh-TW': {
    shoreTitle: '岸潛入水過場',
    boatTitle: '船潛入水過場',
    animating: '入水過場動畫中…',
    shorePrompt: '您正站在沿岸礁石沙灘邊，海浪拍打腳踝，請先入水！',
    shoreBtn: '🌊 入水（步入沿岸海浪）',
    shoreStepsReady: '已順利入水！請依序完成「下潛五步驟」提示：',
    shoreDoneBtn: '✅ 五步驟完成！進入 1 秒下潛過場',
    shoreStartBtn: (d) => `🚀 立即下潛 (${d}/5 步驟)`,
    boatPrompt: '潛水船已抵達潛點並下錨，請選擇船潛入水方式：',
    giantStride: '跨步式入水',
    giantStrideDesc: '大船甲板適用，扶好面鏡大步跨出船緣',
    giantStrideAnim: '🦶 跨步式入水 Splash!! 正在下潛至水下 8 米…',
    backRoll: '背滾入水',
    backRollDesc: '快艇／橡皮艇適用，坐於船舷向後仰滾入水',
    backRollAnim: '🔄 背滾式入水 Splash!! 正在下潛至水下 8 米…',
    shoreAnim: '🌊 岸際浪花入水下潛中（1秒動畫過場）…',
    backBtn: '返回設定',
    diffTitle: '📋 入水方式差異說明',
    diffShoreVsBoat: '🏖️ 岸潛：由沙灘／礁岩緩坡踢水出海（1–8m 漸深），需注意浪區平衡與沙地不揚沙。🚤 船潛：直接從船緣入水即達 8–20m+ 深區，省力但需立即建立中性浮力。',
    diffStrideVsRoll: '🦶 跨步式：適用大型潛水船高甲板，一手壓面鏡調節器、大步跨出；🔄 背滾式：適用快艇／橡皮艇低船舷，坐於船緣向後仰滾入水避免撞擊船體。',
    steps: [
      { id: 1, title: '1. 對正目標與手勢 (Signal)', desc: '與潛伴互相確認 OK 手勢，準備下潛' },
      { id: 2, title: '2. 確定方向 (Orientation)', desc: '對準岸際參考點與指北針方位' },
      { id: 3, title: '3. 換二級頭 (Regulator)', desc: '將呼吸管換成主二級頭並測試順暢呼吸' },
      { id: 4, title: '4. 確認時間 (Time)', desc: '查看潛水電腦錶記錄下潛時間' },
      { id: 5, title: '5. 洩氣並平衡耳壓 (Equalize & Deflate)', desc: '按住 BCD 排氣閥並捏鼻鼓氣平衡耳壓，緩慢下潛' },
    ],
  },
  'zh-CN': {
    shoreTitle: '岸潜入水过场',
    boatTitle: '船潜入水过场',
    animating: '入水过场动画中…',
    shorePrompt: '您正站在沿岸礁石沙滩边，海浪拍打脚踝，请先入水！',
    shoreBtn: '🌊 入水（步入沿岸海浪）',
    shoreStepsReady: '已顺利入水！请依次完成“下潜五步骤”提示：',
    shoreDoneBtn: '✅ 五步骤完成！进入 1 秒下潜过场',
    shoreStartBtn: (d) => `🚀 立即下潜 (${d}/5 步骤)`,
    boatPrompt: '潜水船已抵达潜点并下锚，请选择船潜入水方式：',
    giantStride: '跨步式入水',
    giantStrideDesc: '大船甲板适用，扶好面镜大步跨出船缘',
    giantStrideAnim: '🦶 跨步式入水 Splash!! 正在下潜至水下 8 米…',
    backRoll: '背滚入水',
    backRollDesc: '快艇／橡皮艇适用，坐于船舷向后仰滚入水',
    backRollAnim: '🔄 背滚式入水 Splash!! 正在下潜至水下 8 米…',
    shoreAnim: '🌊 岸际浪花入水下潜中（1秒动画过场）…',
    backBtn: '返回设置',
    diffTitle: '📋 入水方式差异说明',
    diffShoreVsBoat: '🏖️ 岸潜：由沙滩／礁岩缓坡踢水出海（1–8m 渐深），需注意浪区平衡与不扬沙。🚤 船潜：直接从船缘入水即达 8–20m+ 深区，省力但需立即建立中性浮力。',
    diffStrideVsRoll: '🦶 跨步式：适用大型潜水船高甲板，一手压面镜调节器、大步跨出；🔄 背滚式：适用快艇／橡皮艇低船舷，坐于船缘向后仰滚入水避免撞击船体。',
    steps: [
      { id: 1, title: '1. 对正目标与手势 (Signal)', desc: '与潜伴互相确认 OK 手势，准备下潜' },
      { id: 2, title: '2. 确定方向 (Orientation)', desc: '对准岸际参考点与指北针方位' },
      { id: 3, title: '3. 换二级头 (Regulator)', desc: '将呼吸管换成主二级头并测试顺畅呼吸' },
      { id: 4, title: '4. 确认时间 (Time)', desc: '查看潜水电脑表记录下潜时间' },
      { id: 5, title: '5. 泄气并平衡耳压 (Equalize & Deflate)', desc: '按住 BCD 排气阀并捏鼻鼓气平衡耳压，缓慢下潜' },
    ],
  },
  ja: {
    shoreTitle: 'ビーチエントリー',
    boatTitle: 'ボートエントリー',
    animating: 'エントリー演出中…',
    shorePrompt: '波打ち際のリーフ前に立っています。まずは水中へ入りましょう！',
    shoreBtn: '🌊 入水する（ビーチからエントリー）',
    shoreStepsReady: '入水完了！潜降5ステップ（SORTED）を確認してください：',
    shoreDoneBtn: '✅ 5ステップ完了！1秒潜降アニメーションへ',
    shoreStartBtn: (d) => `🚀 今すぐ潜降 (${d}/5 完了)`,
    boatPrompt: 'ボートがポイントに到着しました。エントリー方法を選択してください：',
    giantStride: 'ジャイアントストライド',
    giantStrideDesc: '大型ボート向け。マスクを押さえて大きく一歩踏み出す',
    giantStrideAnim: '🦶 ジャイアントストライド！水深8mへ潜降中…',
    backRoll: 'バックロールエントリー',
    backRollDesc: '小型ボート・RIB向け。船縁から後ろ向きに回転して入水',
    backRollAnim: '🔄 バックロール！水深8mへ潜降中…',
    shoreAnim: '🌊 ビーチから水深8mへ潜降中…',
    backBtn: '設定に戻る',
    diffTitle: '📋 エントリー方法の違い',
    diffShoreVsBoat: '🏖️ ビーチ：浅瀬から徐々に深くなるため波打ち際でのバランスと巻き上げ注意。🚤 ボート：エントリー直後から深場（8–20m+）のため速やかな中性浮力確保が重要。',
    diffStrideVsRoll: '🦶 ジャイアントストライド：大型船の高いデッキ向け。マスクを押さえ大きく一歩。🔄 バックロール：小型RIB向け。船縁に座り後ろ向きに回転して入水。',
    steps: [
      { id: 1, title: '1. シグナル確認 (Signal)', desc: 'バディとOKサインを交わして潜降準備' },
      { id: 2, title: '2. 方位確認 (Orientation)', desc: '岸の目標物とコンパス方位を確認' },
      { id: 3, title: '3. レギュレーター交換 (Regulator)', desc: 'スノーケルからレギュレーターへ切り替え呼吸確認' },
      { id: 4, title: '4. 時間確認 (Time)', desc: 'ダイブコンピューターで潜降開始時刻を確認' },
      { id: 5, title: '5. 排気と耳抜き (Equalize & Deflate)', desc: 'BCD排気と耳抜きを行いながらゆっくり潜降' },
    ],
  },
  en: {
    shoreTitle: 'Shore Entry',
    boatTitle: 'Boat Entry',
    animating: 'Entry Cutscene...',
    shorePrompt: 'Standing at the rocky shoreline with gentle surf at your fins. Step into the water!',
    shoreBtn: '🌊 Enter Water (Shore Wade-In)',
    shoreStepsReady: 'In the water! Complete the PADI 5-Point Descent:',
    shoreDoneBtn: '✅ 5 Steps Ready! Start 1s Descent',
    shoreStartBtn: (d) => `🚀 Descend Now (${d}/5 Steps)`,
    boatPrompt: 'Dive boat moored at the site. Choose your boat entry method:',
    giantStride: 'Giant Stride Entry',
    giantStrideDesc: 'Standard deck entry: hold mask & regulator, take one big step out',
    giantStrideAnim: '🦶 Giant Stride Splash!! Descending to 8m...',
    backRoll: 'Back Roll Entry',
    backRollDesc: 'Small boat / RIB entry: sit on gunwale and roll backward',
    backRollAnim: '🔄 Back Roll Splash!! Descending to 8m...',
    shoreAnim: '🌊 Wading through surf & descending (1s animation)...',
    backBtn: 'Back to Setup',
    diffTitle: '📋 Entry Method Differences',
    diffShoreVsBoat: '🏖️ Shore Dive: Wade through surf over a gradual 1–8m slope—watch surge & avoid kicking sand. 🚤 Boat Dive: Drop straight into 8–20m+ water—establish neutral buoyancy immediately.',
    diffStrideVsRoll: '🦶 Giant Stride: For high-deck dive boats—hold mask & reg, step out boldly. 🔄 Back Roll: For low-gunwale RIBs—sit on edge and roll backward to clear the hull.',
    steps: [
      { id: 1, title: '1. Signal', desc: 'Give the OK descent signal to your dive buddy' },
      { id: 2, title: '2. Orientation', desc: 'Align with shore landmark and compass bearing' },
      { id: 3, title: '3. Regulator', desc: 'Switch from snorkel to primary regulator & test breath' },
      { id: 4, title: '4. Time', desc: 'Check your dive computer start time' },
      { id: 5, title: '5. Equalize & Deflate', desc: 'Deflate BCD while equalizing ears smoothly' },
    ],
  },
  fr: {
    shoreTitle: 'Mise à l’eau du bord',
    boatTitle: 'Mise à l’eau bateau',
    animating: 'Animation de mise à l’eau…',
    shorePrompt: 'Vous êtes au bord du rivage rocheux. Entrez dans les vagues !',
    shoreBtn: '🌊 Entrer dans l’eau (Départ plage)',
    shoreStepsReady: 'Dans l’eau ! Suivez les 5 étapes de descente :',
    shoreDoneBtn: '✅ 5 étapes prêtes ! Lancer la descente (1s)',
    shoreStartBtn: (d) => `🚀 Descendre maintenant (${d}/5 étapes)`,
    boatPrompt: 'Le bateau est mouillé sur le site. Choisissez votre mise à l’eau :',
    giantStride: 'Saut droit (Giant Stride)',
    giantStrideDesc: 'Pont de grand bateau : maintenez masque et détendeur, faites un grand pas',
    giantStrideAnim: '🦶 Saut droit Splash !! Descente vers 8 m…',
    backRoll: 'Bascule arrière (Back Roll)',
    backRollDesc: 'Semi-rigide / Zodiac : asseyez-vous sur le boudin et basculez en arrière',
    backRollAnim: '🔄 Bascule arrière Splash !! Descente vers 8 m…',
    shoreAnim: '🌊 Entrée dans les vagues et descente (1s)…',
    backBtn: 'Retour aux réglages',
    diffTitle: '📋 Différences de mise à l’eau',
    diffShoreVsBoat: '🏖️ Du bord : départ en pente douce (1–8 m), attention aux vagues et au palmage près du sable. 🚤 Bateau : arrivée directe en eau profonde (8–20 m+), stabilisation immédiate requise.',
    diffStrideVsRoll: '🦶 Saut droit : idéal depuis le pont haut d’un grand bateau. 🔄 Bascule arrière : idéal depuis un semi-rigide bas sur l’eau.',
    steps: [
      { id: 1, title: '1. Signe OK (Signal)', desc: 'Échangez le signe de descente avec votre binôme' },
      { id: 2, title: '2. Orientation', desc: 'Repérez le rivage et vérifiez le cap au compas' },
      { id: 3, title: '3. Détendeur (Regulator)', desc: 'Passez du tuba au détendeur principal et respirez' },
      { id: 4, title: '4. Heure (Time)', desc: 'Vérifiez l’heure de départ sur votre ordinateur' },
      { id: 5, title: '5. Purge & Équilibrage', desc: 'Purgez le gilet tout en équilibrant vos oreilles' },
    ],
  },
};

export const EntryTransitionModal: React.FC<EntryTransitionModalProps> = ({
  lang = 'zh-TW',
  open,
  entryMethod,
  siteName,
  onCompleteEntry,
  onCancel,
}) => {
  const L = ENTRY_I18N[lang] || ENTRY_I18N['zh-TW'];
  const [enteredWater, setEnteredWater] = useState(false);
  const [checkedSteps, setCheckedSteps] = useState<number[]>([]);
  const [animLabel, setAnimLabel] = useState<string | null>(null);
  const [animProgress, setAnimProgress] = useState(0);
  const [animStyle, setAnimStyle] = useState<'giant-stride' | 'back-roll' | 'shore'>('giant-stride');

  useEffect(() => {
    if (!open) {
      setEnteredWater(false);
      setCheckedSteps([]);
      setAnimLabel(null);
      setAnimProgress(0);
    }
  }, [open]);

  if (!open) return null;

  const runEntryTransition = (label: string, boatStyle?: BoatEntryStyle) => {
    audioHaptics.playExhaleBubbles();
    setAnimStyle(entryMethod === 'shore' ? 'shore' : boatStyle ?? 'giant-stride');
    setAnimLabel(label);
    setAnimProgress(0);
    const start = performance.now();
    const duration = 2200; // 2.2s multi-keyframe cinematic entry cutscene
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
            {entryMethod === 'shore' ? <Waves size={18} color="#38bdf8" /> : <Anchor size={18} color="#38bdf8" />}
            <span>
              PolarBearDiving · {entryMethod === 'shore' ? L.shoreTitle : L.boatTitle}
            </span>
          </div>
          <span className="dc-badge">{siteName}</span>
        </div>

        <div
          style={{
            marginTop: 8,
            padding: '8px 10px',
            borderRadius: 10,
            background: 'rgba(15, 23, 42, 0.72)',
            border: '1px solid rgba(56, 189, 248, 0.25)',
            fontSize: '0.76rem',
            color: '#cbd5e1',
            lineHeight: 1.45,
          }}
        >
          <strong style={{ color: '#7dd3fc' }}>{L.diffTitle}</strong>
          <div style={{ marginTop: 3 }}>{L.diffShoreVsBoat}</div>
          <div style={{ marginTop: 3 }}>{L.diffStrideVsRoll}</div>
        </div>

        {animLabel ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12, padding: '10px 4px', textAlign: 'center' }}>
            {/* Cinematic Multi-Keyframe Water Entry Sequence (Ken-Burns + Bubbles + Sunbeams + Splash) */}
            {(() => {
              const p = animProgress / 100;
              const frameIdx = p < 0.34 ? 1 : p < 0.68 ? 2 : 3;
              const zoomScale = 1.0 + p * 0.14;
              const splashAlpha = p > 0.25 && p < 0.72 ? Math.sin(((p - 0.25) / 0.47) * Math.PI) : 0;
              const skyShiftPct = Math.min(48, Math.round(p * 42));
              const fallbackBg =
                animStyle === 'shore'
                  ? './images/encyclopedia/kelp_seagrass.jpg'
                  : './images/encyclopedia/whale_dolphin.jpg';
              return (
                <div
                  style={{
                    position: 'relative',
                    width: '100%',
                    aspectRatio: '16 / 9',
                    borderRadius: 14,
                    overflow: 'hidden',
                    border: '1.5px solid rgba(56, 189, 248, 0.55)',
                    background: 'linear-gradient(180deg, #0ea5e9 0%, #0369a1 38%, #04243d 100%)',
                    boxShadow: '0 14px 36px rgba(0, 0, 0, 0.55)',
                  }}
                >
                  {[1, 2, 3].map((idx) => {
                    const localP =
                      idx === 1
                        ? p < 0.34
                          ? 1
                          : Math.max(0, 1 - (p - 0.34) / 0.14)
                        : idx === 2
                          ? p < 0.24
                            ? 0
                            : p < 0.38
                              ? (p - 0.24) / 0.14
                              : p < 0.66
                                ? 1
                                : Math.max(0, 1 - (p - 0.66) / 0.14)
                          : p < 0.58
                            ? 0
                            : Math.min(1, (p - 0.58) / 0.14);
                    return (
                      <img
                        key={`${animStyle}-${idx}`}
                        src={`./images/animations/entry_${animStyle.replace('-', '_')}_${idx}.jpg`}
                        alt={animLabel}
                        onError={(e) => {
                          const img = e.currentTarget as HTMLImageElement;
                          if (!img.dataset.fallback) {
                            img.dataset.fallback = '1';
                            img.src = fallbackBg;
                          }
                        }}
                        style={{
                          position: 'absolute',
                          inset: 0,
                          width: '100%',
                          height: '100%',
                          objectFit: 'cover',
                          opacity: localP,
                          transform: `scale(${(zoomScale + (idx - 1) * 0.02).toFixed(3)}) translateY(${(-p * 6).toFixed(1)}%)`,
                          filter: `brightness(${(1.06 - p * 0.18).toFixed(2)}) saturate(1.14) contrast(1.06)`,
                          transition: 'opacity 0.18s linear, transform 0.12s linear',
                          display: 'block',
                        }}
                      />
                    );
                  })}
                  {/* Dynamic Underwater Descent Vignette & Sunbeam Veil */}
                  <div
                    style={{
                      position: 'absolute',
                      inset: 0,
                      background: `linear-gradient(180deg, rgba(186,230,253,${(0.32 - p * 0.12).toFixed(2)}) 0%, rgba(2,132,199,${(0.18 + p * 0.28).toFixed(2)}) ${Math.max(20, 62 - skyShiftPct)}%, rgba(2,12,27,${(0.28 + p * 0.52).toFixed(2)}) 100%)`,
                      pointerEvents: 'none',
                    }}
                  />
                  {/* Animated Diagonal Sun Rays */}
                  <div
                    style={{
                      position: 'absolute',
                      inset: '-10% 10% 0',
                      background:
                        'repeating-linear-gradient(108deg, transparent 0px, rgba(224,242,254,0.18) 24px, transparent 58px)',
                      transform: `translateX(${(p * 28 - 14).toFixed(1)}px)`,
                      opacity: Math.max(0.15, 0.72 - p * 0.35),
                      pointerEvents: 'none',
                    }}
                  />
                  {/* Dynamic Water Splash Burst */}
                  {splashAlpha > 0.02 && (
                    <div
                      style={{
                        position: 'absolute',
                        left: '50%',
                        top: '44%',
                        width: `${Math.round(80 + p * 180)}px`,
                        height: `${Math.round(28 + p * 54)}px`,
                        transform: 'translate(-50%, -50%)',
                        borderRadius: '50%',
                        border: '3px solid rgba(240,249,255,0.9)',
                        boxShadow: '0 0 28px rgba(224,242,254,0.9), inset 0 0 22px rgba(186,230,253,0.75)',
                        opacity: splashAlpha * 0.85,
                        pointerEvents: 'none',
                      }}
                    />
                  )}
                  {/* Rising Bubble Curtain */}
                  {[12, 23, 34, 46, 55, 67, 78, 88].map((leftPct, i) => (
                    <span
                      key={leftPct}
                      style={{
                        position: 'absolute',
                        left: `${leftPct}%`,
                        bottom: `${((p * 135 + i * 19) % 110) - 10}%`,
                        width: 6 + (i % 4) * 4,
                        height: 6 + (i % 4) * 4,
                        borderRadius: '50%',
                        border: '1.5px solid rgba(240,249,255,0.85)',
                        background:
                          'radial-gradient(circle at 30% 30%, rgba(255,255,255,0.85), rgba(56,189,248,0.12))',
                        opacity: p > 0.2 ? 0.82 : 0.22,
                        pointerEvents: 'none',
                      }}
                    />
                  ))}
                  {/* Stage Pill Badge */}
                  <div
                    style={{
                      position: 'absolute',
                      top: 8,
                      left: 10,
                      padding: '3px 9px',
                      borderRadius: 999,
                      background: 'rgba(2,16,28,0.78)',
                      border: '1px solid rgba(125,211,252,0.55)',
                      fontSize: '0.7rem',
                      fontWeight: 800,
                      color: '#bae6fd',
                    }}
                  >
                    {animStyle === 'shore' ? 'SHORE' : animStyle === 'back-roll' ? 'BACK-ROLL' : 'GIANT STRIDE'} · FRAME {frameIdx}/3
                  </div>
                </div>
              );
            })()}
            <strong style={{ fontSize: '0.96rem', color: '#7dd3fc' }}>{animLabel}</strong>
            <div style={{ width: '100%', height: 10, borderRadius: 999, background: 'rgba(15, 23, 42, 0.85)', overflow: 'hidden', border: '1px solid rgba(56, 189, 248, 0.4)' }}>
              <div
                style={{
                  width: `${animProgress}%`,
                  height: '100%',
                  background: 'linear-gradient(90deg, #0284c7, #38bdf8, #34d399)',
                  transition: 'width 0.05s linear',
                }}
              />
            </div>
            <span style={{ fontSize: '0.82rem', color: '#cbd5e1' }}>{L.animating} ({animProgress}%)</span>
          </div>
        ) : entryMethod === 'shore' ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginTop: 10 }}>
            {!enteredWater ? (
              <>
                <img
                  src="./images/animations/entry_shore_1.jpg"
                  alt={L.shoreTitle}
                  onError={(e) => {
                    (e.currentTarget as HTMLImageElement).style.display = 'none';
                  }}
                  style={{ width: '100%', aspectRatio: '16 / 9', objectFit: 'cover', borderRadius: 12, border: '1px solid rgba(56,189,248,0.35)', display: 'block' }}
                />
                <div className="dc-status-banner ok" style={{ justifyContent: 'center' }}>
                  <span>{L.shorePrompt}</span>
                </div>
                <button type="button" className="primary-dive-btn" onClick={handleShoreEnter}>
                  <Waves size={20} />
                  <span>{L.shoreBtn}</span>
                </button>
              </>
            ) : (
              <>
                <div className="dc-status-banner ok">
                  <CheckCircle2 size={16} />
                  <span>{L.shoreStepsReady}</span>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  {L.steps.map((st) => {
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
                  onClick={() => runEntryTransition(L.shoreAnim)}
                >
                  <Compass size={19} />
                  <span>
                    {checkedSteps.length >= 5
                      ? L.shoreDoneBtn
                      : L.shoreStartBtn(checkedSteps.length)}
                  </span>
                </button>
              </>
            )}
            <button type="button" className="ghost-btn" onClick={onCancel}>
              {L.backBtn}
            </button>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginTop: 10 }}>
            <div className="dc-status-banner ok" style={{ justifyContent: 'center' }}>
              <span>{L.boatPrompt}</span>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              <button
                type="button"
                className="option-card"
                style={{ textAlign: 'center', padding: '8px 8px 12px', cursor: 'pointer', overflow: 'hidden' }}
                onClick={() => runEntryTransition(L.giantStrideAnim, 'giant-stride')}
              >
                <img
                  src="./images/animations/entry_giant_stride_1.jpg"
                  alt={L.giantStride}
                  onError={(e) => {
                    (e.currentTarget as HTMLImageElement).style.display = 'none';
                  }}
                  style={{ width: '100%', aspectRatio: '16 / 9', objectFit: 'cover', borderRadius: 8, marginBottom: 6, display: 'block' }}
                />
                <Footprints size={22} color="#38bdf8" style={{ margin: '0 auto 4px' }} />
                <div style={{ fontWeight: 700, fontSize: '0.94rem' }}>{L.giantStride}</div>
                <p style={{ fontSize: '0.76rem', color: '#94a3b8', margin: '4px 0 0' }}>
                  {L.giantStrideDesc}
                </p>
              </button>

              <button
                type="button"
                className="option-card"
                style={{ textAlign: 'center', padding: '8px 8px 12px', cursor: 'pointer', overflow: 'hidden' }}
                onClick={() => runEntryTransition(L.backRollAnim, 'back-roll')}
              >
                <img
                  src="./images/animations/entry_back_roll_1.jpg"
                  alt={L.backRoll}
                  onError={(e) => {
                    (e.currentTarget as HTMLImageElement).style.display = 'none';
                  }}
                  style={{ width: '100%', aspectRatio: '16 / 9', objectFit: 'cover', borderRadius: 8, marginBottom: 6, display: 'block' }}
                />
                <RotateCcw size={22} color="#34d399" style={{ margin: '0 auto 4px' }} />
                <div style={{ fontWeight: 700, fontSize: '0.94rem' }}>{L.backRoll}</div>
                <p style={{ fontSize: '0.76rem', color: '#94a3b8', margin: '4px 0 0' }}>
                  {L.backRollDesc}
                </p>
              </button>
            </div>

            <button type="button" className="ghost-btn" onClick={onCancel}>
              {L.backBtn}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
