import React, { useMemo, useState } from 'react';
import { Award, CheckCircle2, GraduationCap, X } from 'lucide-react';
import { LanguageCode, Translations, getLangForT } from '../i18n/translations';
import { audioHaptics } from '../engine/audioHaptics';

interface PadiSkillModalProps {
  t: Translations;
  onComplete: (passed: boolean, tag: string) => void;
  onClose: () => void;
}

interface SkillScenario {
  tag: string;
  question: Record<LanguageCode, string>;
  options: Record<LanguageCode, [string, string, string]>;
  correctIdx: number;
  explanation: Record<LanguageCode, string>;
}

const SCENARIOS: SkillScenario[] = [
  {
    tag: 'Mask Clear',
    question: {
      'zh-TW': '水下面鏡進水時，正確的 PADI 面鏡排水步驟是什麼？',
      'zh-CN': '水下面镜进水时，正确的 PADI 面镜排水步骤是什么？',
      ja: '水中でマスクに水が入った場合、正しいPADIマスククリアの手順は？',
      en: 'When water floods your mask underwater, what is the correct PADI mask-clearing technique?',
      fr: 'Lorsque votre masque se remplit d’eau sous l’eau, quelle est la bonne technique PADI ?',
    },
    options: {
      'zh-TW': [
        '按住面鏡上緣、微抬頭並用鼻子緩慢吐氣',
        '用嘴巴大口吸氣並拔掉面鏡',
        '立刻快速上浮到水面處理',
      ],
      'zh-CN': [
        '按住面镜上缘、微抬头并用鼻子缓慢吐气',
        '用嘴巴大口吸气并拔掉面镜',
        '立刻快速上浮到水面处理',
      ],
      ja: [
        'マスク上枠を押さえ、少し上を向いて鼻からゆっくり息を吐く',
        '口から大きく吸ってマスクを外す',
        'すぐに水面へ急浮上する',
      ],
      en: [
        'Press the top frame, tilt head slightly up, and exhale steadily through your nose',
        'Inhale deeply and pull the mask completely off',
        'Ascend rapidly to the surface immediately',
      ],
      fr: [
        'Appuyer sur le haut du masque, lever légèrement la tête et expirer par le nez',
        'Inspirer fort et retirer complètement le masque',
        'Remonter rapidement en surface immédiatement',
      ],
    },
    correctIdx: 0,
    explanation: {
      'zh-TW': '輕壓面鏡上緣形成氣密，用鼻吐氣即可將積水從下緣排出。',
      'zh-CN': '轻压面镜上缘形成气密，用鼻吐气即可将积水从下缘排出。',
      ja: '上枠を押さえて鼻から吐くことで、下側から水が綺麗に抜けます。',
      en: 'Pressing the top frame seals it while exhaling through your nose pushes water out the bottom skirt.',
      fr: 'Maintenir le haut du masque étanche tout en expirant par le nez chasse l’eau par le bas.',
    },
  },
  {
    tag: 'Out of Air',
    question: {
      'zh-TW': '水下發現自己或潛伴氣源耗盡時，第一優先應採取什麼動作？',
      'zh-CN': '水下发现自己或潜伴气源耗尽时，第一优先应采取什么动作？',
      ja: '水中で自分またはバディがエア切れになった場合、最優先の対処法は？',
      en: 'If you or your buddy runs out of air underwater, what is the primary PADI response?',
      fr: 'Si vous ou votre binôme êtes à court d’air sous l’eau, quelle est la priorité PADI ?',
    },
    options: {
      'zh-TW': [
        '向潛伴打出沒氣手勢，使用潛伴的備用二級頭（Octopus）共享氣源並平穩上升',
        '憋氣直接踢蛙鞋衝向水面',
        '把配重帶丟掉但繼續留在水底',
      ],
      'zh-CN': [
        '向潜伴打出没气手势，使用潜伴的备用二级头（Octopus）共享气源并平稳上升',
        '憋气直接踢脚蹼冲向水面',
        '把配重带丢掉但继续留在水底',
      ],
      ja: [
        'バディにエア切れ合図を送り、オクトパスでエアを共有して安全に浮上する',
        '息を止めて急いで水面へ泳ぎ上がる',
        'ウエイトを捨てて水底に留まる',
      ],
      en: [
        'Signal Out-of-Air to your buddy, secure their Alternate Air Source (Octopus), and ascend calmly',
        'Hold your breath and swim rapidly to the surface',
        'Drop your weights and stay at the bottom',
      ],
      fr: [
        'Signaler panne d’air au binôme, prendre son Octopus et remonter calmement',
        'Retenir sa respiration et nager vite vers la surface',
        'Larguer les plombs et rester au fond',
      ],
    },
    correctIdx: 0,
    explanation: {
      'zh-TW': '永遠保持呼吸道暢通，切勿憋氣上升，優先向潛伴請求備用二級頭。',
      'zh-CN': '永远保持呼吸道畅通，切勿憋气上升，优先向潜伴请求备用二级头。',
      ja: '決して息を止めず、バディのオクトパスを使って落ち着いて浮上します。',
      en: 'Never hold your breath while ascending; always share air via your buddy’s alternate air source first.',
      fr: 'Ne retenez jamais votre souffle à la remontée ; partagez l’air avec l’Octopus du binôme.',
    },
  },
  {
    tag: 'Lost Buddy',
    question: {
      'zh-TW': '水下與潛伴失散時，標準的 PADI 處理原則為何？',
      'zh-CN': '水下与潜伴失散时，标准的 PADI 处理原则为何？',
      ja: '水中でバディとはぐれた場合、標準的なPADIの手順は？',
      en: 'If you become separated from your buddy underwater, what is the standard PADI procedure?',
      fr: 'Si vous perdez votre binôme sous l’eau, quelle est la procédure standard PADI ?',
    },
    options: {
      'zh-TW': [
        '原地環顧搜尋不超過 1 分鐘，未果則控制安全速率上浮至水面會合',
        '獨自繼續完成整趟潛水直到氣瓶用完',
        '立刻向下潛到最深處尋找',
      ],
      'zh-CN': [
        '原地环顾搜寻不超过 1 分钟，未果则控制安全速率上浮至水面会合',
        '独自继续完成整趟潜水直到气瓶用完',
        '立刻向下潜到最深处寻找',
      ],
      ja: [
        '周囲を1分以内探し、見つからなければ安全速度で水面へ浮上して合流する',
        '残圧がなくなるまで一人で潜り続ける',
        'さらに深く潜降して探す',
      ],
      en: [
        'Look around for no more than 1 minute, then ascend at a safe rate to reunite at the surface',
        'Continue diving alone until your tank is low',
        'Descend deeper to search the seabed',
      ],
      fr: [
        'Chercher 1 minute maximum autour de soi, puis remonter prudemment pour se retrouver en surface',
        'Continuer la plongée seul jusqu’à la réserve',
        'Descendre plus profondément pour chercher',
      ],
    },
    correctIdx: 0,
    explanation: {
      'zh-TW': '搜尋最多 1 分鐘（同時留意泡泡與手電筒光束），找不到即安全上浮水面會合。',
      'zh-CN': '搜寻最多 1 分钟（同时留意泡泡与手电筒光束），找不到即安全上浮水面会合。',
      ja: '1分以内の捜索で見つからない場合は、水面で合流するのが鉄則です。',
      en: 'Search for up to 1 minute looking for bubbles/lights, then make a safe controlled ascent to meet on the surface.',
      fr: 'Cherchez max 1 minute (bulles/phare), puis remontez en sécurité pour vous retrouver en surface.',
    },
  },
  {
    tag: 'Ear Squeeze',
    question: {
      'zh-TW': '下潛時感到耳朵疼痛擠壓（Ear Squeeze），應該怎麼做？',
      'zh-CN': '下潜时感到耳朵疼痛挤压（Ear Squeeze），应该怎么做？',
      ja: '潜降中に耳の痛み・圧迫感を感じた場合、どう対処すべきですか？',
      en: 'If you feel ear discomfort or squeeze while descending, what should you do?',
      fr: 'Si vous ressentez une douleur d’oreille à la descente, que devez-vous faire ?',
    },
    options: {
      'zh-TW': [
        '立即停止下潛、略微上浮 1–2 米並溫和做耳壓平衡',
        '用力快速下潛撐過去',
        '摘下面鏡用力擤鼻涕',
      ],
      'zh-CN': [
        '立即停止下潜、略微上浮 1–2 米并温和做耳压平衡',
        '用力快速下潜撑过去',
        '摘下面镜用力擤鼻涕',
      ],
      ja: [
        '直ちに潜降を止め、1〜2m少し浮上してから優しく耳抜きを行う',
        '気にせず素早く潜降を続ける',
        'マスクを外して強く鼻をかむ',
      ],
      en: [
        'Stop descending immediately, ascend 1–2m slightly, and equalize gently',
        'Descend faster to push past the pressure',
        'Remove your mask and blow forcefully',
      ],
      fr: [
        'Arrêter la descente, remonter de 1–2m et équilibrer doucement',
        'Descendre plus vite pour passer le cap',
        'Enlever le masque et souffler fort',
      ],
    },
    correctIdx: 0,
    explanation: {
      'zh-TW': '不可強行下潛！稍微上浮減輕壓差後再溫和平衡，避免耳膜受傷。',
      'zh-CN': '不可强行下潜！稍微上浮减轻压差后再温和平衡，避免耳膜受伤。',
      ja: '無理な潜降は厳禁。少し水深を浅くしてから優しく耳抜きを行います。',
      en: 'Never force a descent! Ascending slightly reduces pressure differential so you can equalize safely.',
      fr: 'Ne forcez jamais la descente ; remonter légèrement facilite l’équilibrage sans traumatisme.',
    },
  },
];

const MODAL_LABELS: Record<LanguageCode, { title: string; passBtn: string; wrongHint: string }> = {
  'zh-TW': {
    title: '🎓 PADI 水下實技測驗 (單次潛水限 1 次)',
    passBtn: '確認並領取獎勵',
    wrongHint: '❌ 再想想！正確做法如下：',
  },
  'zh-CN': {
    title: '🎓 PADI 水下实技测验 (单次潜水限 1 次)',
    passBtn: '确认并领取奖励',
    wrongHint: '❌ 再想想！正确做法如下：',
  },
  ja: {
    title: '🎓 PADI 水中スキルテスト (1ダイブ1回)',
    passBtn: '確認して報酬を受け取る',
    wrongHint: '❌ 正しい手順はこちら：',
  },
  en: {
    title: '🎓 PADI Underwater Skill Check (Once / Dive)',
    passBtn: 'Confirm & Claim Reward',
    wrongHint: '❌ Not quite — correct PADI procedure:',
  },
  fr: {
    title: '🎓 Test de Compétence PADI (1 fois / plongée)',
    passBtn: 'Confirmer et Recevoir',
    wrongHint: '❌ Pas tout à fait — procédure PADI :',
  },
};

export const PadiSkillModal: React.FC<PadiSkillModalProps> = ({ t, onComplete, onClose }) => {
  const lang = getLangForT(t);
  const lbl = MODAL_LABELS[lang];
  const scenario = useMemo(() => SCENARIOS[Math.floor(Math.random() * SCENARIOS.length)], []);
  const [picked, setPicked] = useState<number | null>(null);
  const passed = picked === scenario.correctIdx;

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="modal-card"
        style={{ maxWidth: 460 }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <GraduationCap size={19} color="#38bdf8" />
            <h3 style={{ margin: 0, fontSize: '0.96rem' }}>{lbl.title}</h3>
          </div>
          <button type="button" className="icon-close" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <div style={{ fontSize: '0.92rem', fontWeight: 700, color: '#e0f2fe', lineHeight: 1.5, marginBottom: 12 }}>
          {scenario.question[lang]}
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {scenario.options[lang].map((opt, idx) => {
            const isSelected = picked === idx;
            const isRight = idx === scenario.correctIdx;
            let bg = 'rgba(15, 23, 42, 0.72)';
            let border = 'rgba(56, 189, 248, 0.35)';
            if (picked !== null) {
              if (isRight) {
                bg = 'rgba(6, 78, 59, 0.75)';
                border = '#34d399';
              } else if (isSelected) {
                bg = 'rgba(127, 29, 29, 0.75)';
                border = '#f87171';
              }
            }
            return (
              <button
                key={idx}
                type="button"
                disabled={picked !== null}
                onClick={() => {
                  setPicked(idx);
                  if (idx === scenario.correctIdx) {
                    audioHaptics.playDiscoveryChime();
                  } else {
                    audioHaptics.triggerHaptic([40, 40]);
                  }
                }}
                style={{
                  textAlign: 'left',
                  padding: '10px 12px',
                  borderRadius: 10,
                  border: `1px solid ${border}`,
                  background: bg,
                  color: '#f8fafc',
                  fontSize: '0.84rem',
                  lineHeight: 1.4,
                  cursor: picked === null ? 'pointer' : 'default',
                }}
              >
                {opt}
              </button>
            );
          })}
        </div>

        {picked !== null && (
          <div
            style={{
              marginTop: 12,
              padding: '10px 12px',
              borderRadius: 10,
              background: passed ? 'rgba(6, 78, 59, 0.45)' : 'rgba(113, 63, 18, 0.45)',
              border: `1px solid ${passed ? '#34d399' : '#fbbf24'}`,
              fontSize: '0.82rem',
              color: '#e2e8f0',
              lineHeight: 1.45,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 800, marginBottom: 4, color: passed ? '#6ee7b7' : '#fde047' }}>
              {passed ? <CheckCircle2 size={16} /> : <Award size={16} />}
              <span>{passed ? '+80 pts · +40 Coins' : `${lbl.wrongHint} (+20 pts)`}</span>
            </div>
            <div>{scenario.explanation[lang]}</div>
            <button
              type="button"
              className="primary-dive-btn"
              style={{ marginTop: 10 }}
              onClick={() => onComplete(passed, scenario.tag)}
            >
              {lbl.passBtn}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
