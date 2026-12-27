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
  {
    tag: 'Nitrox MOD',
    question: {
      'zh-TW': '使用高氧 EAN32（32% 氧氣）潛水時，以 PO₂ 1.4 bar 計算的最大操作深度（MOD）約為多少？',
      'zh-CN': '使用高氧 EAN32（32% 氧气）潜水时，以 PO₂ 1.4 bar 计算的最大操作深度（MOD）约为多少？',
      ja: 'エンリッチドエア EAN32（酸素32%）使用時、PO₂ 1.4 bar での最大行動水深（MOD）は約何m？',
      en: 'When diving Enriched Air EAN32 (32% O₂) at a max PO₂ of 1.4 bar, what is the approximate MOD?',
      fr: 'Avec du Nitrox EAN32 (32% O₂) à PO₂ max 1.4 bar, quelle est la profondeur maximale (MOD) ?',
    },
    options: {
      'zh-TW': ['約 33.7 米', '約 56.0 米', '約 18.0 米'],
      'zh-CN': ['约 33.7 米', '约 56.0 米', '约 18.0 米'],
      ja: ['約 33.7 m', '約 56.0 m', '約 18.0 m'],
      en: ['Approx. 33.7 m (111 ft)', 'Approx. 56.0 m (184 ft)', 'Approx. 18.0 m (60 ft)'],
      fr: ['Environ 33,7 m', 'Environ 56,0 m', 'Environ 18,0 m'],
    },
    correctIdx: 0,
    explanation: {
      'zh-TW': 'MOD = ((1.4 / 0.32) - 1) × 10 ≈ 33.75m，超過將面臨氧中毒風險。',
      'zh-CN': 'MOD = ((1.4 / 0.32) - 1) × 10 ≈ 33.75m，超过将面临氧中毒风险。',
      ja: 'MOD = ((1.4 / 0.32) - 1) × 10 ≈ 33.75m。これを超えると酸素中毒のリスクが高まります。',
      en: 'MOD = ((1.4 / 0.32) - 1) × 10 ≈ 33.75 m. Exceeding MOD increases CNS oxygen toxicity risk.',
      fr: 'MOD = ((1,4 / 0,32) - 1) × 10 ≈ 33,75 m. Au-delà, le risque d’hyperoxie augmente.',
    },
  },
  {
    tag: 'Safety Stop',
    question: {
      'zh-TW': '一般休閒潛水結束上升前，PADI 標準安全停留的深度與時間為何？',
      'zh-CN': '一般休闲潜水结束上升前，PADI 标准安全停留的深度与时间为何？',
      ja: '通常のレジャーダイブ浮上前に行う、PADI標準の安全停止の水深と時間は？',
      en: 'Before surfacing from a recreational dive, what is the standard PADI safety stop depth and duration?',
      fr: 'Avant de faire surface en plongée loisir, quels sont la profondeur et la durée du palier PADI ?',
    },
    options: {
      'zh-TW': ['5 米（15 英尺）停留 3 分鐘', '15 米停留 1 分鐘', '1 米停留 10 秒鐘'],
      'zh-CN': ['5 米（15 英尺）停留 3 分钟', '15 米停留 1 分钟', '1 米停留 10 秒钟'],
      ja: ['水深 5m で 3 分間', '水深 15m で 1 分間', '水深 1m で 10 秒間'],
      en: ['5 meters (15 ft) for 3 minutes', '15 meters for 1 minute', '1 meter for 10 seconds'],
      fr: ['5 mètres pour 3 minutes', '15 mètres pour 1 minute', '1 mètre pour 10 secondes'],
    },
    correctIdx: 0,
    explanation: {
      'zh-TW': '在 5m 停留 3 分鐘能有效讓體內微氣泡排出，大幅降低減壓病風險。',
      'zh-CN': '在 5m 停留 3 分钟能有效让体内微气泡排出，大幅降低减压病风险。',
      ja: '5mで3分間停止することで、体内の窒素気泡を安全に排出できます。',
      en: 'Pausing at 5m for 3 minutes allows silent nitrogen micro-bubbles to off-gas safely.',
      fr: 'Un palier de 3 minutes à 5m permet d’éliminer l’azote en toute sécurité.',
    },
  },
  {
    tag: 'CESA',
    question: {
      'zh-TW': '進行「有控制緊急游泳上升（CESA）」時，最重要的動作原則是什麼？',
      'zh-CN': '进行「有控制紧急游泳上升（CESA）」时，最重要的动作原则是什么？',
      ja: '「コントロールされた緊急スイミングアセント（CESA）」で最も重要な原則は？',
      en: 'During a Controlled Emergency Swimming Ascent (CESA), what is the single most critical rule?',
      fr: 'Lors d’une remontée d’urgence contrôlée (CESA), quelle est la règle vitale ?',
    },
    options: {
      'zh-TW': [
        '仰頭看水面，持續發出「啊——」的聲音保持吐氣、絕不憋氣',
        '全程緊閉嘴巴憋氣以免嗆水',
        '把調節器從嘴裡吐掉並快速拍打雙手',
      ],
      'zh-CN': [
        '仰头看水面，持续发出「啊——」的声音保持吐气、绝不憋气',
        '全程紧闭嘴巴憋气以免呛水',
        '把调节器从嘴里吐掉并快速拍打双手',
      ],
      ja: [
        '上を見てレギュレーターを咥えたまま「アー」と声を出し続け、息を止めない',
        '水を飲まないよう口を閉じて息を止める',
        'レギュレーターを外して手で水をかく',
      ],
      en: [
        'Keep regulator in, look up, and continuously exhale making an "Ahhhh" sound — never hold your breath',
        'Keep your mouth tightly shut and hold your breath',
        'Remove your regulator and wave both arms',
      ],
      fr: [
        'Garder le détendeur, regarder vers le haut et expirer en continu (« Ahhh ») sans jamais bloquer sa respiration',
        'Fermer la bouche et retenir sa respiration',
        'Retirer le détendeur et agiter les bras',
      ],
    },
    correctIdx: 0,
    explanation: {
      'zh-TW': '上升時氣體會膨脹，持續吐氣發出「啊」聲可防止肺部過度膨脹傷害。',
      'zh-CN': '上升时气体会膨胀，持续吐气发出「啊」声可防止肺部过度膨胀伤害。',
      ja: '浮上中は肺の空気が膨張するため、声を出し続けて肺の過膨張障害を防ぎます。',
      en: 'Expanding air during ascent requires a continuous open airway ("Ahhhh") to prevent lung overexpansion.',
      fr: 'L’air se dilate à la remontée : garder les voies aériennes ouvertes évite la surpression pulmonaire.',
    },
  },
  {
    tag: 'Buoyancy Trim',
    question: {
      'zh-TW': '接近脆弱珊瑚礁與沙地時，為什麼 PADI 推崇水平 Trim 與「蛙踢（Frog Kick）」？',
      'zh-CN': '接近脆弱珊瑚礁与沙地时，为什么 PADI 推崇水平 Trim 与「蛙踢（Frog Kick）」？',
      ja: 'サンゴ礁や砂地付近で、水平トリムと「フロッグキック」が推奨される理由は？',
      en: 'Why does PADI teach horizontal Trim and Frog Kick near fragile reefs and sandy bottoms?',
      fr: 'Pourquoi PADI recommande-t-il le Trim horizontal et le Frog Kick près des récifs et du sable ?',
    },
    options: {
      'zh-TW': [
        '水推力向後方水平排出，不會向下揚沙覆蓋珊瑚或踢斷礁石',
        '可以消耗更多空氣讓潛水更快結束',
        '讓雙腳垂直向下更容易踩到海底',
      ],
      'zh-CN': [
        '水推力向后方水平排出，不会向下扬沙覆盖珊瑚或踢断礁石',
        '可以消耗更多空气让潜水更快结束',
        '让双脚垂直向下更容易踩到海底',
      ],
      ja: [
        '推進力が水平後方へ抜けるため、砂を巻き上げずサンゴを傷つけないため',
        'より多くのエアを消費するため',
        '足を真下に垂らして海底に着地しやすくするため',
      ],
      en: [
        'Thrust is directed horizontally behind you, avoiding silt-outs and coral damage',
        'It burns air faster to shorten the dive',
        'It keeps your fins pointed straight down onto the seabed',
      ],
      fr: [
        'La poussée part horizontalement vers l’arrière, évitant de soulever le sable ou casser le corail',
        'Pour consommer plus d’air rapidement',
        'Pour garder les palmes dirigées vers le fond',
      ],
    },
    correctIdx: 0,
    explanation: {
      'zh-TW': '水平 Trim 搭配蛙踢能保護海洋生態、維持高能見度，並大幅節省耗氣。',
      'zh-CN': '水平 Trim 搭配蛙踢能保护海洋生态、维持高能见度，并大幅节省耗气。',
      ja: '水平トリム＋フロッグキックは環境保護・視界維持・エア節約に最も効果的です。',
      en: 'Horizontal Trim + Frog Kick protects marine life, keeps visibility crystal clear, and saves air.',
      fr: 'Le Trim horizontal + Frog Kick protège le récif, préserve la visibilité et économise l’air.',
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
