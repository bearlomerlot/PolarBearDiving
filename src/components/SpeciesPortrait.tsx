import React from 'react';
import { EncyclopediaEntry } from '../data/encyclopediaData';
import { LanguageCode } from '../i18n/translations';

const photoModules = import.meta.glob('../assets/encyclopedia/*.jpg', {
  query: '?inline',
  import: 'default',
  eager: true,
}) as Record<string, string>;

const PHOTO_BY_KIND: Record<string, string> = {};
Object.entries(photoModules).forEach(([path, dataUrl]) => {
  const name = path.split('/').pop()?.replace(/\.jpg$/i, '');
  if (name && dataUrl) {
    PHOTO_BY_KIND[name] = dataUrl;
  }
});

interface SpeciesPortraitProps {
  entry: EncyclopediaEntry;
  size?: number;
  lang?: LanguageCode;
}

/**
 * Renders real Gemini-generated National Geographic-style underwater photography
 * matched to each marine species archetype, with subtle per-species color/contrast
 * variation and crisp rounded framing.
 */
export const SpeciesPortrait: React.FC<SpeciesPortraitProps> = ({ entry, size = 88, lang = 'en' }) => {
  const altTitle = lang === 'ja' ? entry.nameJa : (lang === 'en' || lang === 'fr') ? entry.nameEn : entry.nameZh;
  const n = `${entry.nameZh} ${entry.nameEn} ${entry.scientificName}`;
  const seed = entry.id.split('').reduce((a, c) => a + c.charCodeAt(0) * 17, 0);

  const kind = /鯊|shark|hammerhead/i.test(n)
    ? 'shark'
    : /龜|turtle/i.test(n)
      ? 'turtle'
      : /魟|蝠|manta|ray/i.test(n)
        ? 'ray'
        : /鰻|蛇|eel|krait|pipefish/i.test(n)
          ? 'eel'
          : /海馬|seahorse/i.test(n)
            ? 'seahorse'
            : /章魚|烏賊|軟絲|octopus|squid|cuttlefish/i.test(n)
              ? 'cephalopod'
              : /海蛞蝓|nudibranch|slug|扁蟲/i.test(n)
                ? 'nudibranch'
                : /蟹|蝦|龍蝦|crab|shrimp|lobster/i.test(n)
                  ? 'crustacean'
                  : /水母|jelly|man o/i.test(n)
                    ? 'jelly'
                    : /珊瑚|海扇|海葵|海綿|coral|fan|anemone|sponge/i.test(n)
                      ? 'coral'
                      : entry.category === 'plant'
                        ? 'plant'
                        : 'fish';

  const photoSrc =
    PHOTO_BY_KIND[kind] ||
    (kind === 'shark' ? PHOTO_BY_KIND['ray'] : undefined) ||
    PHOTO_BY_KIND['fish'] ||
    PHOTO_BY_KIND['coral'];
  const hueShift = ((seed % 7) - 3) * 4;
  const satBoost = 1.0 + (seed % 3) * 0.06;

  return (
    <div
      style={{
        width: size,
        height: size,
        borderRadius: 14,
        flexShrink: 0,
        overflow: 'hidden',
        position: 'relative',
        border: '1px solid rgba(56, 189, 248, 0.4)',
        boxShadow: '0 4px 14px rgba(2, 16, 28, 0.45)',
        background: '#04182b',
      }}
    >
      {photoSrc && (
        <img
          src={photoSrc}
          alt={altTitle}
          loading="lazy"
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            display: 'block',
            filter: `hue-rotate(${hueShift}deg) saturate(${satBoost.toFixed(2)}) contrast(1.04)`,
          }}
        />
      )}
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          inset: 0,
          background: 'linear-gradient(to top, rgba(2,16,28,0.35) 0%, transparent 45%)',
          pointerEvents: 'none',
        }}
      />
    </div>
  );
};
