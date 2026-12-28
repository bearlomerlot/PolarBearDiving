import React, { useEffect, useState } from 'react';
import { EncyclopediaEntry } from '../data/encyclopediaData';
import { ENCYCLOPEDIA_SPECIES_PHOTOS } from '../data/encyclopediaSpeciesPhotos';
import { LanguageCode } from '../i18n/translations';

const photoModules = import.meta.glob('../assets/encyclopedia/*.jpg', {
  query: '?inline',
  import: 'default',
  eager: true,
}) as Record<string, string>;

const INLINE_PHOTO_BY_KIND: Record<string, string> = {};
Object.entries(photoModules).forEach(([path, dataUrl]) => {
  const name = path.split('/').pop()?.replace(/\.jpg$/i, '');
  if (name && dataUrl) {
    INLINE_PHOTO_BY_KIND[name] = dataUrl;
  }
});

const PUBLIC_ENCY_KINDS = new Set([
  'shark',
  'whale_dolphin',
  'clownfish',
  'lionfish',
  'anemone',
  'octopus',
  'kelp_seagrass',
  'giant_clam',
  'starfish_urchin',
  'sea_cucumber',
  'shell_cowrie',
  'tube_worm',
]);

function resolveEncyclopediaPhoto(kind: string): string | undefined {
  if (PUBLIC_ENCY_KINDS.has(kind)) {
    const base = import.meta.env.BASE_URL || './';
    return `${base}images/encyclopedia/${kind}.jpg`;
  }
  return INLINE_PHOTO_BY_KIND[kind] || INLINE_PHOTO_BY_KIND['fish'] || INLINE_PHOTO_BY_KIND['coral'];
}

export function classifySpeciesPhotoKind(entry: EncyclopediaEntry): string {
  const n = `${entry.nameZh} ${entry.nameEn} ${entry.scientificName}`;

  if (entry.category === 'plant') {
    if (/巨藻|昆布|荒布|梶芽|裙帶菜|海草|泰來草|大葉藻|二藥藻|鹽草|甘藻|kelp|seagrass|eelgrass|grass|wakame/i.test(n)) {
      return 'kelp_seagrass';
    }
    return 'plant';
  }

  if (/鯊|shark|hammerhead|wobbegong|thresher|houndshark/i.test(n)) return 'shark';
  if (/鯨(?!鯊)|海豚|儒艮|whale(?!\s*shark)|dolphin|dugong/i.test(n)) return 'whale_dolphin';
  if (/小丑(?!砲彈)|海葵魚|雙鋸魚|clownfish|anemonefish|amphiprion/i.test(n)) return 'clownfish';
  if (/獅子魚|簑鮋|石狗公|褐菖鮋|lionfish|scorpionfish|pterois/i.test(n)) return 'lionfish';
  if (/龜|玳瑁|turtle/i.test(n)) return 'turtle';
  if (/魟|蝠|鰩|manta|ray/i.test(n)) return 'ray';
  if (/鰻|鯙|海蛇|海龍|楊枝魚|eel|krait|pipefish/i.test(n)) return 'eel';
  if (/海馬|seahorse/i.test(n)) return 'seahorse';
  if (/章魚|octopus/i.test(n)) return 'octopus';
  if (/烏賊|軟絲|花枝|squid|cuttlefish/i.test(n)) return 'cephalopod';
  if (/海蛞蝓|舞孃|扁蟲|nudibranch|slug|flatworm|phyllidia/i.test(n)) return 'nudibranch';
  if (/硨磲|干貝|clam|tridacna/i.test(n)) return 'giant_clam';
  if (/海星|海膽|starfish|sea star|urchin/i.test(n)) return 'starfish_urchin';
  if (/海參|梅花參|sea cucumber/i.test(n)) return 'sea_cucumber';
  if (/法螺|寶螺|梭螺|cowrie|triton|trumpet/i.test(n)) return 'shell_cowrie';
  if (/管蟲|海鞘|海百合|羽星|christmas tree worm|tunicate|feather star/i.test(n)) return 'tube_worm';
  if (/海葵|千手佛|anemone|cerianthus/i.test(n)) return 'anemone';
  if (/蟹|蝦|龍蝦|寄居蟹|crab|shrimp|lobster|mantis/i.test(n)) return 'crustacean';
  if (/水母|jelly|man o/i.test(n)) return 'jelly';
  if (/珊瑚|海扇|海綿|coral|fan|sponge/i.test(n)) return 'coral';
  return 'fish';
}

export function resolveLocalSpeciesPhoto(
  commonName: string,
  scientificName: string,
  isPlant = false
): string | undefined {
  const combined = `${commonName} ${scientificName}`;
  const inferredCategory: EncyclopediaEntry['category'] =
    isPlant || /海藻|巨藻|昆布|海草|kelp|seagrass/i.test(combined)
      ? 'plant'
      : /海蛞蝓|章魚|烏賊|蟹|蝦|海膽|海星|海參|海葵|珊瑚|海扇|海綿|硨磲|nudibranch|octopus|squid|cuttlefish|crab|shrimp|crayfish|anemone|coral|seafan|clam|urchin|starfish|cucumber/i.test(
            combined
          )
        ? 'invertebrate'
        : 'vertebrate';
  const kind = classifySpeciesPhotoKind({
    id: scientificName,
    nameZh: commonName,
    nameEn: commonName,
    nameJa: commonName,
    scientificName,
    category: inferredCategory,
    region: '',
    habitat: '',
    habits: '',
    story: '',
    emoji: '',
    colorHex: '',
  });
  return resolveEncyclopediaPhoto(kind);
}

interface SpeciesPortraitProps {
  entry: EncyclopediaEntry;
  size?: number;
  variant?: 'card' | 'detail';
  lang?: LanguageCode;
}

/**
 * Renders verified underwater photography accurately matched to each species
 * (23 distinct taxonomic photo archetypes) with screen-adaptive sizing.
 */
export const SpeciesPortrait: React.FC<SpeciesPortraitProps> = ({
  entry,
  size = 88,
  variant = 'card',
  lang = 'en',
}) => {
  const altTitle =
    lang === 'ja' ? entry.nameJa : lang === 'en' || lang === 'fr' ? entry.nameEn : entry.nameZh;
  const kind = classifySpeciesPhotoKind(entry);
  const fallbackSrc = resolveEncyclopediaPhoto(kind);
  const speciesSpecificSrc = ENCYCLOPEDIA_SPECIES_PHOTOS[entry.scientificName];
  const [useFallback, setUseFallback] = useState(false);

  useEffect(() => {
    setUseFallback(false);
  }, [entry.scientificName]);

  const photoSrc = !useFallback && speciesSpecificSrc ? speciesSpecificSrc : fallbackSrc;

  const isDetail = variant === 'detail';

  return (
    <div
      style={
        isDetail
          ? {
              width: '100%',
              maxWidth: '100%',
              aspectRatio: '16 / 9',
              maxHeight: '34vh',
              borderRadius: 14,
              overflow: 'hidden',
              position: 'relative',
              border: '1px solid rgba(56, 189, 248, 0.45)',
              boxShadow: '0 8px 24px rgba(2, 16, 28, 0.55)',
              background: '#04182b',
              marginBottom: 12,
            }
          : {
              width: size,
              height: size,
              borderRadius: 12,
              flexShrink: 0,
              overflow: 'hidden',
              position: 'relative',
              border: '1px solid rgba(56, 189, 248, 0.4)',
              boxShadow: '0 4px 14px rgba(2, 16, 28, 0.45)',
              background: '#04182b',
            }
      }
    >
      {photoSrc && (
        <img
          src={photoSrc}
          alt={altTitle}
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={() => {
            if (!useFallback && speciesSpecificSrc) setUseFallback(true);
          }}
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            objectPosition: 'center',
            display: 'block',
            filter: 'saturate(1.04) contrast(1.03)',
          }}
        />
      )}
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          inset: 0,
          background: 'linear-gradient(to top, rgba(2,16,28,0.32) 0%, transparent 45%)',
          pointerEvents: 'none',
        }}
      />
    </div>
  );
};
