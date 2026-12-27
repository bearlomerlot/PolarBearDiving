import { LanguageCode } from './translations';

export interface ToastMessages {
  dailyBonus: string;
  roomJoined: (code: string) => string;
  roomFallback: string;
  roomLeft: string;
  turtlePenalty: string;
  dsmbNeedNeutral: string;
  dsmbSuccess: string;
  currentHeld: (pts: number) => string;
  reefCollision: string;
  torchEmpty: string;
  cnsDanger: string;
  airCritical: string;
  drysuitSqueeze: string;
  ascentProtected: string;
  dpvEmpty: string;
  sandKick: string;
  equalizeForced: string;
  rescueAtSurface: string;
  missionDone: (title: string, pts: number) => string;
  safetyStopDone: string;
  apkPermNeeded: string;
  apkDownloading: string;
  apkFailed: (msg: string) => string;
  urlCopied: string;
  trashCleaned: (total: number) => string;
  relicFound: (name: string) => string;
  trimRestored: string;
  sigAlready: (label: string) => string;
  sigAwarded: (label: string, pts: number) => string;
  instructorHover: string;
  equalizeDone: string;
  buddyOk: string;
  rescueCalmed: (vx: number, vz: number) => string;
  rescueAscend: string;
  maxCertDepthWarn: (maxM: number) => string;
}

export const TOAST_MESSAGES: Record<LanguageCode, ToastMessages> = {
  'zh-TW': {
    dailyBonus: '🎁 每日首次潛水登入獎勵：+100 潛水幣！',
    roomJoined: (c) => `👥 已加入多人房間 ${c}`,
    roomFallback: '⚠️ 無法連線至 Firebase，已安全退回單人模式',
    roomLeft: '已離開房間，切換回單人模式',
    turtlePenalty: '🐢 碰到海龜了！你要被罰款30萬台幣了喔！（−100 分）',
    dsmbNeedNeutral: '⚠️ 施放浮力帶時請先穩定中性浮力（垂直速度須低於 0.25 m/s）！',
    dsmbSuccess: '🎈 已施放 DSMB 浮力帶！安全加分 +150 pts',
    currentHeld: (pts) => `✅ 成功穩住中性浮力 30 秒！獲得 +${pts} 分`,
    reefCollision: '💥 撞到礁石！請控制中性浮力保護珊瑚 (−25 分)',
    torchEmpty: '🪫 手電筒電量耗盡！',
    cnsDanger: '☣️ 警告：高氧分壓超過 1.60 bar (CNS 氧中毒風險)！請立即上浮！',
    airCritical: '🆘 殘壓見底 (≤ 5 bar)！呼吸極度困難，請立即結束潛水！',
    drysuitSqueeze: '🥶 乾衣擠壓警告！請按「胸口充氣」平衡乾衣壓力！',
    ascentProtected: '🚨 上升過快！已觸發減壓保護限制，請減慢上浮！',
    dpvEmpty: '🪫 水推電量耗盡！已切換回踢水模式',
    sandKick: '💨 靠近沙地未維持中性浮力又用自由踢，揚沙扣分！（−15 分）',
    equalizeForced: '⚠️ 強制耳壓平衡警告！請立即點擊「平衡耳壓」再繼續下潛',
    rescueAtSurface: '🌊 已安全帶抵水面！請進行人工呼吸 2 口並拖帶回起點',
    missionDone: (title, pts) => `🎯 完成任務「${title}」！+${pts} 分`,
    safetyStopDone: '✅ 5 米 3 分鐘安全停留完成！',
    apkPermNeeded: '⚙️ 請先允許「安裝未知應用程式」權限，授權後再點一次更新即可自動安裝重啟',
    apkDownloading: '📦 下載完成！正在啟動軟體內安裝程序...',
    apkFailed: (m) => `⚠️ 軟體內下載失敗：${m}`,
    urlCopied: '📋 已複製網址，請貼到 Safari / Chrome 開啟',
    trashCleaned: (n) => `♻️ 清理海底垃圾！環保加分 +60 pts · +25 潛水幣（累計 ${n} 件）`,
    relicFound: (name) => `🏺 尋獲沈船歷史文物「${name}」！+120 pts · +35 潛水幣`,
    trimRestored: '⚖️ 已恢復水平 Trim 姿勢！(+15 分)',
    sigAlready: (l) => `${l}（本趟此手勢已領取過分數）`,
    sigAwarded: (l, pts) => `${l}（+${pts} 分）`,
    instructorHover: '⚖️ 已自動切換為完美中性浮力懸浮狀態！',
    equalizeDone: '👂 耳壓平衡完成！(+20 分)',
    buddyOk: '👌 已與潛伴互相確認 OK！(+30 分)',
    rescueCalmed: (vx, vz) => `👌 已安撫恐慌潛伴！前往座標 (${vx}m, ${vz}m) 搜尋無意識潛伴`,
    rescueAscend: '⬆️ 傷患已建立正浮力！請控制安全速率帶至水面',
    maxCertDepthWarn: (m) => `⚠️ 已超過您的 PADI 證照深度上限 (${m}m)！請控制浮力上浮至安全深度`,
  },
  'zh-CN': {
    dailyBonus: '🎁 每日首次潜水登录奖励：+100 潜水币！',
    roomJoined: (c) => `👥 已加入多人房间 ${c}`,
    roomFallback: '⚠️ 无法连接至 Firebase，已安全退回单人模式',
    roomLeft: '已离开房间，切换回单人模式',
    turtlePenalty: '🐢 碰到海龟了！小心高额环保罚款！（−100 分）',
    dsmbNeedNeutral: '⚠️ 施放浮力袋时请先稳定中性浮力（垂直速度须低于 0.25 m/s）！',
    dsmbSuccess: '🎈 已施放 DSMB 浮力袋！安全加分 +150 pts',
    currentHeld: (pts) => `✅ 成功稳住中性浮力 30 秒！获得 +${pts} 分`,
    reefCollision: '💥 撞到礁石！请控制中性浮力保护珊瑚 (−25 分)',
    torchEmpty: '🪫 手电筒电量耗尽！',
    cnsDanger: '☣️ 警告：高氧分压超过 1.60 bar (CNS 氧中毒风险)！请立即上浮！',
    airCritical: '🆘 残压见底 (≤ 5 bar)！请立即结束潜水！',
    drysuitSqueeze: '🥶 干衣挤压警告！请按「胸口充气」平衡干衣压力！',
    ascentProtected: '🚨 上升过快！已触发减压保护限制，请减慢上浮！',
    dpvEmpty: '🪫 水推电量耗尽！已切换回踢水模式',
    sandKick: '💨 靠近沙地未维持中性浮力又用自由踢，扬沙扣分！（−15 分）',
    equalizeForced: '⚠️ 强制耳压平衡警告！请立即点击「平衡耳压」再继续下潜',
    rescueAtSurface: '🌊 已安全带抵水面！请进行人工呼吸 2 口并拖带回起点',
    missionDone: (title, pts) => `🎯 完成任务「${title}」！+${pts} 分`,
    safetyStopDone: '✅ 5 米 3 分钟安全停留完成！',
    apkPermNeeded: '⚙️ 请先允许「安装未知应用」权限，授权后再点一次更新即可自动安装重启',
    apkDownloading: '📦 下载完成！正在启动应用内安装程序...',
    apkFailed: (m) => `⚠️ 应用内下载失败：${m}`,
    urlCopied: '📋 已复制网址，请粘贴到浏览器打开',
    trashCleaned: (n) => `♻️ 清理海底垃圾！环保加分 +60 pts · +25 潜水币（累计 ${n} 件）`,
    relicFound: (name) => `🏺 寻获沉船历史文物「${name}」！+120 pts · +35 潜水币`,
    trimRestored: '⚖️ 已恢复水平 Trim 姿势！(+15 分)',
    sigAlready: (l) => `${l}（本趟此手势已领取过分数）`,
    sigAwarded: (l, pts) => `${l}（+${pts} 分）`,
    instructorHover: '⚖️ 已自动切换为完美中性浮力悬浮状态！',
    equalizeDone: '👂 耳压平衡完成！(+20 分)',
    buddyOk: '👌 已与潜伴互相确认 OK！(+30 分)',
    rescueCalmed: (vx, vz) => `👌 已安抚恐慌潜伴！前往坐标 (${vx}m, ${vz}m) 搜寻无意识潜伴`,
    rescueAscend: '⬆️ 伤患已建立正浮力！请控制安全速率带至水面',
    maxCertDepthWarn: (m) => `⚠️ 已超过您的 PADI 证照深度上限 (${m}m)！请控制浮力上浮至安全深度`,
  },
  ja: {
    dailyBonus: '🎁 デイリー初回ログイン報酬：+100 コイン！',
    roomJoined: (c) => `👥 ルーム ${c} に参加しました`,
    roomFallback: '⚠️ Firebase接続失敗、ソロモードへ安全に戻りました',
    roomLeft: 'ルームを退出しソロモードに戻りました',
    turtlePenalty: '🐢 ウミガメに接触しました！保護違反ペナルティ（−100 点）',
    dsmbNeedNeutral: '⚠️ DSMB打上げ前に中性浮力を安定させてください（垂直速度 < 0.25 m/s）',
    dsmbSuccess: '🎈 DSMBフロートを展開しました！安全ボーナス +150 pts',
    currentHeld: (pts) => `✅ 30秒間の中性浮力維持に成功！+${pts} 点`,
    reefCollision: '💥 サンゴ礁に接触！サンゴ保護のため中性浮力を維持してください (−25 点)',
    torchEmpty: '🪫 ライトのバッテリーが切れました！',
    cnsDanger: '☣️ 警告：酸素分圧 1.60 bar 超過（CNS酸素中毒リスク）！直ちに浮上してください！',
    airCritical: '🆘 残圧低下 (≤ 5 bar)！直ちに浮上・安全停止を開始してください！',
    drysuitSqueeze: '🥶 ドライスーツスクイズ！胸部給気で圧力を平衡してください！',
    ascentProtected: '🚨 浮上速度超過！減圧保護が作動中、減速してください！',
    dpvEmpty: '🪫 DPVバッテリー切れ！フィンキックに切替えました',
    sandKick: '💨 砂地付近でバタ足により砂を巻き上げました！（−15 点）',
    equalizeForced: '⚠️ 耳抜き警告！続行する前に「耳抜き」を押してください',
    rescueAtSurface: '🌊 水面到達！レスキュー呼吸2回を行いスタート地点へ曳航してください',
    missionDone: (title, pts) => `🎯 ミッション達成「${title}」！+${pts} 点`,
    safetyStopDone: '✅ 水深5m 3分間の安全停止が完了しました！',
    apkPermNeeded: '⚙️ 「不明なアプリのインストール」を許可後、再度更新を押してください',
    apkDownloading: '📦 ダウンロード完了！インストーラーを起動中...',
    apkFailed: (m) => `⚠️ ダウンロード失敗：${m}`,
    urlCopied: '📋 URLをコピーしました。Safari / Chrome で開いてください',
    trashCleaned: (n) => `♻️ 海底ゴミ回収！エコ +60 pts · +25 コイン（計 ${n} 個）`,
    relicFound: (name) => `🏺 沈船の歴史遺物「${name}」を発見！+120 pts · +35 コイン`,
    trimRestored: '⚖️ 水平トリム姿勢に回復しました！(+15 点)',
    sigAlready: (l) => `${l}（このダイブでは獲得済み）`,
    sigAwarded: (l, pts) => `${l}（+${pts} 点）`,
    instructorHover: '⚖️ 完全中性浮力ホバリングに切替えました！',
    equalizeDone: '👂 耳抜き完了！(+20 点)',
    buddyOk: '👌 バディとOKサインを確認しました！(+30 点)',
    rescueCalmed: (vx, vz) => `👌 パニックダイバー確保！座標 (${vx}m, ${vz}m) へ向かい捜索してください`,
    rescueAscend: '⬆️ 正浮力を確保！安全速度で水面へ浮上してください',
    maxCertDepthWarn: (m) => `⚠️ PADI 認定最大水深 (${m}m) を超過しています！安全水深へ浮上してください`,
  },
  en: {
    dailyBonus: '🎁 Daily First-Dive Login Bonus: +100 Dive Coins!',
    roomJoined: (c) => `👥 Joined multiplayer room ${c}`,
    roomFallback: '⚠️ Firebase unavailable — safely reverted to Solo Mode',
    roomLeft: 'Left room — switched back to Solo Mode',
    turtlePenalty: '🐢 Touched a sea turtle! Wildlife protection fine (−100 pts)',
    dsmbNeedNeutral: '⚠️ Stabilize neutral buoyancy before deploying DSMB (vertical speed < 0.25 m/s)!',
    dsmbSuccess: '🎈 DSMB Deployed! Safety Bonus +150 pts',
    currentHeld: (pts) => `✅ Held neutral buoyancy for 30s in current! +${pts} pts`,
    reefCollision: '💥 Reef impact! Protect corals with neutral buoyancy (−25 pts)',
    torchEmpty: '🪫 Flashlight battery depleted!',
    cnsDanger: '☣️ WARNING: PPO2 > 1.60 bar (CNS oxygen toxicity risk)! Ascend immediately!',
    airCritical: '🆘 Air critical (≤ 5 bar)! End dive immediately!',
    drysuitSqueeze: '🥶 Drysuit squeeze! Press Chest Inflate to equalize suit pressure!',
    ascentProtected: '🚨 Ascent too fast! Decompression limiter active — slow down!',
    dpvEmpty: '🪫 DPV battery depleted! Switched back to fin kicking',
    sandKick: '💨 Silt kicked up near sand with flutter kick! (−15 pts)',
    equalizeForced: '⚠️ Ear equalization required! Tap Equalize before descending deeper',
    rescueAtSurface: '🌊 Reached surface! Give 2 rescue breaths and tow back to start',
    missionDone: (title, pts) => `🎯 Mission Complete: "${title}"! +${pts} pts`,
    safetyStopDone: '✅ 5m / 3-minute safety stop completed!',
    apkPermNeeded: '⚙️ Please allow "Install unknown apps", then tap Update again',
    apkDownloading: '📦 Download complete! Launching in-app installer...',
    apkFailed: (m) => `⚠️ Download failed: ${m}`,
    urlCopied: '📋 Link copied — paste into Safari / Chrome to open',
    trashCleaned: (n) => `♻️ Marine debris removed! +60 pts · +25 Coins (Total: ${n})`,
    relicFound: (name) => `🏺 Wreck artifact discovered: "${name}"! +120 pts · +35 Coins`,
    trimRestored: '⚖️ Horizontal Trim restored! (+15 pts)',
    sigAlready: (l) => `${l} (already claimed this dive)`,
    sigAwarded: (l, pts) => `${l} (+${pts} pts)`,
    instructorHover: '⚖️ Switched to perfect neutral buoyancy hover!',
    equalizeDone: '👂 Ears equalized! (+20 pts)',
    buddyOk: '👌 Buddy OK signal confirmed! (+30 pts)',
    rescueCalmed: (vx, vz) => `👌 Panicked diver calmed! Swim to (${vx}m, ${vz}m) to search`,
    rescueAscend: '⬆️ Positive buoyancy established! Ascend at safe rate',
    maxCertDepthWarn: (m) => `⚠️ Exceeded your PADI Certification Depth Limit (${m}m)! Ascend to safe depth`,
  },
  fr: {
    dailyBonus: '🎁 Bonus connexion quotidien : +100 Pièces !',
    roomJoined: (c) => `👥 Salon multijoueur ${c} rejoint`,
    roomFallback: '⚠️ Firebase indisponible — retour sécurisé en Mode Solo',
    roomLeft: 'Salon quitté — retour en Mode Solo',
    turtlePenalty: '🐢 Tortue touchée ! Amende de protection marine (−100 pts)',
    dsmbNeedNeutral: '⚠️ Stabilisez votre flottabilité neutre avant le DSMB (vitesse < 0.25 m/s) !',
    dsmbSuccess: '🎈 Parachute DSMB déployé ! Bonus sécurité +150 pts',
    currentHeld: (pts) => `✅ Flottabilité neutre maintenue 30s ! +${pts} pts`,
    reefCollision: '💥 Collision récif ! Protégez les coraux (−25 pts)',
    torchEmpty: '🪫 Batterie du phare épuisée !',
    cnsDanger: '☣️ ALERTE : PPO2 > 1.60 bar (risque hyperoxie CNS) ! Remontez !',
    airCritical: '🆘 Air critique (≤ 5 bar) ! Terminez la plongée immédiatement !',
    drysuitSqueeze: '🥶 Placage combinaison étanche ! Gonflez le torse !',
    ascentProtected: '🚨 Remontée trop rapide ! Ralentissez !',
    dpvEmpty: '🪫 Batterie scooter épuisée ! Retour au palmage',
    sandKick: '💨 Sédiments soulevés près du sable ! (−15 pts)',
    equalizeForced: '⚠️ Équilibrage requis ! Appuyez sur Équilibrer avant de descendre',
    rescueAtSurface: '🌊 En surface ! 2 insufflations puis remorquage vers le départ',
    missionDone: (title, pts) => `🎯 Mission réussie : « ${title} » ! +${pts} pts`,
    safetyStopDone: '✅ Palier de sécurité 5m / 3 min terminé !',
    apkPermNeeded: '⚙️ Autorisez « Sources inconnues », puis relancez la mise à jour',
    apkDownloading: '📦 Téléchargement terminé ! Installation en cours...',
    apkFailed: (m) => `⚠️ Échec du téléchargement : ${m}`,
    urlCopied: '📋 Lien copié — ouvrez-le dans Safari / Chrome',
    trashCleaned: (n) => `♻️ Déchet marin retiré ! +60 pts · +25 Pièces (Total : ${n})`,
    relicFound: (name) => `🏺 Artefact d’épave découvert : « ${name} » ! +120 pts · +35 Pièces`,
    trimRestored: '⚖️ Trim horizontal rétabli ! (+15 pts)',
    sigAlready: (l) => `${l} (déjà validé sur cette plongée)`,
    sigAwarded: (l, pts) => `${l} (+${pts} pts)`,
    instructorHover: '⚖️ Flottabilité neutre parfaite activée !',
    equalizeDone: '👂 Oreilles équilibrées ! (+20 pts)',
    buddyOk: '👌 Signe OK binôme confirmé ! (+30 pts)',
    rescueCalmed: (vx, vz) => `👌 Plongeur calmé ! Nagez vers (${vx}m, ${vz}m)`,
    rescueAscend: '⬆️ Flottabilité positive établie ! Remontez prudemment',
    maxCertDepthWarn: (m) => `⚠️ Limite de profondeur PADI (${m}m) dépassée ! Remontez prudemment`,
  },
};

export function getToastMsgs(lang: LanguageCode): ToastMessages {
  return TOAST_MESSAGES[lang] || TOAST_MESSAGES.en;
}
