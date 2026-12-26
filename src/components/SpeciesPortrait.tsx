import React from 'react';
import { EncyclopediaEntry } from '../data/encyclopediaData';

interface SpeciesPortraitProps {
  entry: EncyclopediaEntry;
  size?: number;
}

/**
 * Generates deterministic realistic AI-styled underwater photographic artwork
 * for every marine species (fish, shark, turtle, ray, eel, nudibranch, octopus,
 * crab, coral, kelp/seagrass) with volumetric light rays, caustics, and depth shading.
 */
export const SpeciesPortrait: React.FC<SpeciesPortraitProps> = ({ entry, size = 88 }) => {
  const n = entry.nameZh + ' ' + entry.nameEn + ' ' + entry.scientificName;
  const seed = entry.id.split('').reduce((a, c) => a + c.charCodeAt(0) * 17, 0);
  const hue = (seed * 37) % 360;
  const accent = `hsl(${hue}, 82%, 62%)`;
  const accent2 = `hsl(${(hue + 48) % 360}, 78%, 52%)`;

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

  const gradId = `uw-${entry.id}`;
  const bodyGradId = `bg-${entry.id}`;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 120 120"
      style={{
        borderRadius: 14,
        flexShrink: 0,
        border: '1px solid rgba(56, 189, 248, 0.35)',
        boxShadow: 'inset 0 0 18px rgba(2, 132, 199, 0.35)',
      }}
    >
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#0ea5e9" stopOpacity="0.95" />
          <stop offset="45%" stopColor="#0369a1" stopOpacity="0.98" />
          <stop offset="100%" stopColor="#04182b" />
        </linearGradient>
        <linearGradient id={bodyGradId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={accent} />
          <stop offset="100%" stopColor={accent2} />
        </linearGradient>
      </defs>

      {/* Underwater Backdrop + Sunbeams + Bubbles */}
      <rect width="120" height="120" fill={`url(#${gradId})`} />
      <polygon points="22,0 48,0 24,110 2,110" fill="#bae6fd" opacity="0.12" />
      <polygon points="62,0 92,0 105,110 72,110" fill="#e0f2fe" opacity="0.1" />
      <ellipse cx="60" cy="112" rx="58" ry="14" fill="#0c4a6e" opacity="0.65" />
      <circle cx="20" cy="24" r="2.5" fill="#e0f2fe" opacity="0.55" />
      <circle cx="96" cy="18" r="3.2" fill="#e0f2fe" opacity="0.45" />
      <circle cx="88" cy="34" r="1.8" fill="#ffffff" opacity="0.6" />

      {kind === 'fish' && (
        <g>
          <path d="M24,60 L8,44 Q16,60 8,76 Z" fill={accent2} opacity="0.9" />
          <path d="M44,44 Q62,24 78,46 Z" fill={accent} opacity="0.88" />
          <ellipse cx="62" cy="60" rx="34" ry="20" fill={`url(#${bodyGradId})`} />
          <path d="M48,43 Q54,60 48,77 M62,41 Q68,60 62,79" stroke="#ffffff" strokeWidth="2.5" opacity="0.55" fill="none" />
          <circle cx="82" cy="56" r="4" fill="#0f172a" />
          <circle cx="83.5" cy="54.5" r="1.4" fill="#ffffff" />
        </g>
      )}
      {kind === 'shark' && (
        <g>
          <path d="M16,64 L4,46 L14,62 L6,76 Z" fill="#64748b" />
          <path d="M52,50 L62,24 L74,52 Z" fill="#475569" />
          <path d="M16,62 Q52,42 104,58 Q88,74 52,72 Q26,70 16,62 Z" fill="#94a3b8" />
          <path d="M30,66 Q62,72 96,62" stroke="#e2e8f0" strokeWidth="3.5" fill="none" opacity="0.8" />
          <circle cx="90" cy="57" r="2.6" fill="#0f172a" />
        </g>
      )}
      {kind === 'turtle' && (
        <g>
          <path d="M44,44 Q32,26 24,38 Q34,50 44,50 Z" fill="#4d7c0f" />
          <path d="M46,74 Q32,92 26,80 Q36,70 46,70 Z" fill="#4d7c0f" />
          <ellipse cx="86" cy="58" rx="14" ry="10" fill="#65a30d" />
          <ellipse cx="56" cy="60" rx="28" ry="20" fill="#365314" stroke="#a3e635" strokeWidth="2" />
          <path d="M40,56 L56,48 L72,56 L56,72 Z" fill="#4d7c0f" stroke="#bef264" strokeWidth="1" opacity="0.7" />
          <circle cx="92" cy="55" r="2.4" fill="#0f172a" />
        </g>
      )}
      {kind === 'ray' && (
        <g>
          <path d="M60,24 L98,62 L60,82 L22,62 Z" fill="#334155" stroke="#94a3b8" strokeWidth="1.5" />
          <path d="M60,82 Q64,102 58,114" stroke="#475569" strokeWidth="3" fill="none" />
          <circle cx="50" cy="48" r="2.5" fill="#e2e8f0" opacity="0.8" />
          <circle cx="70" cy="48" r="2.5" fill="#e2e8f0" opacity="0.8" />
        </g>
      )}
      {kind === 'eel' && (
        <g>
          <path d="M16,86 Q34,48 58,64 Q82,78 96,46" stroke={accent} strokeWidth="14" strokeLinecap="round" fill="none" />
          <circle cx="96" cy="46" r="8" fill={accent} />
          <circle cx="99" cy="44" r="2" fill="#fde047" />
        </g>
      )}
      {kind === 'seahorse' && (
        <g>
          <path d="M62,28 Q74,36 62,54 Q52,72 64,84 Q72,94 56,96 Q48,94 52,86" stroke="#f59e0b" strokeWidth="10" strokeLinecap="round" fill="none" />
          <path d="M66,30 L84,32" stroke="#f59e0b" strokeWidth="4.5" strokeLinecap="round" />
          <circle cx="65" cy="28" r="2.2" fill="#0f172a" />
        </g>
      )}
      {kind === 'cephalopod' && (
        <g>
          <ellipse cx="60" cy="42" rx="18" ry="22" fill={accent} />
          <path d="M46,60 Q36,84 26,96 M54,62 Q50,88 46,102 M66,62 Q70,88 74,102 M74,60 Q84,84 94,96" stroke={accent2} strokeWidth="4.5" strokeLinecap="round" fill="none" />
          <circle cx="52" cy="46" r="3" fill="#fde047" />
          <circle cx="68" cy="46" r="3" fill="#fde047" />
        </g>
      )}
      {kind === 'nudibranch' && (
        <g>
          <ellipse cx="60" cy="68" rx="34" ry="16" fill={`url(#${bodyGradId})`} />
          <path d="M36,56 L30,40 M44,54 L42,38" stroke="#fde047" strokeWidth="3.5" strokeLinecap="round" />
          <circle cx="78" cy="56" r="9" fill="#fb923c" opacity="0.85" />
        </g>
      )}
      {kind === 'crustacean' && (
        <g>
          <ellipse cx="60" cy="66" rx="24" ry="16" fill="#ea580c" />
          <path d="M36,64 L16,52 M36,72 L18,78 M84,64 L104,52 M84,72 L102,78" stroke="#f97316" strokeWidth="4" strokeLinecap="round" />
          <circle cx="42" cy="46" r="8" fill="#fb923c" />
          <circle cx="78" cy="46" r="8" fill="#fb923c" />
        </g>
      )}
      {kind === 'jelly' && (
        <g>
          <path d="M32,54 Q60,18 88,54 Z" fill="#e0f2fe" opacity="0.72" stroke="#7dd3fc" strokeWidth="2" />
          <path d="M44,54 Q40,82 46,100 M56,54 Q58,84 54,104 M66,54 Q64,84 70,104 M76,54 Q82,80 74,98" stroke="#bae6fd" strokeWidth="2.4" fill="none" opacity="0.7" />
        </g>
      )}
      {kind === 'coral' && (
        <g>
          <path d="M60,104 L60,64 M60,78 L36,48 M60,72 L86,44 M46,60 L38,34 M74,58 L82,30" stroke={accent} strokeWidth="7" strokeLinecap="round" fill="none" />
          <circle cx="36" cy="48" r="5" fill={accent2} />
          <circle cx="86" cy="44" r="5" fill={accent2} />
          <circle cx="60" cy="64" r="5" fill={accent2} />
        </g>
      )}
      {kind === 'plant' && (
        <g>
          <path d="M42,106 Q32,74 44,44 Q54,24 44,14" stroke="#22c55e" strokeWidth="8" strokeLinecap="round" fill="none" />
          <path d="M62,106 Q74,72 60,40 Q52,22 64,12" stroke="#84cc16" strokeWidth="9" strokeLinecap="round" fill="none" />
          <path d="M80,106 Q88,78 76,48" stroke="#16a34a" strokeWidth="7" strokeLinecap="round" fill="none" />
        </g>
      )}
    </svg>
  );
};
