import { GearShopProduct, GearStatDelta } from '../engine/progressionStore';
import { LanguageCode } from './translations';
import { convertZhTwToCn } from './worldMapI18n';

const SHOP_CAT_I18N: Record<string, Record<LanguageCode, string>> = {
  '全部': { 'zh-TW': '全部', 'zh-CN': '全部', ja: 'すべて', en: 'All', fr: 'Tout' },
  '面鏡/防霧': { 'zh-TW': '面鏡/防霧', 'zh-CN': '面镜/防雾', ja: 'マスク/防曇', en: 'Mask / Anti-Fog', fr: 'Masque / Anti-Buée' },
  '電腦錶': { 'zh-TW': '電腦錶', 'zh-CN': '电脑表', ja: 'ダイブコン', en: 'Computers', fr: 'Ordinateurs' },
  '蛙鞋': { 'zh-TW': '蛙鞋', 'zh-CN': '脚蹼', ja: 'フィン', en: 'Fins', fr: 'Palmes' },
  '防寒衣/乾衣': { 'zh-TW': '防寒衣/乾衣', 'zh-CN': '湿衣/干衣', ja: 'スーツ', en: 'Suits', fr: 'Combinaisons' },
  '照明/攝影': { 'zh-TW': '照明/攝影', 'zh-CN': '照明/摄影', ja: 'ライト/撮影', en: 'Lights / Photo', fr: 'Phares / Photo' },
  '安全/導航': { 'zh-TW': '安全/導航', 'zh-CN': '安全/导航', ja: '安全/ナビ', en: 'Safety / Nav', fr: 'Sécurité / Nav' },
  '呼吸/配重': { 'zh-TW': '呼吸/配重', 'zh-CN': '呼吸/配重', ja: 'レギュ/ウェイト', en: 'Reg / Weight', fr: 'Dét. / Lest' },
};

const GEAR_ITEM_I18N: Record<string, {
  en: { name: string; desc: string };
  fr: { name: string; desc: string };
  ja: { name: string; desc: string };
}> = {
  'dive-computer-oled': {
    en: { name: 'OLED Color Dive Computer', desc: '+15% NDL margin with crisp high-contrast underwater readout' },
    fr: { name: 'Ordinateur de plongée OLED couleur', desc: 'Marge NDL +15 % et lecture sous-marine haute visibilité' },
    ja: { name: 'OLED カラーダイブコンピュータ', desc: 'NDL余裕時間+15%、高コントラスト水中表示' },
  },
  'dive-computer-ai': {
    en: { name: 'Air-Integrated Dive Computer', desc: 'Wireless tank pressure integration cuts SAC air burn by 5%' },
    fr: { name: 'Ordinateur à gestion d’air sans fil', desc: 'Suivi pression bouteille en direct, -5 % conso air' },
    ja: { name: 'ワイヤレス残圧トランスミッター対応コン', desc: '残圧連動でガス消費率を5%削減' },
  },
  'dive-computer-tec': {
    en: { name: 'Trimix Tech Dive Computer', desc: 'Advanced Bühlmann deco engine with +20% NDL buffer' },
    fr: { name: 'Ordinateur technique 3 gaz', desc: 'Algorithme Bühlmann avancé, marge NDL +20 %' },
    ja: { name: '3ガス対応テックダイブコンピュータ', desc: 'Bühlmann減圧アルゴリズム、NDL+20%' },
  },
  'wrist-timer-pro': {
    en: { name: '300m Mechanical Dive Timer', desc: 'Classic rotating bezel backup bottom timer' },
    fr: { name: 'Montre de plongée mécanique 300 m', desc: 'Lunette tournante classique en secours' },
    ja: { name: '300m メカニカルダイブウォッチ', desc: '回転ベゼル付きクラシック予備タイマー' },
  },
  'hud-mask-display': {
    en: { name: 'HUD Heads-Up Mask Display', desc: 'Projects depth & safety alerts right on the mask rim' },
    fr: { name: 'Affichage tête haute HUD masque', desc: 'Projette profondeur et alertes sur le bord du masque' },
    ja: { name: 'HUD ヘッドアップマスクディスプレイ', desc: 'マスク縁に水深と安全警告を投影' },
  },
  'digital-depth-gauge': {
    en: { name: 'Digital Bottom Timer & Depth Gauge', desc: 'Precise ascent rate & average depth readout' },
    fr: { name: 'Profondimètre numérique Bottom Timer', desc: 'Vitesse de remontée et profondeur moyenne précises' },
    ja: { name: 'デジタル水深計（ボトムタイマー）', desc: '浮上速度と平均水深を精密表示' },
  },
  'nitrox-analyzer': {
    en: { name: 'Portable Nitrox O₂ Analyzer', desc: 'Standard gas analyzer for enriched air dives' },
    fr: { name: 'Analyseur Nitrox O₂ portable', desc: 'Contrôle standard de la teneur en oxygène' },
    ja: { name: 'ポータブル酸素濃度アナライザー', desc: 'ナイトロックス潜水前の標準酸素チェック機器' },
  },
  'compass-pod-console': {
    en: { name: 'Dual SPG + Compass Console', desc: 'Clear tank pressure and magnetic bearing combo' },
    fr: { name: 'Console double mano + compas', desc: 'Lecture claire pression et cap sous-marin' },
    ja: { name: '残圧計＆コンパス 2連コンソール', desc: '残圧と水中方位をひと目で確認' },
  },
  'carbon-fins': {
    en: { name: 'Carbon Fiber Long Fins', desc: 'High-efficiency snap thrust (+15% swim speed)' },
    fr: { name: 'Palmes longues carbone', desc: 'Propulsion optimisée (+15 % vitesse de nage)' },
    ja: { name: 'カーボンファイバー・ロングフィン', desc: '推進効率を大幅強化（泳速+15%）' },
  },
  'jet-fins-rubber': {
    en: { name: 'Classic Rubber Jet Fins', desc: 'Vented stability in strong current, -6% air burn' },
    fr: { name: 'Palmes Jet en caoutchouc', desc: 'Stabilité exemplaire dans le courant, -6 % air' },
    ja: { name: 'クラシック・ラバージェットフィン', desc: '強流でのあおり足安定性抜群、省気+6%' },
  },
  'split-fins-pro': {
    en: { name: 'Pro Split-Blade Fins', desc: 'Effortless flutter propulsion (+10% swim speed)' },
    fr: { name: 'Palmes fendues haute efficacité', desc: 'Palmation fluide sans fatigue (+10 % vitesse)' },
    ja: { name: 'プロ・スプリットフィン', desc: '軽いキックで楽に推進（泳速+10%）' },
  },
  'spring-strap-fins': {
    en: { name: 'Steel Spring-Strap Tech Fins', desc: 'Fast donning and crisp maneuverability' },
    fr: { name: 'Palmes techniques à ressorts inox', desc: 'Enfilage rapide et contrôle précis' },
    ja: { name: 'スプリングストラップ・テックフィン', desc: '着脱が容易で精密なキックコントロール' },
  },
  'travel-light-fins': {
    en: { name: 'Compact Travel Reef Fins', desc: 'Nimble turning around delicate coral bommies' },
    fr: { name: 'Palmes courtes de voyage', desc: 'Maniabilité idéale près des récifs coralliens' },
    ja: { name: '軽量トラベル・ショートフィン', desc: 'サンゴ礁周りの細かい旋回に最適' },
  },
  'freedive-blade-fins': {
    en: { name: 'Fiberglass Streamline Fins', desc: 'Long-distance cruising efficiency (+14% speed)' },
    fr: { name: 'Palmes profilées fibre de verre', desc: 'Glisse efficace sur longue distance (+14 % vitesse)' },
    ja: { name: 'グラスファイバー・ロングブレードフィン', desc: '長距離クルージングの推進力+14%' },
  },
  'rk3-hd-fins': {
    en: { name: 'Heavy Negative HD Trim Fins', desc: 'Perfect foot ballast for drysuit horizontal trim' },
    fr: { name: 'Palmes lourdes HD négatives', desc: 'Maintient parfaitement les jambes en étanche' },
    ja: { name: '高密度ネガティブ・ハードフィン', desc: 'ドライスーツの水平トリム維持に最適' },
  },
  'neon-coral-fins': {
    en: { name: 'Hi-Vis Coral Pink Fins', desc: 'Easy buddy recognition in busy reef sites' },
    fr: { name: 'Palmes corail haute visibilité', desc: 'Repérage immédiat par votre binôme' },
    ja: { name: '高視認性コーラルピンクフィン', desc: 'バディから見つけやすい視認カラー' },
  },
  'titanium-fin-springs': {
    en: { name: 'Titanium Heel Spring Straps', desc: 'Corrosion-proof secure fin heel tension' },
    fr: { name: 'Sangles à ressorts en titane', desc: 'Inoxydables et maintien optimal du talon' },
    ja: { name: 'チタン製フィンスプリングストラップ', desc: '錆びにくく抜群のフィット感' },
  },
  'thermal-vest-2mm': {
    en: { name: '2mm Titanium Thermal Vest', desc: 'Extends cold-water comfort by +3°C' },
    fr: { name: 'Gilet thermique titane 2 mm', desc: 'Tolérance au froid améliorée de +3 °C' },
    ja: { name: '2mm チタンコーティング保温ベスト', desc: '低水温の快適域を+3°C拡大' },
  },
  'hooded-vest-5mm': {
    en: { name: '5mm Hooded Thermal Vest', desc: 'Cuts head heat loss (+4°C warmth)' },
    fr: { name: 'Sous-veste cagoule 5 mm', desc: 'Réduit la perte thermique (+4 °C)' },
    ja: { name: '5mm フード付き保温ベスト', desc: '頭部の放熱を抑え耐寒性+4°C' },
  },
  'dry-gloves': {
    en: { name: '5mm Kevlar Dive Gloves', desc: 'Warm abrasion protection for wrecks & cold dives' },
    fr: { name: 'Gants néoprène Kevlar 5 mm', desc: 'Protection froid et épaves (+3 °C)' },
    ja: { name: '5mm ケブラー防寒グローブ', desc: '冷海・沈船での保温と耐切創保護' },
  },
  'drysuit-undergarment': {
    en: { name: '400g Fleece Drysuit Undergarment', desc: 'Essential arctic/fjord thermal layer (+6°C)' },
    fr: { name: 'Sous-vêtement étanche polaire 400 g', desc: 'Indispensable en eau glacée (+6 °C)' },
    ja: { name: '400g フリース・ドライインナー', desc: '極寒ダイビング必須の保温層（+6°C）' },
  },
  'titanium-rashguard': {
    en: { name: 'UPF50+ Long-Sleeve Rashguard', desc: 'Prevents stinging contact & eases suit donning' },
    fr: { name: 'Lycra manches longues UPF50+', desc: 'Protège du soleil et des cnidaires' },
    ja: { name: 'UPF50+ 長袖ラッシュガード', desc: 'クラゲ・紫外線対策＆スーツ着脱補助' },
  },
  'neoprene-boots-5mm': {
    en: { name: '5mm Hard-Sole Dive Boots', desc: 'Stable grip on rocky shore entries' },
    fr: { name: 'Bottillons semelle dure 5 mm', desc: 'Adhérence sûre lors des mises à l’eau du bord' },
    ja: { name: '5mm ハードソール・ダイブブーツ', desc: '岩場エントリーでも滑らず安定' },
  },
  'drysuit-neck-seal': {
    en: { name: 'Quick-Lock Silicone Neck Seal', desc: 'Comfortable watertight seal for cold dives' },
    fr: { name: 'Collerette étanche silicone', desc: 'Étanchéité confortable sans compression' },
    ja: { name: 'クイック交換シリコンネックシール', desc: '締め付けが少なく高い密閉性' },
  },
  'heated-undervest': {
    en: { name: 'Carbon Heated Thermal Vest', desc: 'Active battery core heating (+7°C warmth)' },
    fr: { name: 'Gilet chauffant carbone sur batterie', desc: 'Chauffage actif du torse (+7 °C)' },
    ja: { name: 'バッテリー式カーボン電熱ベスト', desc: '冷水深場でコア体温を積極保温（+7°C）' },
  },
  'camo-wetsuit-skin': {
    en: { name: 'Camo Free-Dive Wetsuit Skin', desc: 'Blends into reef shadows to calm shy fish' },
    fr: { name: 'Combinaison camouflage', desc: 'Approche discrète de la faune récifale' },
    ja: { name: 'カモフラージュ・ウェットスキン', desc: '岩礁に溶け込み魚を驚かせにくい設計' },
  },
  'backup-torch': {
    en: { name: '1500lm High-CRI Backup Torch', desc: 'Cuts dive light battery consumption by 30%' },
    fr: { name: 'Lampe de secours 1500 lm CRI élevé', desc: 'Consommation batterie réduite de 30 %' },
    ja: { name: '1500lm 高演色バックアップライト', desc: 'ライト電池消費を30%軽減' },
  },
  'canister-light': {
    en: { name: 'Hip-Mount Canister Primary Light', desc: 'Cave-grade beam cuts battery drain by 40%' },
    fr: { name: 'Phare déporté canister spéléo', desc: 'Autonomie étendue, -40 % conso batterie' },
    ja: { name: '腰掛けキャニスター・メインライト', desc: '洞窟対応高効率ライト（省電力40%）' },
  },
  'video-light-5000': {
    en: { name: '5000lm CRI96 Video Light', desc: 'Restores vivid reds & boosts photo score +15%' },
    fr: { name: 'Phare vidéo 5000 lm CRI96', desc: 'Restitue les couleurs vives (+15 % score photo)' },
    ja: { name: '5000lm CRI96 水中ビデオライト', desc: '本来の鮮やかな色彩を復元（写真得点+15%）' },
  },
  'uv-fluoro-light': {
    en: { name: 'UV Fluoro Night-Dive Torch', desc: 'Reveals glowing coral fluorescence at night' },
    fr: { name: 'Lampe UV fluorescence nocturne', desc: 'Révèle la biofluorescence des coraux' },
    ja: { name: 'UV 蛍光ナイトダイビングライト', desc: 'サンゴやイソギンチャクの蛍光発光を観察' },
  },
  'camera-tray-arms': {
    en: { name: 'Carbon Dual-Arm Camera Tray', desc: 'Stabilizes underwater framing & trim' },
    fr: { name: 'Platine double bras carbone', desc: 'Stabilise la prise de vue et le trim' },
    ja: { name: 'カーボン製デュアルアーム・カメラトレイ', desc: '水中撮影のブレを抑え姿勢を安定化' },
  },
  'red-clip-filter': {
    en: { name: '55mm Snap-On Red Filter', desc: 'Restores warm red tones in midwater' },
    fr: { name: 'Filtre rouge amovible 55 mm', desc: 'Compense l’absorption du rouge à moyenne profondeur' },
    ja: { name: '55mm 着脱式レッドフィルター', desc: '中層域で失われる赤色波長を補正' },
  },
  'macro-diopter-10': {
    en: { name: '+10 Wet Macro Diopter Lens', desc: 'Sharp close-ups on nudibranchs & pygmy seahorses' },
    fr: { name: 'Bonnette macro humide +10', desc: 'Gros plans nets sur nudibranches et hippocampes' },
    ja: { name: '+10 クローズアップ・マクロ湿式レンズ', desc: 'ウミウシ・ピグミー撮影で高得点' },
  },
  'dome-port-6in': {
    en: { name: '6-Inch Wide-Angle Dome Port', desc: 'Eliminates refraction distortion on big pelagics' },
    fr: { name: 'Dôme grand-angle 6 pouces', desc: 'Supprime la distorsion pour la faune pélagique' },
    ja: { name: '6インチ ワイドドームポート', desc: '水中屈折を抑え大物撮影に最適' },
  },
  'beacon-strobe-mini': {
    en: { name: 'Night Tank Marker Strobe', desc: 'Helps buddies track you cleanly in the dark' },
    fr: { name: 'Balise flash de bloc nocturne', desc: 'Visibilité immédiate de nuit pour votre binôme' },
    ja: { name: 'ナイトダイブ用タンクストロボ灯', desc: '暗闇でバディに現在地を明示' },
  },
  'anti-fog-gel': {
    en: { name: 'Long-Lasting Anti-Fog Gel', desc: 'Slows mask fog buildup significantly (-60%)' },
    fr: { name: 'Gel anti-buée longue durée', desc: 'Retarde fortement la formation de buée (-60 %)' },
    ja: { name: '長時間タイプ・マスク曇り止めジェル', desc: 'マスクの曇り発生を大幅に抑制' },
  },
  'anti-fog-spray-pro': {
    en: { name: 'Nano Hydrophilic Defog Spray', desc: 'Enables 1-tap instant mask defogging' },
    fr: { name: 'Spray anti-buée nano hydrophile', desc: 'Désembuage instantané en un geste' },
    ja: { name: 'ナノ親水マスク曇り止めスプレー', desc: 'ワンタップ即時クリアに対応' },
  },
  'anti-fog-film-insert': {
    en: { name: 'Permanent Optical Anti-Fog Film', desc: 'Medical-grade insert blocks 100% of mask fog' },
    fr: { name: 'Film optique anti-buée permanent', desc: 'Bloque 100 % de la buée toute la plongée' },
    ja: { name: '日本製・永久防曇フィルムシート', desc: '潜水中のマスク曇りを100%防止' },
  },
  'heated-anti-fog-mask': {
    en: { name: 'Heated Anti-Fog Low-Iron Mask', desc: 'Active micro-heating keeps glass crystal clear' },
    fr: { name: 'Masque chauffant anti-buée', desc: 'Micro-chauffage intégré, zéro buée en eau froide' },
    ja: { name: '電熱防曇・低鉄ガラスマスク', desc: '冷水深場でも一切曇らないアクティブ防曇' },
  },
  'pro-dsmb': {
    en: { name: 'Hi-Vis 1.8m Surface Marker Buoy', desc: 'Boosts safety stop & surfacing marker score' },
    fr: { name: 'Parachute de palier 1,8 m', desc: 'Sécurité palier et bonus de signalisation' },
    ja: { name: '高視認 1.8m フロート（DSMB）', desc: '安全停止と浮上合図のスコア加算' },
  },
  'finger-spool-30m': {
    en: { name: '30m Aluminum Finger Spool', desc: 'Essential reel for DSMB launch & line guiding' },
    fr: { name: 'Spool aluminium 30 m', desc: 'Indispensable pour déployer le parachute' },
    ja: { name: '30m アルミ・フィンガースプール', desc: 'フロート打ち上げやガイドラインに必携' },
  },
  'reef-hook': {
    en: { name: 'Double-Ended Steel Reef Hook', desc: 'Locks steadily in heavy drift currents (+22% resist)' },
    fr: { name: 'Crochet de récif double inox', desc: 'Maintien stable en courant fort (+22 %)' },
    ja: { name: 'ステンレス製リーフフック', desc: '強流ポイントで安定して待機可能' },
  },
  'titanium-knife': {
    en: { name: 'Titanium Rust-Free Dive Knife', desc: 'Extra points for clearing fishing line & debris' },
    fr: { name: 'Couteau de plongée titane', desc: 'Bonus pour le ramassage des déchets marins' },
    ja: { name: 'チタン製・防錆ダイブナイフ', desc: '漁網や海中ゴミ回収で追加ボーナス' },
  },
  'wrist-compass': {
    en: { name: 'Luminous Oil-Filled Compass', desc: 'Precise heading control back to boat or shore' },
    fr: { name: 'Compas poignet luminescent', desc: 'Navigation précise vers le bateau ou la côte' },
    ja: { name: '蓄光オイル入りリストコンパス', desc: '正確な水中ナビゲーションをサポート' },
  },
  'tank-shaker': {
    en: { name: 'Magnetic Aluminum Tank Shaker', desc: 'Alert buddies quietly when spotting pelagics' },
    fr: { name: 'Shaker magnétique en aluminium', desc: 'Signale rapidement une observation à votre binôme' },
    ja: { name: 'マグネット式タンクシェーカー', desc: '大物発見時にバディへ素早く通知' },
  },
  'slate-pencil': {
    en: { name: 'Luminous Underwater Slate', desc: 'Log sightings & share gas status underwater' },
    fr: { name: 'Ardoise sous-marine luminescente', desc: 'Notez espèces et pression sous l’eau' },
    ja: { name: '蓄光・水中スレート＆鉛筆', desc: '水中での生物名や残圧連絡に便利' },
  },
  'surface-whistle': {
    en: { name: 'High-dB Surface Whistle & Air Horn', desc: 'Long-range boat recall signal on rough swells' },
    fr: { name: 'Sifflet & corne de surface', desc: 'Signal sonore puissant pour le bateau' },
    ja: { name: '大音量ホイッスル＆エアホーン', desc: '波のある海面でボートへ合図' },
  },
  'cave-line-arrows': {
    en: { name: 'Glow Cave Line Arrows', desc: 'Safe exit marking in caverns & blue caves' },
    fr: { name: 'Flèches phosphorescentes spéléo', desc: 'Repérage de sortie sécurisé en grotte' },
    ja: { name: '蓄光ラインマーカー矢印', desc: '洞窟・青の洞窟での安全な退出目印' },
  },
  'rescue-pocket-mask': {
    en: { name: 'One-Way Valve Rescue Mask', desc: 'Pro surface rescue breathing equipment' },
    fr: { name: 'Masque de secours valve anti-retour', desc: 'Équipement pro d’insufflation en surface' },
    ja: { name: '一方向弁・レスキューポケットマスク', desc: 'レスキュー訓練の水面人工呼吸用' },
  },
  'balanced-reg-pro': {
    en: { name: 'Cold-Water Balanced Titanium Reg', desc: 'Ultra-low breathing effort cuts air use by 8%' },
    fr: { name: 'Détendeur compensé titane eau froide', desc: 'Respiration facile, -8 % consommation d’air' },
    ja: { name: '寒冷地対応バランス型チタンレギュ', desc: '低い呼吸抵抗でガス消費を8%削減' },
  },
  'long-hose-2m': {
    en: { name: '2.1m DIR Long-Hose Second Stage', desc: 'Standard streamlined gas-sharing setup' },
    fr: { name: 'Flexible long 2,1 m DIR', desc: 'Configuration standard de partage d’air' },
    ja: { name: '2.1m テックロングホース・セカンド', desc: 'エアシェア対応の流線型セッティング' },
  },
  'swivel-regulator': {
    en: { name: '360° Swivel Reg Adapter', desc: 'Zero jaw tug when turning your head' },
    fr: { name: 'Raccord pivotant 360° détendeur', desc: 'Confort total lors des rotations de tête' },
    ja: { name: '360° スイベル・レギュアダプター', desc: '首を振っても口元が引っ張られない快適設計' },
  },
  'custom-mouthpiece': {
    en: { name: 'Custom Moldable Mouthpiece', desc: 'Eliminates jaw fatigue on long bottom times' },
    fr: { name: 'Embout buccal thermoformable', desc: 'Évite la fatigue de la mâchoire' },
    ja: { name: 'カスタム成型マウスピース', desc: '長時間潜水でも顎が疲れにくい設計' },
  },
  'backplate-wing-ss': {
    en: { name: 'Stainless Backplate & Donut Wing', desc: 'Peak horizontal trim & minimal water drag' },
    fr: { name: 'Plaque inox & aile donut', desc: 'Trim horizontal parfait et traînée réduite' },
    ja: { name: 'ステンレスバックプレート＆ドーナツウイング', desc: '理想の水平トリムと低抵抗を実現' },
  },
  'trim-weight-pockets': {
    en: { name: '1kg Cam-Band Trim Pockets', desc: 'Fine-tune balance for effortless flat trim' },
    fr: { name: 'Poches à lest de trim 1 kg', desc: 'Ajuste l’équilibre pour un trim parfaitement plat' },
    ja: { name: 'タンクベルト用 1kg トリムウェイトポケット', desc: '重心を微調整し水平姿勢をキープ' },
  },
  'soft-mesh-weights': {
    en: { name: 'Soft Mesh Shot Weights', desc: 'Contours gently along hips without pinching' },
    fr: { name: 'Poches à grenaille souples', desc: 'Épouse les hanches confortablement' },
    ja: { name: 'ソフトメッシュ・ショットウェイト', desc: '腰骨に優しくフィットする鉛袋' },
  },
  'double-ender-bolt': {
    en: { name: 'Stainless Double-Ender Snap Set (4x)', desc: 'Clips SPG, torch & camera snugly with zero dangle' },
    fr: { name: 'Lot de 4 mousquetons inox', desc: 'Maintient mano, lampe et caméra sans traînée' },
    ja: { name: 'ステンレス・ダブルエンダー 4本セット', desc: '残圧計・ライトの垂れ下がりを防止' },
  },
  'tank-banger-band': {
    en: { name: 'Silicone Tank Anti-Slip Strap', desc: 'Locks cylinder stability to protect trim' },
    fr: { name: 'Sangle silicone antidérapante', desc: 'Empêche tout glissement de la bouteille' },
    ja: { name: 'シリコン製タンク滑り止めバンド', desc: 'タンクのズレを防ぎトリムを安定' },
  },
  'dpv-quick-tow': {
    en: { name: 'DPV Quick-Release Tow Cord', desc: 'Streamlined scooter cruising kit' },
    fr: { name: 'Longe largage rapide scooter DPV', desc: 'Navigation fluide avec propulseur sous-marin' },
    ja: { name: 'DPV クイックリリース曳航コード', desc: '水中スクーター巡航をさらに快適に' },
  },
};

export function localizeShopCategory(categoryZh: string, lang: LanguageCode): string {
  return SHOP_CAT_I18N[categoryZh]?.[lang] ?? categoryZh;
}

export function formatGearStatBadge(effects: GearStatDelta, lang: LanguageCode, fallbackZh: string): string {
  if (lang === 'zh-TW') return fallbackZh;
  const parts: string[] = [];
  const label = (cn: string, ja: string, en: string, fr: string) =>
    lang === 'zh-CN' ? cn : lang === 'ja' ? ja : lang === 'fr' ? fr : en;
  if (effects.speedPct) parts.push(`${label('游速', '泳速', 'Speed', 'Vitesse')} +${effects.speedPct}%`);
  if (effects.turnRatePct) parts.push(`${label('转向', '旋回', 'Turn', 'Virage')} +${effects.turnRatePct}%`);
  if (effects.trimStabilityPct) parts.push(`Trim +${effects.trimStabilityPct}%`);
  if (effects.sacReducePct) parts.push(`${label('省气', '省気', 'Air', 'Air')} +${effects.sacReducePct}%`);
  if (effects.ndlPct) parts.push(`NDL +${effects.ndlPct}%`);
  if (effects.batterySavePct) parts.push(`${label('省电', '省電', 'Battery', 'Batterie')} +${effects.batterySavePct}%`);
  if (effects.coldResistC) parts.push(`${label('耐寒', '耐寒', 'Warmth', 'Froid')} +${effects.coldResistC}°C`);
  if (effects.maskFogResistPct) parts.push(`${label('防雾', '防曇', 'Anti-Fog', 'Anti-Buée')} +${effects.maskFogResistPct}%`);
  if (effects.instantDefog) parts.push(label('一键除雾', 'ワンタップ除霧', '1-Tap Defog', 'Désembuage 1-clic'));
  if (effects.currentResistPct) parts.push(`${label('抗流', '抗流', 'Current', 'Courant')} +${effects.currentResistPct}%`);
  if (effects.fishStealthPct) parts.push(`${label('鱼群亲近', '魚接近', 'Stealth', 'Discrétion')} +${effects.fishStealthPct}%`);
  if (effects.trashBonusPct) parts.push(`${label('捡垃圾', '清掃', 'Cleanup', 'Nettoyage')} +${effects.trashBonusPct}%`);
  if (effects.scorePct) parts.push(`${label('得分', '得点', 'Score', 'Score')} +${effects.scorePct}%`);
  return parts.length > 0 ? parts.join(' · ') : convertZhTwToCn(fallbackZh);
}

export function localizeGearProduct(
  product: GearShopProduct,
  lang: LanguageCode
): { name: string; desc: string; statBadge: string; category: string } {
  const category = localizeShopCategory(product.category, lang);
  const statBadge = formatGearStatBadge(product.effects, lang, product.statBadge);
  if (lang === 'zh-TW') {
    return { name: product.name, desc: product.desc, statBadge, category };
  }
  if (lang === 'zh-CN') {
    return {
      name: convertZhTwToCn(product.name),
      desc: convertZhTwToCn(product.desc),
      statBadge,
      category,
    };
  }
  const entry = GEAR_ITEM_I18N[product.id];
  if (entry) {
    return { ...entry[lang], statBadge, category };
  }
  return { name: product.name, desc: product.desc, statBadge, category };
}
