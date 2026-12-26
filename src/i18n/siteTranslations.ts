import { DiveSite } from '../types/dive';
import { LanguageCode } from './translations';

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
  },
  'green-island-shihlang': {
    en: {
      name: 'Green Island · Shihlang & Steel Reef (Taiwan)',
      desc: 'Crystal-clear 35m Kuroshio visibility, giant Porites coral bommie, and friendly batfish.',
    },
    fr: {
      name: 'Île Verte · Shihlang & Récif d’Acier (Taïwan)',
      desc: 'Visibilité cristalline de 35 m dans le Kuroshio, patate de corail géante et poissons chauve-souris.',
    },
  },
  'orchid-island-wreck': {
    en: {
      name: 'Orchid Island · Badai Bay 45m+ Shipwreck (Taiwan)',
      desc: 'Taiwan’s largest intact 45m+ ocean freighter wreck encrusted with gorgonian sea fans and schooling jacks.',
    },
    fr: {
      name: 'Île des Orchidées · Épave de Badai Bay (Taïwan)',
      desc: 'La plus grande épave de cargo intacte de Taïwan (>45 m), couverte de gorgones et de bancs de carangues.',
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
  },
  'tateyama-shark-scramble': {
    en: {
      name: 'Tateyama Ito · Shark Scramble (Chiba, Japan)',
      desc: 'Tokyo Bay mouth reef swirling with hundreds of banded houndsharks and red stingrays.',
    },
    fr: {
      name: 'Tateyama Ito · Nuée de Requins (Chiba, Japon)',
      desc: 'À l’entrée de la baie de Tokyo, des centaines de requins-chiens et de raies pastenagues.',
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
  },
};

export function getLocalizedSiteInfo(
  site: DiveSite,
  lang: LanguageCode
): { name: string; description: string; culturalHistory?: string } {
  if (lang === 'zh-TW' || lang === 'zh-CN') {
    return {
      name: site.name,
      description: site.description,
      culturalHistory: site.culturalHistory,
    };
  }
  const entry = SITE_TRANSLATIONS[site.id];
  if (entry) {
    const loc = lang === 'fr' ? entry.fr : lang === 'ja' && entry.ja ? entry.ja : entry.en;
    return {
      name: loc.name,
      description: loc.desc,
      culturalHistory: loc.culture || site.culturalHistory,
    };
  }
  // Clean fallback: extract parenthetical English name if present (e.g., "中文 (English Name)")
  const parenMatch = site.name.match(/\(([^)]+)\)/);
  return {
    name: parenMatch ? parenMatch[1] : site.name,
    description: site.description,
    culturalHistory: site.culturalHistory,
  };
}
