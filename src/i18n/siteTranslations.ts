import { DiveSite } from '../types/dive';
import { LanguageCode } from './translations';
import { convertZhTwToCn } from './worldMapI18n';

interface SiteTranslationEntry {
  en: { name: string; desc: string; culture?: string };
  fr: { name: string; desc: string; culture?: string };
  ja?: { name: string; desc: string; culture?: string };
}

const SITE_TRANSLATIONS: Record<string, SiteTranslationEntry> = {
  'kenting-houbihu': {
    en: {
      name: 'Kenting · Houbihu Coral Reef (Taiwan)',
      desc: 'Authentic Kenting reef plateau with coral sand, wave ripples, calcified bommies, and warm Kuroshio waters.',
      culture: 'Historically a traditional Hengchun fishing harbor, Houbihu became a marine reserve in the 1990s blending local conservation with iconic shore & boat diving.',
    },
    fr: {
      name: 'Kenting · Récif de Houbihu (Taïwan)',
      desc: 'Plateau corallien de Kenting avec sable blanc, patates de corail et eaux chaudes du Kuroshio.',
      culture: 'Ancien port de pêche traditionnel devenu réserve marine dans les années 1990, symbole de la plongée à Taïwan.',
    },
    ja: {
      name: '墾丁・後壁湖サンゴ礁（台湾）',
      desc: '黒潮の温かい水流が育む白砂と石灰岩のサンゴ礁。初心者から楽しめる台湾定番ポイント。',
    },
  },
  'kenting-outlet': {
    en: {
      name: 'Kenting · Nuclear Outlet Reef 3D (Taiwan)',
      desc: 'Warm coastal current channel bordered by vibrant staghorn and rose coral gardens.',
      culture: 'Famous local reef terrace where warm outflow currents nurture dense soft & hard corals year-round.',
    },
    fr: {
      name: 'Kenting · Récif de Outlet 3D (Taïwan)',
      desc: 'Chenal côtier chaud bordé de jardins luxuriants de coraux cornes de cerf et coraux roses.',
      culture: 'Terrasse récifale locale réputée pour ses courants chauds nourrissant une biodiversité exceptionnelle.',
    },
    ja: {
      name: '墾丁・出水口リーフ 3D（台湾）',
      desc: '温かい放流水が作る豊かなサンゴ花園と3つのアーチ地形。ソフトコーラルと熱帯魚が密集。',
    },
  },
  'kenting-wanlitong': {
    en: {
      name: 'Kenting · Wanlitong Reef (Taiwan)',
      desc: 'Gentle limestone reef slope ideal for buoyancy training and sea turtle sightings.',
    },
    fr: {
      name: 'Kenting · Récif de Wanlitong (Taïwan)',
      desc: 'Pente calcaire douce idéale pour la maîtrise de la flottabilité et l’observation des tortues.',
    },
    ja: {
      name: '墾丁・万里桐ドロップオフ（台湾）',
      desc: 'なだらかな石灰岩リーフから落ち込む壁面地形。中性浮力練習とウミガメ観察に最適。',
    },
  },
  'truk-shipwreck': {
    en: {
      name: 'Chuuk Lagoon · SS Pelagic Freighter Wreck',
      desc: 'Sunken 1940s steel cargo vessel resting upright on a sandy shoal. Rewarding overhangs for torch exploration.',
    },
    fr: {
      name: 'Lagon de Chuuk · Épave de Cargo SS Pelagic',
      desc: 'Cargo en acier des années 1940 posé droit sur le sable, idéal pour l’exploration au phare.',
    },
    ja: {
      name: 'チューク環礁・大型貨物船沈船（SS Pelagic）',
      desc: '砂地に直立する1940年代の鋼鉄貨物船。ライトで船倉や魚群を照らして探索。',
    },
  },
  'green-island-shihlang': {
    en: {
      name: 'Green Island · Shihlang & Steel Reef (Taiwan)',
      desc: 'Crystal-clear 35m Kuroshio visibility, giant Porites coral bommie, 3-tier steel reef, and seahorse mailbox.',
    },
    fr: {
      name: 'Île Verte · Shihlang & Récif d’Acier (Taïwan)',
      desc: 'Visibilité cristalline de 35 m dans le Kuroshio, patate de corail géante, récif en acier et boîte aux lettres sous-marine.',
    },
    ja: {
      name: '緑島・石朗 キノコサンゴ＆鋼鉄礁（台湾）',
      desc: '透明度35mの黒潮ブルー。巨大キノコサンゴ、鋼鉄礁、世界有名な海底ポストが揃う。',
    },
  },
  'orchid-island-wreck': {
    en: {
      name: 'Orchid Island · Badai Bay 1983 Shipwreck (Taiwan)',
      desc: 'Historic split two-section 1983 bulk cement carrier (MV Korean Castle) encrusted with gorgonians and schooling jacks.',
    },
    fr: {
      name: 'Île des Orchidées · Épave historique de Badai Bay (Taïwan)',
      desc: 'Épave historique en deux sections du vraquier MV Korean Castle (1983), couverte de gorgones et bancs de carangues.',
    },
    ja: {
      name: '蘭嶼・八代湾 1983年貨物船沈船（台湾）',
      desc: '1983年沈没の二分割セメント運搬船「堡塁号」。貨物倉・煙突・プロペラと魚群が見どころ。',
    },
  },
  'okinawa-blue-cave': {
    en: {
      name: 'Okinawa · Blue Cave (Cape Maeda, Japan)',
      desc: 'Swim through a 14m sea cave tunnel illuminated by glowing sapphire sunlight reflections.',
      culture: 'Sacred coastal headland from the Ryukyu Kingdom era where fishermen prayed for safe passage; its limestone cavern glows brilliant cobalt blue.',
    },
    fr: {
      name: 'Okinawa · Grotte Bleue (Cap Maeda, Japon)',
      desc: 'Tunnel marin de 14 m illuminé par des reflets solaires bleu saphir spectaculaires.',
      culture: 'Cap sacré de l’époque du royaume des Ryūkyū, célèbre pour sa caverne calcaire rayonnante.',
    },
    ja: {
      name: '沖縄・真栄田岬 青の洞窟（日本）',
      desc: '14mの海蝕洞トンネルを抜けると太陽光が反射する神秘のサファイアブルー。',
    },
  },
  'penghu-artificial-reef': {
    en: {
      name: 'Penghu · Artificial Reef Sanctuary (Taiwan)',
      desc: 'Hollow concrete reef-ball modules colonized by sea fans, staghorn corals, and reef fish.',
      culture: 'Inspired by Penghu’s centuries-old basalt stone fish weirs, modern artificial reefs restore sandy seabeds into thriving habitats.',
    },
    fr: {
      name: 'Penghu · Sanctuaire de Récifs Artificiels (Taïwan)',
      desc: 'Modules récifaux en béton colonisés par des gorgones, coraux cornes de cerf et bancs de poissons.',
      culture: 'Inspirés des pièges à poissons en basalte traditionnels de Penghu, ces récifs régénèrent la vie marine.',
    },
    ja: {
      name: '澎湖・人工魚礁サンクチュアリ（台湾）',
      desc: '大型コンクリート魚礁にウミウチワやエダサンゴ、スズメダイの群れが定着。',
    },
  },
  'suao-cargo-wreck': {
    en: {
      name: 'Suao · Giant Cargo Shipwreck (Taiwan)',
      desc: 'Towering 44m ocean freighter wreck covered in rose corals, sea fans, and lush seagrass.',
      culture: 'Historic eastern Taiwan port where a retired cargo ship was sunk as an artificial reef castle for marine life.',
    },
    fr: {
      name: 'Suao · Grande Épave de Cargo (Taïwan)',
      desc: 'Immense cargo de 44 m couvert de coraux roses, de gorgones et d’herbiers marins.',
      culture: 'Port historique de l’est de Taïwan abritant un cargo reconverti en récif artificiel spectaculaire.',
    },
    ja: {
      name: '蘇澳・大型貨物船沈船（台湾）',
      desc: '全長44mの貨物船人工魚礁。ローズコーラルやウミウチワ、回遊魚の群れが棲息。',
    },
  },
  'mikomoto-hammerheads': {
    en: {
      name: 'Mikomoto Island · Hammerhead Sharks (Izu, Japan)',
      desc: 'World-class Kuroshio drift dive famous for massive schooling scalloped hammerhead sharks.',
    },
    fr: {
      name: 'Île de Mikomoto · Requins-marteaux (Japon)',
      desc: 'Site dérivant mythique du Kuroshio célèbre pour ses bancs de requins-marteaux halicornes.',
    },
    ja: {
      name: '静岡・神子元島 ハンマーヘッドリバー（日本）',
      desc: '黒潮の激流に挑む世界有数のドリフトポイント。ハンマーヘッドシャークの大群と遭遇。',
    },
  },
  'tateyama-shark-scramble': {
    en: {
      name: 'Tateyama Ito · Shark Scramble (Chiba, Japan)',
      desc: 'Tokyo Bay mouth reef featuring an underwater Torii gate swirling with hundreds of banded houndsharks and stingrays.',
    },
    fr: {
      name: 'Tateyama Ito · Nuée de Requins (Chiba, Japon)',
      desc: 'À l’entrée de la baie de Tokyo, un Torii sous-marin entouré de centaines de requins-chiens et de raies.',
    },
    ja: {
      name: '千葉・館山伊戸 シャークスクランブル（日本）',
      desc: '海底鳥居の周囲を数百匹のドチザメとアカエイが渦巻く迫力の東京湾口ポイント。',
    },
  },
  'palau-blue-corner': {
    en: {
      name: 'Palau · Blue Corner (Micronesia)',
      desc: 'World-class drift wall where schooling gray reef sharks, hammerheads, and jacks patrol the edge.',
    },
    fr: {
      name: 'Palaos · Blue Corner (Micronésie)',
      desc: 'Tombant dérivant légendaire peuplé de requins gris, requins-marteaux et bancs de carangues.',
    },
    ja: {
      name: 'パラオ・ブルーコーナー',
      desc: '世界最高峰のドリフトドロップオフ。グレイリーフシャークやハンマーヘッドが回遊。',
    },
  },
  'guadalupe-wreck': {
    en: {
      name: 'Mexico · Guadalupe Wreck (Baja California)',
      desc: 'Intact steel wreck framed by clear temperate waters with patrolling hammerheads and reef fish.',
    },
    fr: {
      name: 'Mexique · Épave de Guadalupe (Basse-Californie)',
      desc: 'Épave intacte baignée d’eaux claires tempérées fréquentée par des requins-marteaux.',
    },
    ja: {
      name: 'メキシコ・グアダルーペ沈船',
      desc: '船橋が残る透明度の高い沈船。周囲をハンマーヘッドやリーフフィッシュが回遊。',
    },
  },
  'yonaguni-monument': {
    en: {
      name: 'Yonaguni · Underwater Monument (Okinawa, Japan)',
      desc: 'Mysterious stepped megalith terraces and strong Kuroshio currents visited by winter hammerhead schools.',
    },
    fr: {
      name: 'Yonaguni · Monument Sous-Marin (Japon)',
      desc: 'Terrasses mégalithiques en escalier et courants puissants visités par les requins-marteaux en hiver.',
    },
    ja: {
      name: '与那国島・海底遺跡（日本）',
      desc: '神秘の階段状巨石テラスと冬のハンマーヘッドシャーク群で知られる最西端ポイント。',
    },
  },
  'red-sea-ras-mohammed': {
    en: {
      name: 'Egypt · Ras Mohammed Reef (Red Sea)',
      desc: 'High-salinity crystal-clear Red Sea drop-offs blanketed in vivid soft corals and anthias clouds.',
    },
    fr: {
      name: 'Égypte · Récif de Ras Mohammed (Mer Rouge)',
      desc: 'Tombants cristallins de Mer Rouge couverts de coraux mous éclatants et de nuées d’anthias.',
    },
    ja: {
      name: 'エジプト・ラスモハメド国立公園（紅海）',
      desc: '高透明度の紅海に広がる極彩色のソフトコーラルとキンギョハナダイの大群。',
    },
  },
  'maldives-manta-point': {
    en: {
      name: 'Maldives · Manta Point (Ari Atoll)',
      desc: 'Turquoise lagoon cleaning station where reef manta rays and green turtles glide over white coral sand.',
    },
    fr: {
      name: 'Maldives · Manta Point (Atoll d’Ari)',
      desc: 'Station de nettoyage dans un lagon turquoise où planent raies manta et tortues vertes.',
    },
    ja: {
      name: 'モルディブ・マンタポイント（アリ環礁）',
      desc: '白いサンゴ砂のクリーニングステーションでナンヨウマンタとウミガメが優雅に舞う。',
    },
  },
  'raja-ampat-garden': {
    en: {
      name: 'Indonesia · Raja Ampat Coral Garden',
      desc: 'Global epicenter of marine biodiversity carpeted with staghorn corals, sea fans, and dense fish swarms.',
    },
    fr: {
      name: 'Indonésie · Jardin de Corail de Raja Ampat',
      desc: 'Épicentre mondial de la biodiversité marine couvert de coraux et de bancs multicolores.',
    },
    ja: {
      name: 'インドネシア・ラジャアンパット サンゴ花園',
      desc: '世界最大の海洋生物多様性の中心地。密集したサンゴと魚群の圧倒的な景観。',
    },
  },
  'lake-motosu-altitude': {
    en: {
      name: 'Japan · Lake Motosu Altitude Dive (Mt. Fuji, 900m)',
      desc: 'High-altitude freshwater lake at 900m elevation featuring Fuji lava ledges and a submerged deadwood forest.',
    },
    fr: {
      name: 'Japon · Lac Motosu en Altitude (Mont Fuji, 900 m)',
      desc: 'Lac d’eau douce d’altitude à 900 m avec parois de lave du mont Fuji et forêt engloutie.',
    },
    ja: {
      name: '山梨・本栖湖 高所淡水ダイブ（標高900m）',
      desc: '富士山麓の標高900m淡水湖。溶岩の壁や沈木林が広がるアルティチュード訓練の聖地。',
    },
  },
  'christ-of-the-abyss': {
    en: {
      name: 'Portofino · Christ of the Abyss (Italy)',
      desc: 'Iconic 1954 bronze underwater statue resting at 17m depth in the Mediterranean.',
    },
    fr: {
      name: 'Portofino · Christ des Abysses (Italie)',
      desc: 'Célèbre statue sous-marine en bronze immergée à 17 m depuis 1954 en Méditerranée.',
    },
    ja: {
      name: 'イタリア・深淵のキリスト像（ポルトフィーノ）',
      desc: '1954年に地中海の水深17mへ設置された歴史あるブロンズ聖像。',
    },
  },
  'silfra-fissure': {
    en: {
      name: 'Silfra Fissure · Tectonic Rift (Iceland)',
      desc: 'Dive between the North American and Eurasian tectonic plates in 100m-visibility glacial water.',
    },
    fr: {
      name: 'Faille de Silfra · Rift Tectonique (Islande)',
      desc: 'Plongez entre les plaques eurasienne et nord-américaine dans une eau glaciaire à 100 m de visibilité.',
    },
    ja: {
      name: 'アイスランド・シルフラの割れ目（玄武岩裂溝）',
      desc: 'ユーラシアと北米プレートの裂け目を透明度100m近い氷河の冷水で潜る。',
    },
  },
  'norway-cold-fjord': {
    en: {
      name: 'Saltstraumen · Cold Arctic Fjord (Norway)',
      desc: 'Subpolar basalt fjord walls filled with giant kelp, sea anemones, and Atlantic wolffish.',
    },
    fr: {
      name: 'Saltstraumen · Fjord Arctique (Norvège)',
      desc: 'Parois basaltiques subpolaires couvertes de laminaires géantes, d’anémones et de loups de mer.',
    },
    ja: {
      name: 'ノルウェー・サルトストラウメン（北極圏フィヨルド）',
      desc: '世界最強クラスの潮汐流とケルプ林・イソギンチャクが広がる冷海フィヨルド。',
    },
  },
  'monterey-kelp-forest': {
    en: {
      name: 'Monterey Bay · Giant Kelp Forest (USA)',
      desc: 'Cathedral-like temperate giant kelp forest illuminated by dancing sunbeams.',
    },
    fr: {
      name: 'Baie de Monterey · Forêt de Kelp Géant (États-Unis)',
      desc: 'Cathédrale sous-marine d’algues géantes traversée par des rayons de soleil.',
    },
    ja: {
      name: 'アメリカ・モントレー湾 巨大ケルプの森',
      desc: '太陽光が降り注ぐ温帯ジャイアントケルプの海中大聖堂。',
    },
  },
  'random-mystery': {
    en: {
      name: '🎲 Random Mystery Reef (Dynamic Site)',
      desc: 'Procedurally randomized depth, visibility (5–50m), topography, and marine life.',
    },
    fr: {
      name: '🎲 Site Mystère Aléatoire (Dynamique)',
      desc: 'Profondeur, visibilité (5–50 m), topographie et faune générées aléatoirement.',
    },
    ja: {
      name: '🎲 ランダムミステリーリーフ（動的生成）',
      desc: '潜るたびに水深・透明度（5〜50m）・地形・生物がランダム変化。',
    },
  },
};

export function getLocalizedSiteInfo(
  site: DiveSite,
  lang: LanguageCode
): { name: string; description: string; culturalHistory?: string } {
  if (lang === 'zh-TW') {
    return {
      name: site.name,
      description: site.description,
      culturalHistory: site.culturalHistory,
    };
  }
  if (lang === 'zh-CN') {
    return {
      name: convertZhTwToCn(site.name),
      description: convertZhTwToCn(site.description),
      culturalHistory: site.culturalHistory ? convertZhTwToCn(site.culturalHistory) : undefined,
    };
  }
  const entry = SITE_TRANSLATIONS[site.id];
  if (entry) {
    const loc = lang === 'fr' ? entry.fr : lang === 'ja' && entry.ja ? entry.ja : entry.en;
    return {
      name: loc.name,
      description: loc.desc,
      culturalHistory: loc.culture || (lang === 'ja' ? undefined : site.culturalHistory),
    };
  }
  // Clean fallback: extract parenthetical English name if present (e.g., "中文 (English Name)")
  const parenMatch = site.name.match(/\(([^)]+)\)/);
  return {
    name: parenMatch ? parenMatch[1] : site.name,
    description: site.description,
    culturalHistory: undefined,
  };
}
