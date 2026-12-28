import React from 'react';
import { Eye, Waves } from 'lucide-react';
import { LanguageCode } from '../i18n/translations';

export type MaskClearStage =
  | 'none'
  | 'fog-crack'
  | 'fog-exhale'
  | 'flood-remove'
  | 'flood-replace'
  | 'flood-exhale';

interface MaskClearingOverlayProps {
  lang: LanguageCode;
  fogLevel: number; // 0..1
  floodLevel: number; // 0..1
  stage: MaskClearStage;
  onAdvanceStage: () => void;
}

interface MaskCopy {
  fogBadge: string;
  floodBadge: string;
  fogCrackTitle: string;
  fogCrackHint: string;
  fogCrackBtn: string;
  fogExhaleTitle: string;
  fogExhaleHint: string;
  fogExhaleBtn: string;
  floodRemoveTitle: string;
  floodRemoveHint: string;
  floodRemoveBtn: string;
  floodReplaceTitle: string;
  floodReplaceHint: string;
  floodReplaceBtn: string;
  floodExhaleTitle: string;
  floodExhaleHint: string;
  floodExhaleBtn: string;
}

const MASK_COPY: Record<LanguageCode, MaskCopy> = {
  'zh-TW': {
    fogBadge: '面鏡起霧',
    floodBadge: '面鏡進水',
    fogCrackTitle: '面鏡嚴重起霧！視野模糊中',
    fogCrackHint: '步驟 1/2：輕按面鏡上緣破開裙邊，讓少許海水流入涮洗霧氣',
    fogCrackBtn: '💧 破開裙邊涮鏡',
    fogExhaleTitle: '海水已涮洗內壁霧氣',
    fogExhaleHint: '步驟 2/2：按住面鏡上框並抬頭，用鼻子平穩吐氣排出積水',
    fogExhaleBtn: '💨 抬頭鼻吐氣排水',
    floodRemoveTitle: '面鏡大量進水！保持冷靜用嘴呼吸',
    floodRemoveHint: '步驟 1/3：確認調節器在口中，雙手摘下面鏡（面鏡脫著訓練）',
    floodRemoveBtn: '🤲 摘下面鏡（口呼吸）',
    floodReplaceTitle: '面鏡已摘下 — 保持穩定浮力',
    floodReplaceHint: '步驟 2/3：撥開頭髮並重新戴回面鏡，雙手壓緊面鏡上緣密封',
    floodReplaceBtn: '🥽 戴回面鏡並密封',
    floodExhaleTitle: '面鏡已重新密封定位',
    floodExhaleHint: '步驟 3/3：仰頭看著上方，持續用鼻子吐氣將積水完全排出',
    floodExhaleBtn: '💨 仰頭鼻吐氣排空',
  },
  'zh-CN': {
    fogBadge: '面镜起雾',
    floodBadge: '面镜进水',
    fogCrackTitle: '面镜严重起雾！视野模糊中',
    fogCrackHint: '步骤 1/2：轻按面镜上缘破开裙边，让少许海水流入涮洗雾气',
    fogCrackBtn: '💧 破开裙边涮镜',
    fogExhaleTitle: '海水已涮洗内壁雾气',
    fogExhaleHint: '步骤 2/2：按住面镜上框并抬头，用鼻子平稳吐气排出积水',
    fogExhaleBtn: '💨 抬头鼻吐气排水',
    floodRemoveTitle: '面镜大量进水！保持冷静用嘴呼吸',
    floodRemoveHint: '步骤 1/3：确认调节器在口中，双手摘下面镜（面镜脱著训练）',
    floodRemoveBtn: '🤲 摘下面镜（口呼吸）',
    floodReplaceTitle: '面镜已摘下 — 保持稳定浮力',
    floodReplaceHint: '步骤 2/3：拨开头发并重新戴回面镜，双手压紧面镜上缘密封',
    floodReplaceBtn: '🥽 戴回面镜并密封',
    floodExhaleTitle: '面镜已重新密封定位',
    floodExhaleHint: '步骤 3/3：仰头看着上方，持续用鼻子吐气将积水完全排出',
    floodExhaleBtn: '💨 仰头鼻吐气排空',
  },
  ja: {
    fogBadge: 'マスク曇り',
    floodBadge: 'マスク浸水',
    fogCrackTitle: 'マスクが曇っています！視界不良',
    fogCrackHint: '手順 1/2：マスク上部を軽く押して少量の水を入れ、レンズをすすぎます',
    fogCrackBtn: '💧 水を入れてすすぐ',
    fogExhaleTitle: 'レンズ内の曇りを洗い流しました',
    fogExhaleHint: '手順 2/2：上部フレームを押さえ上を向き、鼻から息を吐いて排水します',
    fogExhaleBtn: '💨 鼻から息を吐いて排水',
    floodRemoveTitle: 'マスク浸水！落ち着いて口呼吸を継続',
    floodRemoveHint: '手順 1/3：レギュレーターを咥えたまま両手でマスクを外します（脱着訓練）',
    floodRemoveBtn: '🤲 マスクを外す（口呼吸）',
    floodReplaceTitle: 'マスクを外しました — 中性浮力を維持',
    floodReplaceHint: '手順 2/3：髪をよけてマスクを再装着し、上部フレームを押さえ密閉します',
    floodReplaceBtn: '🥽 再装着して密閉',
    floodExhaleTitle: 'マスク再装着・密閉完了',
    floodExhaleHint: '手順 3/3：上を向き、鼻からゆっくり息を吐き出して水を完全に排出します',
    floodExhaleBtn: '💨 鼻から吐いて完全排水',
  },
  en: {
    fogBadge: 'Mask Fog',
    floodBadge: 'Mask Flood',
    fogCrackTitle: 'Mask Fogged Up! Low Visibility',
    fogCrackHint: 'Step 1/2: Gently crack the top mask skirt to let a little water rinse the glass',
    fogCrackBtn: '💧 Crack Skirt & Rinse',
    fogExhaleTitle: 'Water Rinsed the Fogged Lens',
    fogExhaleHint: 'Step 2/2: Press the top frame, tilt head up, and exhale steadily through your nose',
    fogExhaleBtn: '💨 Tilt Up & Exhale Nose',
    floodRemoveTitle: 'Mask Flooded! Breathe Calmly via Regulator',
    floodRemoveHint: 'Step 1/3: Keep breathing through your mouth, remove your mask completely (R&R drill)',
    floodRemoveBtn: '🤲 Remove Mask (Mouth Breath)',
    floodReplaceTitle: 'Mask Removed — Hold Calm Hover',
    floodReplaceHint: 'Step 2/3: Brush hair clear, replace mask smoothly, and press the top rim to seal',
    floodReplaceBtn: '🥽 Replace & Seal Mask',
    floodExhaleTitle: 'Mask Seated & Sealed',
    floodExhaleHint: 'Step 3/3: Look upward and exhale through your nose until all water clears out',
    floodExhaleBtn: '💨 Exhale Nose to Clear',
  },
  fr: {
    fogBadge: 'Buée masque',
    floodBadge: 'Masque inondé',
    fogCrackTitle: 'Masque embué ! Visibilité réduite',
    fogCrackHint: 'Étape 1/2 : Ouvrez légèrement le haut de la jupe pour rincer le verre',
    fogCrackBtn: '💧 Rincer la vitre',
    fogExhaleTitle: 'Buée rincée avec succès',
    fogExhaleHint: 'Étape 2/2 : Pressez le haut du masque, inclinez la tête et expirez par le nez',
    fogExhaleBtn: '💨 Expirer par le nez',
    floodRemoveTitle: 'Masque inondé ! Respirez calmement par la bouche',
    floodRemoveHint: 'Étape 1/3 : Gardez le détendeur en bouche et retirez le masque à deux mains',
    floodRemoveBtn: '🤲 Retirer le masque',
    floodReplaceTitle: 'Masque retiré — restez calme',
    floodReplaceHint: 'Étape 2/3 : Dégagez les cheveux, remettez le masque et pressez le bord supérieur',
    floodReplaceBtn: '🥽 Replacer et sceller',
    floodExhaleTitle: 'Masque repositionné',
    floodExhaleHint: 'Étape 3/3 : Regardez vers le haut et expirez par le nez pour vider toute l’eau',
    floodExhaleBtn: '💨 Vider par le nez',
  },
};

export const MaskClearingOverlay: React.FC<MaskClearingOverlayProps> = ({
  lang,
  fogLevel,
  floodLevel,
  stage,
  onAdvanceStage,
}) => {
  const showFog = fogLevel > 0.08;
  const showFlood = floodLevel > 0.04;
  const showCard = stage !== 'none';

  if (!showFog && !showFlood && !showCard) return null;

  const c = MASK_COPY[lang] ?? MASK_COPY.en;

  let badge = c.fogBadge;
  let title = c.fogCrackTitle;
  let hint = c.fogCrackHint;
  let btnLabel = c.fogCrackBtn;
  let isFlood = false;
  let stepPct = 50;

  if (stage === 'fog-exhale') {
    title = c.fogExhaleTitle;
    hint = c.fogExhaleHint;
    btnLabel = c.fogExhaleBtn;
    stepPct = 100;
  } else if (stage === 'flood-remove') {
    badge = c.floodBadge;
    title = c.floodRemoveTitle;
    hint = c.floodRemoveHint;
    btnLabel = c.floodRemoveBtn;
    isFlood = true;
    stepPct = 33;
  } else if (stage === 'flood-replace') {
    badge = c.floodBadge;
    title = c.floodReplaceTitle;
    hint = c.floodReplaceHint;
    btnLabel = c.floodReplaceBtn;
    isFlood = true;
    stepPct = 66;
  } else if (stage === 'flood-exhale') {
    badge = c.floodBadge;
    title = c.floodExhaleTitle;
    hint = c.floodExhaleHint;
    btnLabel = c.floodExhaleBtn;
    isFlood = true;
    stepPct = 100;
  }

  const waterHeightPct = Math.min(84, Math.max(0, Math.round(floodLevel * 82)));
  const blurPx = Math.min(10, fogLevel * 9.5);

  return (
    <>
      {/* Layer 1: Visual Fog & Rising Water ONLY on 3D underwater canvas (strictly BELOW HUD & TouchControls!) */}
      {(showFog || showFlood) && (
        <div
          aria-hidden="true"
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 4,
            pointerEvents: 'none',
            overflow: 'hidden',
          }}
        >
          {showFog && (
            <div
              style={{
                position: 'absolute',
                inset: 0,
                backdropFilter: `blur(${blurPx.toFixed(1)}px) brightness(${(1 + fogLevel * 0.14).toFixed(2)})`,
                WebkitBackdropFilter: `blur(${blurPx.toFixed(1)}px) brightness(${(1 + fogLevel * 0.14).toFixed(2)})`,
                background: `radial-gradient(ellipse at center, rgba(224,242,254,${(fogLevel * 0.24).toFixed(2)}) 18%, rgba(203,213,225,${(fogLevel * 0.56).toFixed(2)}) 72%, rgba(186,230,253,${(fogLevel * 0.72).toFixed(2)}) 100%)`,
                transition: 'backdrop-filter 0.35s ease, background 0.35s ease',
              }}
            />
          )}

          {showFlood && (
            <div
              style={{
                position: 'absolute',
                left: 0,
                right: 0,
                bottom: 0,
                height: `${waterHeightPct}%`,
                background:
                  'linear-gradient(180deg, rgba(125,211,252,0.52) 0%, rgba(14,116,144,0.46) 14%, rgba(6,78,107,0.58) 100%)',
                borderTop: '3px solid rgba(224,242,254,0.88)',
                boxShadow: 'inset 0 12px 24px rgba(186,230,253,0.45), 0 -4px 18px rgba(56,189,248,0.55)',
                backdropFilter: 'blur(2.5px) saturate(1.18)',
                WebkitBackdropFilter: 'blur(2.5px) saturate(1.18)',
                transition: 'height 0.45s cubic-bezier(0.22, 1, 0.36, 1)',
              }}
            >
              <div
                style={{
                  position: 'absolute',
                  top: -8,
                  left: '-10%',
                  right: '-10%',
                  height: 16,
                  background:
                    'repeating-linear-gradient(90deg, rgba(224,242,254,0.6) 0px, rgba(56,189,248,0.18) 28px, rgba(224,242,254,0.6) 56px)',
                  borderRadius: '50%',
                  filter: 'blur(2px)',
                  animation: 'maskWaveSlide 2.6s linear infinite',
                }}
              />
              {[14, 29, 47, 63, 78, 89].map((lp, idx) => (
                <span
                  key={lp}
                  style={{
                    position: 'absolute',
                    left: `${lp}%`,
                    bottom: `${8 + (idx % 3) * 18}%`,
                    width: 7 + (idx % 3) * 4,
                    height: 7 + (idx % 3) * 4,
                    borderRadius: '50%',
                    border: '1.5px solid rgba(224,242,254,0.75)',
                    background: 'radial-gradient(circle at 30% 30%, rgba(255,255,255,0.65), rgba(125,211,252,0.1))',
                    animation: `maskBubbleRise ${2.2 + (idx % 3) * 0.6}s ease-in infinite`,
                    animationDelay: `${idx * 0.25}s`,
                  }}
                />
              ))}
            </div>
          )}
        </div>
      )}

      {/* Layer 2: Crisp Interactive PADI Defog / Flood Clearing Action Card (ALWAYS above fog & unblurred!) */}
      {showCard && (
        <div
          style={{
            position: 'fixed',
            left: '50%',
            bottom: 'clamp(138px, 23vh, 210px)',
            transform: 'translateX(-50%)',
            zIndex: 35,
            width: 'min(360px, 90vw)',
            padding: '12px 14px',
            borderRadius: 14,
            background: isFlood ? 'rgba(7, 30, 52, 0.94)' : 'rgba(15, 23, 42, 0.94)',
            border: isFlood ? '1.5px solid rgba(56, 189, 248, 0.9)' : '1.5px solid rgba(226, 232, 240, 0.8)',
            boxShadow: '0 14px 36px rgba(0, 0, 0, 0.58)',
            color: '#f0f9ff',
            pointerEvents: 'auto',
            display: 'flex',
            flexDirection: 'column',
            gap: 8,
            backdropFilter: 'blur(10px)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
                padding: '2px 8px',
                borderRadius: 999,
                fontSize: '0.72rem',
                fontWeight: 800,
                background: isFlood ? 'rgba(14,165,233,0.32)' : 'rgba(203,213,225,0.26)',
                color: isFlood ? '#bae6fd' : '#f8fafc',
              }}
            >
              {isFlood ? <Waves size={13} /> : <Eye size={13} />}
              {badge}
            </span>
            <span style={{ fontSize: '0.7rem', color: '#7dd3fc', fontWeight: 700 }}>{stepPct}%</span>
          </div>
          <div style={{ fontSize: '0.88rem', fontWeight: 800, lineHeight: 1.3 }}>{title}</div>
          <div style={{ fontSize: '0.76rem', color: '#cbd5e1', lineHeight: 1.4 }}>{hint}</div>
          <div style={{ height: 5, borderRadius: 999, background: 'rgba(148,163,184,0.25)', overflow: 'hidden' }}>
            <div
              style={{
                width: `${stepPct}%`,
                height: '100%',
                background: isFlood
                  ? 'linear-gradient(90deg, #0284c7, #38bdf8, #34d399)'
                  : 'linear-gradient(90deg, #94a3b8, #e0f2fe, #34d399)',
                transition: 'width 0.3s ease',
              }}
            />
          </div>
          <button
            type="button"
            onClick={onAdvanceStage}
            style={{
              width: '100%',
              padding: '9px 12px',
              borderRadius: 10,
              border: 'none',
              background: isFlood
                ? 'linear-gradient(90deg, #0284c7, #0ea5e9)'
                : 'linear-gradient(90deg, #0891b2, #38bdf8)',
              color: '#ffffff',
              fontSize: '0.84rem',
              fontWeight: 800,
              cursor: 'pointer',
              boxShadow: '0 4px 14px rgba(14,165,233,0.4)',
            }}
          >
            {btnLabel}
          </button>
        </div>
      )}

      <style>{`
        @keyframes maskWaveSlide {
          0% { transform: translateX(0); }
          100% { transform: translateX(56px); }
        }
        @keyframes maskBubbleRise {
          0% { transform: translateY(0) scale(0.8); opacity: 0.7; }
          100% { transform: translateY(-110px) scale(1.25); opacity: 0; }
        }
      `}</style>
    </>
  );
};
