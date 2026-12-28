import { LanguageCode } from './translations';

export interface SafetyStopText {
  headerTitle: string;
  completedSub: string;
  curDepth: string;
  targetZone: string;
  remAir: string;
  dsmbTitle: string;
  dsmbDeployed: string;
  dsmbOrange: string;
  dsmbYellow: string;
  dsmbNone: string;
  dsmbDeployBtn: string;
  dsmbDeploying: string;
  postcardBtn: string;
  photosCountPrefix: string;
  photosCountSuffix: string;
  confirmSave: (n: number) => string;
  guideDeep: (d: string) => string;
  guideShallow: (d: string) => string;
  guideInZone: string;
  highlightTitle: string;
  highlightFramesUnit: string;
  highlightPlay: string;
  highlightPause: string;
  saveHighlightBtn: string;
  saveAndExitBtn: string;
  exitDirectBtn: string;
  exitConfirmPrompt: string;
}

export const SAFETY_STOP_TEXT: Record<LanguageCode, SafetyStopText> = {
  'zh-TW': {
    headerTitle: 'DIVE COMPUTER · 5M 安全停留',
    completedSub: '已完成 5 米 / 3 分鐘減壓安全停留',
    curDepth: '目前深度：',
    targetZone: '目標停留：',
    remAir: '剩餘殘壓：',
    dsmbTitle: '浮力帶 (DSMB) 選擇與施放',
    dsmbDeployed: '已施放 (+150 pts)',
    dsmbOrange: '🟠 橘色標準 DSMB',
    dsmbYellow: '🟡 黃色夜潛 DSMB',
    dsmbNone: '不使用',
    dsmbDeployBtn: '🎈 立即施放浮力帶 (2秒動畫)',
    dsmbDeploying: '🎈 正在施放浮力帶升至水面…',
    postcardBtn: '🖼️ 一鍵生成潛水戰報圖卡 (可分享 LINE/IG)',
    photosCountPrefix: '本次拍攝 ',
    photosCountSuffix: ' 張水下照片',
    confirmSave: (n) => `您拍攝了 ${n} 張水下照片，要在結束前儲存嗎？（電腦存於下載資料夾／手機存至相簿）`,
    guideDeep: (d) => `請使用 BCD + 緩慢上升 ${d}m 至 5.0m 停留區間`,
    guideShallow: (d) => `過淺！請使用 BCD − 微幅下沉 ${d}m 回到 5.0m 區間`,
    guideInZone: '已進入 4.0m–6.0m 安全停留區間，請維持中性浮力！',
    highlightTitle: '🎬 本次潛水側拍精華',
    highlightFramesUnit: '幕',
    highlightPlay: '▶ 播放',
    highlightPause: '⏸ 暫停',
    saveHighlightBtn: '💾 存檔側拍精華合輯 (JPG)',
    saveAndExitBtn: '💾 存檔並離開遊戲',
    exitDirectBtn: '🚪 不存檔直接離開',
    exitConfirmPrompt: '結束前要將本次側拍精華與照片存檔，還是直接離開遊戲？',
  },
  'zh-CN': {
    headerTitle: 'DIVE COMPUTER · 5M 安全停留',
    completedSub: '已完成 5 米 / 3 分钟减压安全停留',
    curDepth: '当前深度：',
    targetZone: '目标停留：',
    remAir: '剩余残压：',
    dsmbTitle: '浮力袋 (DSMB) 选择与施放',
    dsmbDeployed: '已施放 (+150 pts)',
    dsmbOrange: '🟠 橙色标准 DSMB',
    dsmbYellow: '🟡 黄色夜潜 DSMB',
    dsmbNone: '不使用',
    dsmbDeployBtn: '🎈 立即施放浮力袋 (2秒动画)',
    dsmbDeploying: '🎈 正在施放浮力袋升至水面…',
    postcardBtn: '🖼️ 一键生成潜水战报图卡 (可分享微信/小红书)',
    photosCountPrefix: '本次拍摄 ',
    photosCountSuffix: ' 张水下照片',
    confirmSave: (n) => `您拍摄了 ${n} 张水下照片，要在结束前保存吗？`,
    guideDeep: (d) => `请使用 BCD + 缓慢上升 ${d}m 至 5.0m 停留区间`,
    guideShallow: (d) => `过浅！请使用 BCD − 微幅下沉 ${d}m 回到 5.0m 区间`,
    guideInZone: '已进入 4.0m–6.0m 安全停留区间，请维持中性浮力！',
    highlightTitle: '🎬 本次潜水侧拍精华',
    highlightFramesUnit: '幕',
    highlightPlay: '▶ 播放',
    highlightPause: '⏸ 暂停',
    saveHighlightBtn: '💾 保存侧拍精华合集 (JPG)',
    saveAndExitBtn: '💾 存档并离开游戏',
    exitDirectBtn: '🚪 不存档直接离开',
    exitConfirmPrompt: '结束前要将本次侧拍精华与照片保存，还是直接离开游戏？',
  },
  ja: {
    headerTitle: 'DIVE COMPUTER · 5M 安全停止',
    completedSub: '水深5m / 3分間の安全停止が完了しました',
    curDepth: '現在水深：',
    targetZone: '目標範囲：',
    remAir: '残圧：',
    dsmbTitle: 'シグナルフロート (DSMB) 選択＆打上げ',
    dsmbDeployed: '展開完了 (+150 pts)',
    dsmbOrange: '🟠 オレンジ標準 DSMB',
    dsmbYellow: '🟡 イエロー夜間 DSMB',
    dsmbNone: '使用しない',
    dsmbDeployBtn: '🎈 今すぐフロートを打上げる (2秒)',
    dsmbDeploying: '🎈 フロートを水面へ展開中…',
    postcardBtn: '🖼️ ダイブ戦績カード画像を生成',
    photosCountPrefix: '撮影枚数：',
    photosCountSuffix: ' 枚',
    confirmSave: (n) => `${n}枚の水中写真を終了前に保存しますか？`,
    guideDeep: (d) => `BCD + で ${d}m ゆっくり浮上して 5.0m 付近へ移動してください`,
    guideShallow: (d) => `浅すぎます！BCD − で ${d}m 潜降して 5.0m 範囲へ戻ってください`,
    guideInZone: '4.0m–6.0m 安全停止ゾーンに入りました。中性浮力を維持してください！',
    highlightTitle: '🎬 ダイブ・ハイライト映像',
    highlightFramesUnit: 'カット',
    highlightPlay: '▶ 再生',
    highlightPause: '⏸ 一時停止',
    saveHighlightBtn: '💾 ハイライト合集を保存 (JPG)',
    saveAndExitBtn: '💾 保存して終了',
    exitDirectBtn: '🚪 保存せず終了',
    exitConfirmPrompt: '終了前に今回のハイライトと写真を保存しますか？それとも保存せず終了しますか？',
  },
  en: {
    headerTitle: 'DIVE COMPUTER · 5M SAFETY STOP',
    completedSub: '5m / 3-minute decompression safety stop completed',
    curDepth: 'Depth:',
    targetZone: 'Target:',
    remAir: 'Tank:',
    dsmbTitle: 'Surface Marker Buoy (DSMB)',
    dsmbDeployed: 'Deployed (+150 pts)',
    dsmbOrange: '🟠 Orange Standard DSMB',
    dsmbYellow: '🟡 Yellow Night DSMB',
    dsmbNone: 'None',
    dsmbDeployBtn: '🎈 Deploy DSMB Now (2s Anim)',
    dsmbDeploying: '🎈 Deploying DSMB to surface…',
    postcardBtn: '🖼️ Export Dive Summary Card (JPG)',
    photosCountPrefix: 'Captured ',
    photosCountSuffix: ' underwater photos',
    confirmSave: (n) => `Save ${n} captured underwater photos before exiting?`,
    guideDeep: (d) => `Use BCD + to ascend slowly ${d}m into the 5.0m stop zone`,
    guideShallow: (d) => `Too shallow! Use BCD − to descend ${d}m back into the 5.0m zone`,
    guideInZone: 'In 4.0m–6.0m safety stop zone — hold neutral buoyancy!',
    highlightTitle: '🎬 Dive Highlight Reel',
    highlightFramesUnit: 'clips',
    highlightPlay: '▶ Play',
    highlightPause: '⏸ Pause',
    saveHighlightBtn: '💾 Save Highlight Collage (JPG)',
    saveAndExitBtn: '💾 Save & Exit Game',
    exitDirectBtn: '🚪 Exit Directly',
    exitConfirmPrompt: 'Save your dive highlights & photos before exiting, or exit directly?',
  },
  fr: {
    headerTitle: 'ORDINATEUR · PALIER DE SÉCURITÉ 5M',
    completedSub: 'Palier de sécurité 5m / 3 min terminé',
    curDepth: 'Prof. :',
    targetZone: 'Cible :',
    remAir: 'Bloc :',
    dsmbTitle: 'Parachute de Palier (DSMB)',
    dsmbDeployed: 'Déployé (+150 pts)',
    dsmbOrange: '🟠 DSMB Orange Standard',
    dsmbYellow: '🟡 DSMB Jaune Nuit',
    dsmbNone: 'Aucun',
    dsmbDeployBtn: '🎈 Lancer le DSMB (2s)',
    dsmbDeploying: '🎈 Envoi du parachute en surface…',
    postcardBtn: '🖼️ Exporter la Carte Bilan (JPG)',
    photosCountPrefix: 'Photos prises : ',
    photosCountSuffix: '',
    confirmSave: (n) => `Enregistrer les ${n} photos sous-marines avant de quitter ?`,
    guideDeep: (d) => `Utilisez BCD + pour remonter doucement de ${d}m vers 5.0m`,
    guideShallow: (d) => `Trop peu profond ! Utilisez BCD − pour descendre de ${d}m vers 5.0m`,
    guideInZone: 'Dans la zone 4.0m–6.0m — maintenez la flottabilité neutre !',
    highlightTitle: '🎬 Moments Forts de la Plongée',
    highlightFramesUnit: 'plans',
    highlightPlay: '▶ Lire',
    highlightPause: '⏸ Pause',
    saveHighlightBtn: '💾 Enregistrer la Planche (JPG)',
    saveAndExitBtn: '💾 Enregistrer et Quitter',
    exitDirectBtn: '🚪 Quitter Sans Sauver',
    exitConfirmPrompt: 'Enregistrer vos moments forts et photos avant de quitter, ou quitter directement ?',
  },
};
