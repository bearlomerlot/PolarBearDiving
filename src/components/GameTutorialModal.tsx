import React, { useState } from 'react';
import {
  BookOpen,
  Camera,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Compass,
  Flashlight,
  Footprints,
  MapPin,
  RotateCcw,
  Timer,
  Waves,
  X,
} from 'lucide-react';
import { LanguageCode } from '../i18n/translations';

interface GameTutorialModalProps {
  open: boolean;
  lang: LanguageCode;
  onClose: () => void;
}

interface TutorialStepContent {
  title: string;
  subtitle: string;
  highlights: string[];
  tip: string;
}

interface TutorialBundle {
  headerTitle: string;
  closeBtn: string;
  restartBtn: string;
  prevBtn: string;
  nextBtn: string;
  finishBtn: string;
  steps: TutorialStepContent[];
}

const STEP_ICONS = [
  <Waves key="waves" size={28} color="#38bdf8" />,
  <Compass key="compass" size={28} color="#34d399" />,
  <Footprints key="footprints" size={28} color="#fbbf24" />,
  <Flashlight key="torch" size={28} color="#fde68a" />,
  <MapPin key="gps" size={28} color="#34d399" />,
  <Timer key="timer" size={28} color="#f472b6" />,
];

const TUTORIAL_TRANSLATIONS: Record<LanguageCode, TutorialBundle> = {
  en: {
    headerTitle: 'PolarBearDiving · Interactive Guide',
    closeBtn: 'Close',
    restartBtn: 'Restart',
    prevBtn: 'Back',
    nextBtn: 'Next',
    finishBtn: 'Got it, Start Diving!',
    steps: [
      {
        title: 'Welcome to PolarBearDiving',
        subtitle: 'Step 1 / 6 · Pre-Dive Setup & Modes',
        highlights: [
          'Choose your Diver Name (or roll a funny random name), Certification Level (sets max depth, e.g., OW 18m / AOW 30m), and Game Mode (Standard, Zen, Instructor Demo, or Rescue Diver).',
          'Pick from global dive sites via the dropdown (Christ of the Abyss, Palau Blue Corner, Shipwrecks, Kelp Forests, and more).',
          'Use the top toolbar to switch between Standard / Large Text, Bass Music, and 5 languages.',
        ],
        tip: 'New divers: start with Standard or Zen Mode and Boat Entry to get comfortable with buoyancy first!',
      },
      {
        title: 'Left Zone: BCD Inflate & Deflate',
        subtitle: 'Step 2 / 6 · Mastering Neutral Buoyancy',
        highlights: [
          'Press and hold "BCD +" (bottom-left) to add air to your BCD and float upward.',
          'Press and hold "BCD −" to vent air and descend deeper.',
          'Realistic Physics: BCD air changes take ~2–3 seconds to take full effect—use short taps and wait!',
        ],
        tip: 'Keep the top buoyancy bar inside the green "Neutral" zone to earn continuous points and avoid crashing into coral (−25 pts).',
      },
      {
        title: 'Center Zone: Kick Style & 360° Look',
        subtitle: 'Step 3 / 6 · Swimming, Turning & Phone Gyro',
        highlights: [
          '🐸 Frog Kick: Steady speed, best air efficiency, and supports swimming backward ("REV").',
          '🏊 Flutter Kick: Faster forward speed, higher air consumption, and NO backward swimming ("No Rev"). Be careful near sand—bad buoyancy + flutter kick stirs up sand (−15 pts)!',
          '360° View: Drag with your finger/mouse, double-click on PC for Pointer Lock, or enable 📱 Gyro to tilt your phone up/down/left/right (camera rotation only on land).',
        ],
        tip: 'Look downward while pressing Forward to swim deeper, or look upward while pressing Forward to ascend!',
      },
      {
        title: 'Right Zone: Flashlight & Instant Camera',
        subtitle: 'Step 4 / 6 · Lighting Up & Framing Shots',
        highlights: [
          'Tap the bottom-right "🔦 Torch" button to cycle Off → Low → High warm beam to restore natural colors and spot nocturnal/crevice creatures.',
          'Tap "📸 Photo" above the torch to snap a framed 3D photo with live scoring + PolarBearDiving watermark (keep an eye out for the giant Teddy Bear worth +200 pts once per dive!).',
          'Tap directly on any marine creature to open the Focus & Light photography mini-game.',
        ],
        tip: 'When ending your dive, choose whether to save your photos (Downloads folder on PC, or native Photos/Camera Roll on mobile).',
      },
      {
        title: 'Optional: GPS + Pedometer Exploration',
        subtitle: 'Step 5 / 6 · Switch Anytime Mid-Dive',
        highlights: [
          'Off by default. Toggle "📍 GPS Step / 🎮 Buttons" on the home screen or mid-dive without resetting your depth or score.',
          'When active, real walking steps + GPS heading move and turn your diver, unlocking a new reef chunk every 25 meters.',
          'Testing indoors or on PC? Use the built-in "+1 Step", "Turn L/R", and "+25m Chunk" simulator buttons.',
        ],
        tip: 'Check the live Compass (🧭) in the top HUD to track your bearing and current direction.',
      },
      {
        title: 'Ending Dive: 5m / 3-Min Safety Stop',
        subtitle: 'Step 6 / 6 · Safe Ascent, DSMB & Logbook',
        highlights: [
          'Tap "End Dive" (top-right) and ascend smoothly (≤ 18 m/min) into the 4.0m–6.0m safety stop zone.',
          'Your Dive Computer starts a 03:00 countdown and lets you deploy a colorful DSMB surface marker buoy.',
          'Once complete, review your max depth, remaining bar, save your underwater photos, and check your SAC rate in the Dive Logbook!',
        ],
        tip: 'You can reopen this "📖 How to Play" guide anytime from the home screen or top-right HUD.',
      },
    ],
  },
  'zh-TW': {
    headerTitle: 'PolarBearDiving · 遊戲操作說明示範',
    closeBtn: '關閉',
    restartBtn: '重頭看',
    prevBtn: '上一步',
    nextBtn: '下一步',
    finishBtn: '完成說明，開始體驗！',
    steps: [
      {
        title: '歡迎來到 PolarBearDiving',
        subtitle: '步驟 1 / 6 · 潛水前準備與介面總覽',
        highlights: [
          '出發前可設定潛水員名稱（支援隨機中二名）、證照等級（預設 AOW 30m）與四種遊戲模式（標準探索、無壓力漫遊、教練演示、救援潛水）。',
          '使用「選擇海底潛點地圖」下拉選單挑選全球潛點（包含深淵耶穌聖像、雙髻鯊流區、沉船、巨藻林等）。',
          '右上方可切換「年輕人的眼睛 / 老花眼大字模式」、低音水下音樂與 5 種語言。',
        ],
        tip: '新手建議先選擇「標準探索」或「無壓力漫遊」並搭配船潛，輕鬆熟悉水中操作！',
      },
      {
        title: '左側：BCD 充氣／排氣（中性浮力）',
        subtitle: '步驟 2 / 6 · 掌握上浮、下沉與中性浮力',
        highlights: [
          '按住左下角「BCD +」為浮力背心充氣（增加正浮力、向上浮起）。',
          '按住左下角「BCD −」排出空氣（減少浮力、向下潛入）。',
          '真實物理模擬：充排氣後約 2～3 秒才會完全反應浮力變化，請點放微調！',
        ],
        tip: '讓上方浮力條停留在綠色「中性浮力」區間，即可持續累積得分並保護珊瑚不被撞毀（撞礁會扣 25 分）。',
      },
      {
        title: '中央：蛙踢／自由踢 與 360° 手機轉向',
        subtitle: '步驟 3 / 6 · 移動控制與上下左右旋轉視角',
        highlights: [
          '「🐸 蛙踢」：速度較穩、最省氣，且支援按下「後退」鈕倒退游動。',
          '「🏊 自由踢」：前進速度快、耗氣較高且不可後退；靠近沙地未維持中性浮力又用自由踢會揚沙扣 15 分！',
          '360° 視角：可用手指拖曳、電腦雙擊滑鼠鎖定，或開啟「📱 陀螺儀」直接上下左右轉動手機環視（陸地上僅旋轉視角，不會模擬水中升降）。',
        ],
        tip: '面朝下時按「前進」會順勢往下潛；面朝上時按「前進」會往上游！',
      },
      {
        title: '右側：手電筒補光 與 📸 即時拍照',
        subtitle: '步驟 4 / 6 · 探索暗處生物與紀錄海底美景',
        highlights: [
          '右下角「🔦 電筒」可切換「關 → 弱光 → 強光」，柔和補光恢復色彩，在夜潛或能見度驟降時必開才能得分。',
          '電筒上方的「📸 拍照」可隨時拍下眼前 3D 海底畫面並印上專屬浮水印（找到巨型泰迪熊拍照可拿 200 分，每趟限一次！）。',
          '直接點擊畫面中的海洋生物，還能觸發焦距與光線微調攝影小遊戲賺取高分！',
        ],
        tip: '潛水結束時可選擇「儲存照片」：電腦版存至「下載」資料夾，手機／平板可直接存進本機相簿。',
      },
      {
        title: '選用功能：GPS ＋ 計步探索模式',
        subtitle: '步驟 5 / 6 · 首頁預設關閉，潛水途中可隨時切換',
        highlights: [
          '在首頁或潛水途中點選「📍 GPS計步 / 🎮 按鈕模式」即可無縫切換，不會重置目前潛水進度。',
          '開啟後可透過手機步伐感測與 GPS 方向控制前進、後退與轉向，每推進 25 公尺會自動解鎖新海底區塊。',
          '若在電腦或室內測試，也可使用面板上的「+1步、後退步、左轉、右轉、+25m新區」模擬按鈕體驗！',
        ],
        tip: '上方 HUD 隨時顯示「🧭 指北針」方位角，方便辨識海流與返回方向。',
      },
      {
        title: '結束潛水：5 米 3 分鐘安全停留',
        subtitle: '步驟 6 / 6 · 平安完成減壓停留與照片存檔',
        highlights: [
          '按下右上角「結束潛水」後，請維持 ≤ 18 m/min 安全速率上升至 4.0m ～ 6.0m 的 5 米安全停留區間。',
          '進入區間後潛水電腦錶會開始 03:00 倒數計時，並可選擇施放「浮力帶（DSMB）」。',
          '倒數完成後即可查看本次最大深度、剩餘殘壓、儲存照片，並於首頁「潛水日誌」追蹤 SAC 耗氣率！',
        ],
        tip: '隨時都能再次點擊「📖 遊戲說明」重新複習所有操作步驟。祝您潛水愉快！',
      },
    ],
  },
  'zh-CN': {
    headerTitle: 'PolarBearDiving · 游戏操作说明示范',
    closeBtn: '关闭',
    restartBtn: '重头看',
    prevBtn: '上一步',
    nextBtn: '下一步',
    finishBtn: '完成说明，开始体验！',
    steps: [
      {
        title: '欢迎来到 PolarBearDiving',
        subtitle: '步骤 1 / 6 · 潜水前准备与界面总览',
        highlights: [
          '出发前可设置潜水员名称（支持随机中二名）、执照等级（默认 AOW 30m）与四种游戏模式（标准探索、无压力漫游、教练演示、救援潜水）。',
          '使用「选择海底潜点地图」下拉菜单挑选全球潜点（含深渊耶稣圣像、双髻鲨流区、沉船、巨藻林等）。',
          '右上方可切换「年轻人的眼睛 / 老花眼大字模式」、低音水下音乐与 5 种语言。',
        ],
        tip: '新手建议先选择「标准探索」或「无压力漫游」并搭配船潜，轻松熟悉水中操作！',
      },
      {
        title: '左侧：BCD 充气／排气（中性浮力）',
        subtitle: '步骤 2 / 6 · 掌握上浮、下沉与中性浮力',
        highlights: [
          '按住左下角「BCD +」为浮力背心充气（增加正浮力、向上浮起）。',
          '按住左下角「BCD −」排出空气（减少浮力、向下潜入）。',
          '真实物理模拟：充排气后约 2～3 秒才会完全反应浮力变化，请点放微调！',
        ],
        tip: '让上方浮力条停留在绿色「中性浮力」区间，即可持续累积得分并保护珊瑚不被撞毁（撞礁会扣 25 分）。',
      },
      {
        title: '中央：蛙踢／自由踢 与 360° 手机转向',
        subtitle: '步骤 3 / 6 · 移动控制与上下左右旋转视角',
        highlights: [
          '「🐸 蛙踢」：速度较稳、最省气，且支持按下「后退」钮倒退游动。',
          '「🏊 自由踢」：前进速度快、耗气较高且不可后退；靠近沙地未维持中性浮力又用自由踢会扬沙扣 15 分！',
          '360° 视角：可用手指拖拽、电脑双击鼠标锁定，或开启「📱 陀螺仪」直接上下左右转动手机环视（陆地上仅旋转视角，不会模拟水中升降）。',
        ],
        tip: '面朝下时按「前进」会顺势往下潜；面朝上时按「前进」会往上游！',
      },
      {
        title: '右侧：手电筒补光 与 📸 即时拍照',
        subtitle: '步骤 4 / 6 · 探索暗处生物与记录海底美景',
        highlights: [
          '右下角「🔦 电筒」可切换「关 → 弱光 → 强光」，柔和补光恢复色彩，在夜潜或能见度骤降时必开才能得分。',
          '电筒上方的「📸 拍照」可随时拍下眼前 3D 海底画面并印上专属水印（找到巨型泰迪熊拍照可拿 200 分，每趟限一次！）。',
          '直接点击画面中的海洋生物，还能触发焦距与光线微调摄影小游戏赚取高分！',
        ],
        tip: '潜水结束时可选择「保存照片」：电脑版存至「下载」文件夹，手机／平板可直接存进本地相册。',
      },
      {
        title: '选用功能：GPS ＋ 计步探索模式',
        subtitle: '步骤 5 / 6 · 首页默认关闭，潜水途中可随时切换',
        highlights: [
          '在首页或潜水途中点选「📍 GPS计步 / 🎮 按钮模式」即可无缝切换，不会重置当前潜水进度。',
          '开启后可通过手机步伐传感与 GPS 方向控制前进、后退与转向，每推进 25 米会自动解锁新海底区块。',
          '若在电脑或室内测试，也可使用面板上的「+1步、后退步、左转、右转、+25m新区」模拟按钮体验！',
        ],
        tip: '上方 HUD 随时显示「🧭 指北针」方位角，方便辨识海流与返回方向。',
      },
      {
        title: '结束潜水：5 米 3 分钟安全停留',
        subtitle: '步骤 6 / 6 · 平安完成减压停留与照片存档',
        highlights: [
          '按下右上角「结束潜水」后，请维持 ≤ 18 m/min 安全速率上升至 4.0m ～ 6.0m 的 5 米安全停留区间。',
          '进入区间后潜水电脑表会开始 03:00 倒计时，并可选择施放「浮力带（DSMB）」。',
          '倒计时完成后即可查看本次最大深度、剩余残压、保存照片，并于首页「潜水日志」追踪 SAC 耗气率！',
        ],
        tip: '随时都能再次点击「📖 游戏说明」重新复习所有操作步骤。祝您潜水愉快！',
      },
    ],
  },
  ja: {
    headerTitle: 'PolarBearDiving · 操作ガイド＆チュートリアル',
    closeBtn: '閉じる',
    restartBtn: '最初から',
    prevBtn: '前へ',
    nextBtn: '次へ',
    finishBtn: 'ガイド完了・ダイビング開始！',
    steps: [
      {
        title: 'PolarBearDiving へようこそ',
        subtitle: 'ステップ 1 / 6 · 事前設定とゲームモード',
        highlights: [
          'ダイバー名（ランダム厨二ネーム対応）、ライセンス（初期 AOW 30m）、4つのモード（通常・ゼン・インストラクター・レスキュー）を選べます。',
          'ドロップダウンから世界中のダイブポイント（深淵のキリスト像、パラオ・ブルーコーナー、沈船、ケルプの森など）を選択可能です。',
          '上部バーから文字サイズ（通常／老眼モード）、低音BGM、5言語を切り替えられます。',
        ],
        tip: '初めての方は「通常」または空気消費のない「ゼン（Zen）」モード＋ボートダイブがおすすめです！',
      },
      {
        title: '左側：BCD 給気／排気（中性浮力）',
        subtitle: 'ステップ 2 / 6 · 浮上・潜降と中性浮力',
        highlights: [
          '左下の「BCD +」を長押しすると給気し、プラス浮力で浮上します。',
          '左下の「BCD −」を長押しすると排気し、潜降します。',
          'リアル物理演算：給排気から約 2〜3 秒遅れて浮力が変化するため、小刻みに調整してください。',
        ],
        tip: '上部の浮力ゲージを緑色の「中性浮力」ゾーンに保つと連続加点され、サンゴ衝突（−25点）を防げます。',
      },
      {
        title: '中央：泳法切替＆360°視点回転',
        subtitle: 'ステップ 3 / 6 · あおり足／バタ足とスマホ回転',
        highlights: [
          '「🐸 あおり足」：安定速度でエア持ちが良く、後退ボタンも使えます。',
          '「🏊 バタ足」：高速移動できますがエア消費が多く後退不可。砂地付近で中性浮力が崩れると砂巻き上げ減点（−15点）！',
          '360°視点：指ドラッグ、PCダブルクリックでマウスロック、または「📱 ジャイロ」でスマホを上下左右に傾けて見回せます（陸上では視点回転のみ）。',
        ],
        tip: '下を向きながら前進すると潜降し、上を向きながら前進すると浮上します！',
      },
      {
        title: '右側：水中ライト＆📸 インスタント撮影',
        subtitle: 'ステップ 4 / 6 · 生物観察と記念撮影',
        highlights: [
          '右下の「🔦 ライト」で OFF → 弱 → 強 を切替。ナイトダイブや透明度低下時はライト必須です。',
          'ライト上の「📸 撮影」で透かし入りの写真を撮影できます（海底の巨大テディベア撮影で初回のみ +200点！）。',
          '画面内の生き物をタップすると、ピント＆光量調整の撮影ミニゲームも遊べます。',
        ],
        tip: 'ダイブ終了時に写真を保存できます（PCはダウンロードフォルダ、スマホは写真アルバムへ保存）。',
      },
      {
        title: 'オプション：GPS＋歩数計探索モード',
        subtitle: 'ステップ 5 / 6 · 潜水中のいつでも切替可能',
        highlights: [
          '初期設定はOFF。「📍 GPS歩数計 / 🎮 ボタン操作」から潜水中でも進行状況をリセットせず切り替えられます。',
          'ONにすると歩行ステップとGPS方位で水中移動・旋回し、25m進むごとに新エリアが生成されます。',
          '屋内やPCテスト用に「+1歩・左右旋回・+25m新エリア」シミュレーターボタンも内蔵しています。',
        ],
        tip: '上部HUDのコンパス（🧭）で現在の方位角と潮流方向を常に確認できます。',
      },
      {
        title: 'ダイブ終了：5m / 3分間 安全停止',
        subtitle: 'ステップ 6 / 6 · 安全浮上・DSMB・ログブック',
        highlights: [
          '右上の「ダイブ終了」を押したら 18 m/min 以下の安全な速度で 4.0m〜6.0m ゾーンへ浮上してください。',
          'ゾーンに入ると 03:00 の安全停止カウントダウンが始まり、フロート（DSMB）の打ち上げも選べます。',
          '完了後は写真保存やログブックで最大水深・残圧・SAC（エア消費率）を振り返れます！',
        ],
        tip: 'このガイドはホーム画面またはHUDの「📖 ガイド」からいつでも何度でも開けます。',
      },
    ],
  },
  fr: {
    headerTitle: 'PolarBearDiving · Guide Interactif',
    closeBtn: 'Fermer',
    restartBtn: 'Recommencer',
    prevBtn: 'Précédent',
    nextBtn: 'Suivant',
    finishBtn: 'C’est parti, plonger !',
    steps: [
      {
        title: 'Bienvenue dans PolarBearDiving',
        subtitle: 'Étape 1 / 6 · Préparation et Modes de Jeu',
        highlights: [
          'Choisissez votre nom (ou un pseudo drôle aléatoire), votre niveau (AOW 30m par défaut) et le mode (Standard, Zen, Instructeur ou Sauvetage).',
          'Sélectionnez un site mondial dans le menu déroulant (Christ des Abysses, Palau, Épaves, Forêt de Kelp, etc.).',
          'La barre supérieure permet de régler la taille du texte, la musique et les 5 langues.',
        ],
        tip: 'Débutants : commencez en mode Standard ou Zen depuis le bateau pour maîtriser la flottabilité !',
      },
      {
        title: 'À gauche : Gilet (BCD) Gonfler / Purger',
        subtitle: 'Étape 2 / 6 · Maîtriser la flottabilité neutre',
        highlights: [
          'Maintenez « BCD + » (en bas à gauche) pour gonfler le gilet et remonter.',
          'Maintenez « BCD − » pour purger l’air et descendre.',
          'Physique réaliste : l’effet prend ~2 à 3 secondes—procédez par petites impulsions !',
        ],
        tip: 'Gardez le curseur dans la zone verte « Neutre » pour gagner des points et éviter les coraux (−25 pts).',
      },
      {
        title: 'Au centre : Palmage & Vue 360°',
        subtitle: 'Étape 3 / 6 · Déplacement et Gyroscope',
        highlights: [
          '🐸 Grenouille : vitesse modérée, économe en air, et permet de reculer.',
          '🏊 Battement : rapide, plus gourmand en air, marche arrière bloquée. Attention près du sable (−15 pts si vous soulevez du sable) !',
          'Vue 360° : glissez au doigt, double-cliquez sur PC pour verrouiller la souris, ou activez le 📱 Gyroscope (rotation uniquement hors de l’eau).',
        ],
        tip: 'Regardez vers le bas en avançant pour descendre, ou vers le haut pour remonter !',
      },
      {
        title: 'À droite : Phare & 📸 Photo Instantanée',
        subtitle: 'Étape 4 / 6 · Éclairer et Photographier',
        highlights: [
          'Touchez « 🔦 Phare » pour alterner Éteint → Faible → Fort et révéler les couleurs ou espèces nocturnes.',
          'Touchez « 📸 Photo » pour capturer la vue 3D avec filigrane (trouvez l’Ours géant pour +200 pts uniques !).',
          'Touchez directement une espèce pour lancer le mini-jeu de mise au point.',
        ],
        tip: 'En fin de plongée, enregistrez vos photos dans Téléchargements (PC) ou votre Galerie (mobile).',
      },
      {
        title: 'Optionnel : Mode GPS + Podomètre',
        subtitle: 'Étape 5 / 6 · Modifiable à tout moment',
        highlights: [
          'Désactivé par défaut. Basculez entre « 📍 GPS Pas » et « 🎮 Boutons » même en pleine plongée sans perdre votre progression.',
          'Vos pas et votre cap GPS déplacent le plongeur et génèrent de nouveaux secteurs tous les 25 m.',
          'En intérieur ou sur PC, utilisez les boutons de simulation (+1 pas, Gauche/Droite, +25m).',
        ],
        tip: 'Le compas (🧭) en haut de l’écran indique votre cap et la direction du courant.',
      },
      {
        title: 'Fin de plongée : Palier 5m / 3 min',
        subtitle: 'Étape 6 / 6 · Remontée, Parachute et Carnet',
        highlights: [
          'Appuyez sur « Fin Plongée » puis remontez doucement (≤ 18 m/min) entre 4.0m et 6.0m.',
          'Le compte à rebours 03:00 démarre et vous pouvez déployer votre parachute (DSMB).',
          'Sauvegardez ensuite vos photos et consultez votre consommation SAC dans le Carnet de plongée !',
        ],
        tip: 'Rouvrez ce guide à tout moment via « 📖 Aide ». Bonne plongée !',
      },
    ],
  },
};

export const GameTutorialModal: React.FC<GameTutorialModalProps> = ({ open, lang, onClose }) => {
  const [stepIndex, setStepIndex] = useState(0);

  if (!open) return null;

  const bundle = TUTORIAL_TRANSLATIONS[lang] || TUTORIAL_TRANSLATIONS.en;
  const step = bundle.steps[stepIndex];
  const icon = STEP_ICONS[stepIndex];
  const isFirst = stepIndex === 0;
  const isLast = stepIndex === bundle.steps.length - 1;

  return (
    <div className="entry-modal-backdrop" onClick={onClose}>
      <div
        className="dive-computer-card"
        style={{ maxWidth: 520, width: '92vw', maxHeight: '88vh', overflowY: 'auto' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="dc-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <BookOpen size={18} color="#38bdf8" />
            <span>{bundle.headerTitle}</span>
          </div>
          <button
            type="button"
            className="ghost-btn"
            style={{ padding: '4px 8px', display: 'flex', alignItems: 'center', gap: 4 }}
            onClick={onClose}
            aria-label={bundle.closeBtn}
          >
            <X size={15} /> {bundle.closeBtn}
          </button>
        </div>

        {/* Step Progress Dots */}
        <div style={{ display: 'flex', gap: 6, justifyContent: 'center', padding: '2px 0' }}>
          {bundle.steps.map((s, idx) => (
            <button
              key={s.title}
              type="button"
              onClick={() => setStepIndex(idx)}
              aria-label={`Step ${idx + 1}`}
              style={{
                width: idx === stepIndex ? 26 : 10,
                height: 10,
                borderRadius: 999,
                border: 'none',
                cursor: 'pointer',
                background: idx === stepIndex ? '#38bdf8' : idx < stepIndex ? '#34d399' : 'rgba(148, 163, 184, 0.35)',
                transition: 'all 0.2s ease',
              }}
            />
          ))}
        </div>

        {/* Step Card Body */}
        <div
          style={{
            background: 'rgba(15, 23, 42, 0.72)',
            border: '1px solid rgba(56, 189, 248, 0.3)',
            borderRadius: 14,
            padding: '14px 16px',
            display: 'flex',
            flexDirection: 'column',
            gap: 10,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div
              style={{
                width: 48,
                height: 48,
                borderRadius: 12,
                background: 'rgba(56, 189, 248, 0.14)',
                border: '1px solid rgba(56, 189, 248, 0.35)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              {icon}
            </div>
            <div>
              <div style={{ fontSize: '0.76rem', color: '#7dd3fc', fontWeight: 700 }}>{step.subtitle}</div>
              <h3 style={{ margin: '2px 0 0', fontSize: '1.05rem', color: '#f8fafc' }}>{step.title}</h3>
            </div>
          </div>

          <ul style={{ margin: 0, paddingLeft: 18, display: 'flex', flexDirection: 'column', gap: 7, fontSize: '0.88rem', color: '#e2e8f0', lineHeight: 1.5 }}>
            {step.highlights.map((item, i) => (
              <li key={i}>{item}</li>
            ))}
          </ul>

          <div
            style={{
              padding: '8px 10px',
              borderRadius: 10,
              background: 'rgba(16, 185, 129, 0.14)',
              border: '1px solid rgba(52, 211, 153, 0.35)',
              fontSize: '0.82rem',
              color: '#a7f3d0',
              display: 'flex',
              alignItems: 'flex-start',
              gap: 6,
            }}
          >
            <Camera size={14} style={{ marginTop: 2, flexShrink: 0 }} />
            <span>{step.tip}</span>
          </div>
        </div>

        {/* Navigation Footer */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', gap: 6 }}>
            <button
              type="button"
              className="ghost-btn"
              onClick={() => setStepIndex(0)}
              style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: '0.8rem' }}
            >
              <RotateCcw size={13} /> {bundle.restartBtn}
            </button>
            <button
              type="button"
              className="ghost-btn"
              disabled={isFirst}
              onClick={() => setStepIndex((i) => Math.max(0, i - 1))}
              style={{ display: 'flex', alignItems: 'center', gap: 4, opacity: isFirst ? 0.45 : 1 }}
            >
              <ChevronLeft size={15} /> {bundle.prevBtn}
            </button>
          </div>

          {isLast ? (
            <button
              type="button"
              className="primary-dive-btn"
              style={{ width: 'auto', padding: '8px 18px', fontSize: '0.9rem' }}
              onClick={() => {
                setStepIndex(0);
                onClose();
              }}
            >
              <CheckCircle2 size={16} />
              <span>{bundle.finishBtn}</span>
            </button>
          ) : (
            <button
              type="button"
              className="chip-btn active"
              style={{ display: 'flex', alignItems: 'center', gap: 4, padding: '8px 16px', fontSize: '0.88rem' }}
              onClick={() => setStepIndex((i) => Math.min(bundle.steps.length - 1, i + 1))}
            >
              <span>{bundle.nextBtn}</span>
              <ChevronRight size={15} />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
