import { LanguageCode } from './translations';

export type HandSignalId =
  | 'ok'
  | 'up'
  | 'down'
  | 'air-check'
  | 'half-air'
  | 'low-air'
  | 'problem'
  | 'look';

export interface HandSignalCopy {
  label: string;
  title: string;
  gestureHowTo: string;
  meaning: string;
}

export interface HandSignalDef {
  id: HandSignalId;
  icon: string;
  imageFile: string;
  photoUrl?: string;
  isAirSignal?: boolean;
  copy: Record<LanguageCode, HandSignalCopy>;
}

export interface HandSignalUiLabels {
  cardHeader: string;
  howToLabel: string;
  meaningLabel: string;
  liveTankLabel: string;
  closeLabel: string;
  allSignalsLabel: string;
}

export const HAND_SIGNAL_UI: Record<LanguageCode, HandSignalUiLabels> = {
  'zh-TW': {
    cardHeader: 'PADI 水下手勢教學圖卡',
    howToLabel: '手勢動作',
    meaningLabel: '水下含意',
    liveTankLabel: '目前即時氣瓶殘壓',
    closeLabel: '關閉',
    allSignalsLabel: '快速切換手勢',
  },
  'zh-CN': {
    cardHeader: 'PADI 水下手势教学图卡',
    howToLabel: '手势动作',
    meaningLabel: '水下含义',
    liveTankLabel: '当前实时气瓶残压',
    closeLabel: '关闭',
    allSignalsLabel: '快速切换手势',
  },
  ja: {
    cardHeader: 'PADI 水中ハンドシグナル図解',
    howToLabel: '手の形・動作',
    meaningLabel: '水中の意味',
    liveTankLabel: '現在の残圧',
    closeLabel: '閉じる',
    allSignalsLabel: 'シグナル切替',
  },
  en: {
    cardHeader: 'PADI Hand Signal Visual Guide',
    howToLabel: 'How to Sign',
    meaningLabel: 'Meaning',
    liveTankLabel: 'Live Tank Pressure',
    closeLabel: 'Close',
    allSignalsLabel: 'Switch Signal',
  },
  fr: {
    cardHeader: 'Guide Visuel Signes PADI',
    howToLabel: 'Geste',
    meaningLabel: 'Signification',
    liveTankLabel: 'Pression Actuelle',
    closeLabel: 'Fermer',
    allSignalsLabel: 'Changer de signe',
  },
};

export const HAND_SIGNALS: HandSignalDef[] = [
  {
    id: 'ok',
    icon: '👌',
    imageFile: 'signal_ok.jpg',
    photoUrl: 'https://commons.wikimedia.org/wiki/Special:FilePath/Dive_hand_signal_OK_1.png?width=480',
    copy: {
      'zh-TW': {
        label: '👌 OK',
        title: 'OK / 你好嗎？我很好',
        gestureHowTo: '拇指與食指扣成圓圈，其餘三指自然張開朝上。',
        meaning: '詢問潛伴狀況是否正常，或回覆「一切正常」。',
      },
      'zh-CN': {
        label: '👌 OK',
        title: 'OK / 你好吗？我很好',
        gestureHowTo: '拇指与食指扣成圆圈，其余三指自然张开朝上。',
        meaning: '询问潜伴状况是否正常，或回复「一切正常」。',
      },
      ja: {
        label: '👌 OK',
        title: 'OK / 大丈夫？大丈夫！',
        gestureHowTo: '親指と人差し指で丸を作り、他の3本を上に広げます。',
        meaning: 'バディへの確認、または「問題ありません」の返答。',
      },
      en: {
        label: '👌 OK',
        title: 'OK / Are you OK? I am OK',
        gestureHowTo: 'Touch thumb and index finger in a circle with the other three fingers spread upright.',
        meaning: 'Ask your buddy if they are fine, or confirm that everything is good.',
      },
      fr: {
        label: '👌 OK',
        title: 'OK / Tout va bien ?',
        gestureHowTo: 'Pouce et index joints en cercle, les trois autres doigts ouverts vers le haut.',
        meaning: 'Demander si tout va bien ou confirmer que tout est normal.',
      },
    },
  },
  {
    id: 'air-check',
    icon: '⛽',
    imageFile: 'signal_air_check.jpg',
    photoUrl: 'https://commons.wikimedia.org/wiki/Special:FilePath/Dive_hand_signal_Pressure.png?width=480',
    isAirSignal: true,
    copy: {
      'zh-TW': {
        label: '⛽ 問殘壓',
        title: '殘壓詢問（你還剩多少氣？）',
        gestureHowTo: '一手掌心攤平朝上，另一手食指與中指併攏輕拍掌心。',
        meaning: '詢問潛伴目前的氣瓶殘壓數值，確認是否需要返航或結束潛水。',
      },
      'zh-CN': {
        label: '⛽ 问残压',
        title: '残压询问（你还剩多少气？）',
        gestureHowTo: '一手掌心摊平朝上，另一手食指与中指并拢轻拍掌心。',
        meaning: '询问潜伴当前的气瓶残压数值，确认是否需要返航或结束潜水。',
      },
      ja: {
        label: '⛽ 残圧確認',
        title: '残圧チェック（空気は残りいくつ？）',
        gestureHowTo: '片手のひらを上にして開き、もう片方の人差し指と中指で手のひらを軽く叩きます。',
        meaning: 'バディのタンク残圧を確認し、引き返し判断に使います。',
      },
      en: {
        label: '⛽ Air?',
        title: 'How Much Air Do You Have?',
        gestureHowTo: 'Tap the flat open palm of your left hand twice with the index and middle fingers of your right hand.',
        meaning: 'Ask your buddy to check their SPG and report remaining tank pressure.',
      },
      fr: {
        label: '⛽ Air ?',
        title: 'Combien d’air te reste-t-il ?',
        gestureHowTo: 'Tapotez la paume ouverte de la main gauche avec l’index et le majeur de la main droite.',
        meaning: 'Demander à votre binôme sa pression de bloc restante.',
      },
    },
  },
  {
    id: 'half-air',
    icon: '✋',
    imageFile: 'signal_half_air.jpg',
    isAirSignal: true,
    copy: {
      'zh-TW': {
        label: '✋ 半氣 100b',
        title: '剩餘一半氣量（約 100 bar / 1500 psi）',
        gestureHowTo: '左手掌心朝下水平攤平，右手掌直立頂住左手心下方形成「T」字形。',
        meaning: '回報氣瓶剩餘約一半（100 bar），多數潛水計畫此時準備折返。',
      },
      'zh-CN': {
        label: '✋ 半气 100b',
        title: '剩余一半气量（约 100 bar / 1500 psi）',
        gestureHowTo: '左手掌心朝下水平摊平，右手掌直立顶住左手心下方形成「T」字形。',
        meaning: '回报气瓶剩余约一半（100 bar），多数潜水计划此时准备折返。',
      },
      ja: {
        label: '✋ 半分 100b',
        title: '残圧半分（約100 bar / 1500 psi）',
        gestureHowTo: '左手を水平にかざし、その中央に右手を垂直に当てて「T」の形を作ります。',
        meaning: 'タンク残量が半分であることを知らせ、折り返しの目安にします。',
      },
      en: {
        label: '✋ 100 bar',
        title: 'Half Air Remaining (~100 bar / 1500 psi)',
        gestureHowTo: 'Hold one hand flat horizontally and press the flat palm of the other vertically beneath it to form a clear T-shape.',
        meaning: 'Report half cylinder pressure — standard turnaround point for most dives.',
      },
      fr: {
        label: '✋ 100 bar',
        title: 'Mi-pression (~100 bar / 1500 psi)',
        gestureHowTo: 'Une main à plat horizontalement, l’autre main verticale en dessous formant un T.',
        meaning: 'Indiquer qu’il reste la moitié du bloc — moment habituel de demi-tour.',
      },
    },
  },
  {
    id: 'low-air',
    icon: '✊',
    imageFile: 'signal_low_air.jpg',
    photoUrl: 'https://commons.wikimedia.org/wiki/Special:FilePath/Dive_hand_signal_Reserve.png?width=480',
    isAirSignal: true,
    copy: {
      'zh-TW': {
        label: '✊ 低氣 50b',
        title: '低殘壓警示（約 50 bar / 700 psi 備用氣）',
        gestureHowTo: '單手緊握拳頭並用力抵在胸口中央，眼神直視潛伴確認。',
        meaning: '進入備用殘壓警戒！必須立刻向潛伴靠攏並開始安全上升與 5m 停留。',
      },
      'zh-CN': {
        label: '✊ 低气 50b',
        title: '低残压警示（约 50 bar / 700 psi 备用气）',
        gestureHowTo: '单手紧握拳头并用力抵在胸口中央，眼神直视潜伴确认。',
        meaning: '进入备用残压警戒！必须立刻向潜伴靠拢并开始安全上升与 5m 停留。',
      },
      ja: {
        label: '✊ 残圧少 50b',
        title: '残圧低下（約50 bar / 700 psi リザーブ）',
        gestureHowTo: '握った拳を胸の中央に強く当て、バディとしっかり目を合わせます。',
        meaning: '残圧警戒域です。ただちにバディと合流し、安全停止に向けて浮上開始します。',
      },
      en: {
        label: '✊ 50 bar',
        title: 'Low Air Warning (~50 bar / 700 psi Reserve)',
        gestureHowTo: 'Press a closed clenched fist firmly against the center of your chest while maintaining eye contact.',
        meaning: 'Reserve pressure reached! Join your buddy immediately and begin controlled ascent.',
      },
      fr: {
        label: '✊ 50 bar',
        title: 'Réserve d’Air (~50 bar / 700 psi)',
        gestureHowTo: 'Appuyez fermement le poing fermé au centre de la poitrine en regardant votre binôme.',
        meaning: 'Pression de réserve atteinte ! Regroupez-vous et amorcez la remontée contrôlée.',
      },
    },
  },
  {
    id: 'up',
    icon: '👍',
    imageFile: 'signal_up.jpg',
    photoUrl: 'https://commons.wikimedia.org/wiki/Special:FilePath/Dive_hand_signal_Ascend.png?width=480',
    copy: {
      'zh-TW': {
        label: '👍 上升',
        title: '上升 / 準備結束潛水',
        gestureHowTo: '握拳將大拇指筆直朝上（注意：此手勢不代表「讚！」）。',
        meaning: '通知潛伴準備緩慢上升至安全停留深度或返回水面。',
      },
      'zh-CN': {
        label: '👍 上升',
        title: '上升 / 准备结束潜水',
        gestureHowTo: '握拳将大拇指笔直朝上（注意：此手势不代表「赞！」）。',
        meaning: '通知潜伴准备缓慢上升至安全停留深度或返回水面。',
      },
      ja: {
        label: '👍 浮上',
        title: '浮上 / ダイブ終了',
        gestureHowTo: '拳を握り親指をまっすぐ上に向けます（「いいね！」ではありません）。',
        meaning: '安全停止水深または水面へ向かってゆっくり浮上を開始する合図。',
      },
      en: {
        label: '👍 Up',
        title: 'Ascend / End Dive',
        gestureHowTo: 'Make a fist with your thumb pointing straight up (never used to mean "good job").',
        meaning: 'Signal your buddy to ascend slowly toward the safety stop or surface.',
      },
      fr: {
        label: '👍 Monter',
        title: 'Remonter / Fin de plongée',
        gestureHowTo: 'Poing fermé, pouce pointé droit vers le haut (ne signifie pas "bravo").',
        meaning: 'Indiquer à votre binôme d’amorcer la remontée contrôlée.',
      },
    },
  },
  {
    id: 'down',
    icon: '👎',
    imageFile: 'signal_down.jpg',
    photoUrl: 'https://commons.wikimedia.org/wiki/Special:FilePath/Dive_hand_signal_Descend.png?width=480',
    copy: {
      'zh-TW': {
        label: '👎 下潛',
        title: '下潛 / 往深處移動',
        gestureHowTo: '握拳將大拇指筆直朝下。',
        meaning: '通知潛伴準備排氣並控制耳壓平衡緩慢下潛。',
      },
      'zh-CN': {
        label: '👎 下潜',
        title: '下潜 / 往深处移动',
        gestureHowTo: '握拳将大拇指笔直朝下。',
        meaning: '通知潜伴准备排气并控制耳压平衡缓慢下潜。',
      },
      ja: {
        label: '👎 潜降',
        title: '潜降 / 深い方へ移動',
        gestureHowTo: '拳を握り親指をまっすぐ下に向けます。',
        meaning: '排気と耳抜きを行いながらゆっくり潜降する合図。',
      },
      en: {
        label: '👎 Down',
        title: 'Descend / Go Deeper',
        gestureHowTo: 'Make a fist with your thumb pointing straight downward.',
        meaning: 'Signal your buddy to vent BCD and equalize while descending.',
      },
      fr: {
        label: '👎 Descendre',
        title: 'Descendre / Plus profond',
        gestureHowTo: 'Poing fermé, pouce pointé droit vers le bas.',
        meaning: 'Indiquer de purger le gilet et d’équilibrer en descendant.',
      },
    },
  },
  {
    id: 'problem',
    icon: '〰️',
    imageFile: 'signal_problem.jpg',
    photoUrl: 'https://commons.wikimedia.org/wiki/Special:FilePath/Dive_hand_signal_Not_Right.png?width=480',
    copy: {
      'zh-TW': {
        label: '〰️ 有狀況',
        title: '有狀況 / 不太對勁',
        gestureHowTo: '手掌攤平掌心朝下，五指微張並左右來回擺動晃手。',
        meaning: '表示遇有不適或器材小問題（如耳壓不開、抽筋、面鏡進水），接著再指出位置。',
      },
      'zh-CN': {
        label: '〰️ 有状况',
        title: '有状况 / 不太对劲',
        gestureHowTo: '手掌摊平掌心朝下，五指微张并左右来回摆动晃手。',
        meaning: '表示遇有不适或器材小问题（如耳压不开、抽筋、面镜进水），接着再指出位置。',
      },
      ja: {
        label: '〰️ 異常あり',
        title: 'トラブル / ちょっと調子が悪い',
        gestureHowTo: '手のひらを下にして開き、手首を左右にひらひらと揺らします。',
        meaning: '耳抜き不良・足つり・器材トラブル等を知らせ、続けて該当箇所を指差します。',
      },
      en: {
        label: '〰️ Problem',
        title: 'Something Is Wrong / Problem',
        gestureHowTo: 'Hold an open flat hand palm-down with fingers spread and rock it side to side.',
        meaning: 'Alert your buddy to discomfort or an issue, then point to the affected area.',
      },
      fr: {
        label: '〰️ Problème',
        title: 'Problème / Quelque chose ne va pas',
        gestureHowTo: 'Main ouverte paume vers le bas, doigts écartés, oscillée de gauche à droite.',
        meaning: 'Signaler un souci (oreille, crampe, matériel) puis désigner la zone concernée.',
      },
    },
  },
  {
    id: 'look',
    icon: '👉',
    imageFile: 'signal_look.jpg',
    photoUrl: 'https://commons.wikimedia.org/wiki/Special:FilePath/Dive_hand_signal-look.plain.svg',
    copy: {
      'zh-TW': {
        label: '👉 看那邊',
        title: '看那邊！（發現海洋生物或地標）',
        gestureHowTo: '先用食指與中指輕指自己雙眼上方，再指向目標海洋生物方向。',
        meaning: '提醒潛伴注意某個方向（如海龜、鯊魚、海蛞蝓或沉船地標）。',
      },
      'zh-CN': {
        label: '👉 看那边',
        title: '看那边！（发现海洋生物或地标）',
        gestureHowTo: '先用食指与中指轻指自己双眼上方，再指向目标海洋生物方向。',
        meaning: '提醒潜伴注意某个方向（如海龟、鲨鱼、海蛞蝓或沉船地标）。',
      },
      ja: {
        label: '👉 あれを見て',
        title: '見て！（生物・地形を発見）',
        gestureHowTo: '人差し指と中指で自分の目の前を示し、その後ターゲットの方向を指差します。',
        meaning: 'ウミガメ、サメ、ウミウシなど注目してほしい方向をバディに伝えます。',
      },
      en: {
        label: '👉 Look!',
        title: 'Look Over There!',
        gestureHowTo: 'Point toward your eyes with two fingers, then point steadily toward the marine life or landmark.',
        meaning: 'Draw your buddy’s attention to an interesting species or feature.',
      },
      fr: {
        label: '👉 Regarde !',
        title: 'Regarde par là !',
        gestureHowTo: 'Pointez vers vos yeux avec deux doigts, puis désignez la direction de l’observation.',
        meaning: 'Attirer l’attention de votre binôme sur une espèce ou un repère.',
      },
    },
  },
];
