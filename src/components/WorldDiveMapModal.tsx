import React, { useMemo, useState } from 'react';
import { Globe, MapPin, Search, X } from 'lucide-react';
import { CountryDiveProfile, WORLD_DIVE_COUNTRIES } from '../data/worldDiveMapData';
import { LanguageCode } from '../i18n/translations';

interface WorldDiveMapModalProps {
  open: boolean;
  lang?: LanguageCode;
  onClose: () => void;
}

interface WorldMapCopy {
  title: (countries: number, sites: number) => string;
  subtitle: string;
  searchPlaceholder: string;
  allRegions: string;
  regionLabels: Record<string, string>;
  levelPrefix: string;
  depthPrefix: string;
  seasonPrefix: string;
}

const WORLD_MAP_COPY: Record<LanguageCode, WorldMapCopy> = {
  'zh-TW': {
    title: (c, s) => `🌍 世界潛水地圖（${c} 個國家 · ${s} 個知名潛點）`,
    subtitle: '點選地圖標記或國家列表查看潛點資訊、推薦潛水季節與等級難度',
    searchPlaceholder: '搜尋國家、潛點或特色（如：鎚頭鯊、沈船、洞穴）...',
    allRegions: '全部區域',
    regionLabels: {
      'Asia-Pacific': '亞太區',
      Americas: '美洲區',
      'Europe & Atlantic': '歐洲與大西洋',
      'Red Sea & Africa': '紅海與非洲',
    },
    levelPrefix: '等級：',
    depthPrefix: '深度 ',
    seasonPrefix: '🗓️ 推薦季節：',
  },
  'zh-CN': {
    title: (c, s) => `🌍 世界潜水地图（${c} 个国家 · ${s} 个知名潜点）`,
    subtitle: '点选地图标记或国家列表查看潜点信息、推荐潜水季节与等级难度',
    searchPlaceholder: '搜索国家、潜点或特色（如：锤头鲨、沉船、洞穴）...',
    allRegions: '全部区域',
    regionLabels: {
      'Asia-Pacific': '亚太区',
      Americas: '美洲区',
      'Europe & Atlantic': '欧洲与大西洋',
      'Red Sea & Africa': '红海与非洲',
    },
    levelPrefix: '等级：',
    depthPrefix: '深度 ',
    seasonPrefix: '🗓️ 推荐季节：',
  },
  ja: {
    title: (c, s) => `🌍 世界ダイビングマップ（${c} ヶ国 · ${s} 名所スポット）`,
    subtitle: 'マップのピンまたは国一覧から、ダイブポイント情報・ベストシーズン・難易度を確認できます',
    searchPlaceholder: '国・ポイント名・特徴（ハンマーヘッド、沈船、洞窟など）を検索...',
    allRegions: 'すべての地域',
    regionLabels: {
      'Asia-Pacific': 'アジア太平洋',
      Americas: 'アメリカ大陸',
      'Europe & Atlantic': 'ヨーロッパ・大西洋',
      'Red Sea & Africa': '紅海・アフリカ',
    },
    levelPrefix: 'レベル：',
    depthPrefix: '水深 ',
    seasonPrefix: '🗓️ おすすめ時期：',
  },
  en: {
    title: (c, s) => `🌍 World Dive Map (${c} Countries · ${s} Iconic Dive Sites)`,
    subtitle: 'Select a map pin or country to view dive site info, recommended seasons, and certification level',
    searchPlaceholder: 'Search country, dive site, or feature (e.g., hammerhead, wreck, cave)...',
    allRegions: 'All Regions',
    regionLabels: {
      'Asia-Pacific': 'Asia-Pacific',
      Americas: 'Americas',
      'Europe & Atlantic': 'Europe & Atlantic',
      'Red Sea & Africa': 'Red Sea & Africa',
    },
    levelPrefix: 'Level: ',
    depthPrefix: 'Depth ',
    seasonPrefix: '🗓️ Best Season: ',
  },
  fr: {
    title: (c, s) => `🌍 Carte Mondiale de Plongée (${c} Pays · ${s} Sites Emblématiques)`,
    subtitle: 'Sélectionnez un repère ou un pays pour voir les infos du site, la saison idéale et le niveau requis',
    searchPlaceholder: 'Rechercher pays, site ou attraction (marteau, épave, grotte)...',
    allRegions: 'Toutes les régions',
    regionLabels: {
      'Asia-Pacific': 'Asie-Pacifique',
      Americas: 'Amériques',
      'Europe & Atlantic': 'Europe & Atlantique',
      'Red Sea & Africa': 'Mer Rouge & Afrique',
    },
    levelPrefix: 'Niveau : ',
    depthPrefix: 'Prof. ',
    seasonPrefix: '🗓️ Saison idéale : ',
  },
};

function getCountryLabel(c: CountryDiveProfile, lang: LanguageCode): string {
  return lang === 'en' || lang === 'fr' ? c.countryEn : c.countryZh;
}

export const WorldDiveMapModal: React.FC<WorldDiveMapModalProps> = ({
  open,
  lang = 'en',
  onClose,
}) => {
  const [selectedCode, setSelectedCode] = useState<string>('TW');
  const [regionFilter, setRegionFilter] = useState<string>('all');
  const [query, setQuery] = useState('');
  const copy = WORLD_MAP_COPY[lang] ?? WORLD_MAP_COPY.en;

  const filteredCountries = useMemo(() => {
    const q = query.trim().toLowerCase();
    return WORLD_DIVE_COUNTRIES.filter((c) => {
      if (regionFilter !== 'all' && c.regionGroup !== regionFilter) return false;
      if (!q) return true;
      return (
        c.countryZh.toLowerCase().includes(q) ||
        c.countryEn.toLowerCase().includes(q) ||
        c.sites.some(
          (s) =>
            s.name.toLowerCase().includes(q) ||
            s.region.toLowerCase().includes(q) ||
            s.info.toLowerCase().includes(q)
        )
      );
    });
  }, [regionFilter, query]);

  const activeCountry: CountryDiveProfile = useMemo(() => {
    return (
      filteredCountries.find((c) => c.code === selectedCode) ??
      filteredCountries[0] ??
      WORLD_DIVE_COUNTRIES[0]
    );
  }, [filteredCountries, selectedCode]);

  const totalSitesCount = useMemo(
    () => WORLD_DIVE_COUNTRIES.reduce((acc, c) => acc + c.sites.length, 0),
    []
  );

  if (!open) return null;

  // Equirectangular projection into 720x320 SVG map
  const project = (lat: number, lng: number) => ({
    x: ((lng + 180) / 360) * 720,
    y: ((90 - lat) / 180) * 320,
  });

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 80,
        background: 'rgba(2, 10, 22, 0.86)',
        backdropFilter: 'blur(8px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 12,
      }}
      onClick={onClose}
    >
      <div
        style={{
          width: 'min(1040px, 100%)',
          maxHeight: '92vh',
          background: 'linear-gradient(160deg, #07192d 0%, #03101f 100%)',
          border: '1px solid rgba(56, 189, 248, 0.35)',
          borderRadius: 18,
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          color: '#e0f2fe',
          boxShadow: '0 24px 64px rgba(0, 0, 0, 0.65)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          style={{
            padding: '14px 18px',
            borderBottom: '1px solid rgba(56, 189, 248, 0.2)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <Globe size={20} color="#38bdf8" />
            <div>
              <h2 style={{ margin: 0, fontSize: '1.08rem', color: '#f0f9ff' }}>
                {copy.title(WORLD_DIVE_COUNTRIES.length, totalSitesCount)}
              </h2>
              <div style={{ fontSize: '0.75rem', color: '#94a3b8' }}>
                {copy.subtitle}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            style={{
              width: 36,
              height: 36,
              borderRadius: 10,
              border: '1px solid rgba(148,163,184,0.35)',
              background: 'rgba(15, 23, 42, 0.8)',
              color: '#e2e8f0',
              cursor: 'pointer',
              display: 'grid',
              placeItems: 'center',
            }}
          >
            <X size={18} />
          </button>
        </div>

        {/* High-Detail Interactive World Dive Map SVG */}
        <div style={{ padding: '10px 16px 4px', background: 'rgba(2, 16, 30, 0.85)' }}>
          <svg
            viewBox="0 0 720 320"
            style={{
              width: '100%',
              maxHeight: 245,
              borderRadius: 12,
              background: 'radial-gradient(ellipse at 50% 42%, #0c4a6e 0%, #062847 55%, #021224 100%)',
              border: '1px solid rgba(56,189,248,0.32)',
            }}
          >
            <defs>
              <linearGradient id="landGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#334155" stopOpacity="0.82" />
                <stop offset="100%" stopColor="#1e293b" stopOpacity="0.92" />
              </linearGradient>
              <filter id="pinGlow" x="-50%" y="-50%" width="200%" height="200%">
                <feGaussianBlur stdDeviation="2.2" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>

            {/* Longitude & Latitude Graticule */}
            {[-60, -30, 0, 30, 60].map((latLine) => {
              const yPos = ((90 - latLine) / 180) * 320;
              return (
                <line
                  key={`lat-${latLine}`}
                  x1="0"
                  y1={yPos}
                  x2="720"
                  y2={yPos}
                  stroke={latLine === 0 ? 'rgba(56,189,248,0.28)' : 'rgba(56,189,248,0.1)'}
                  strokeDasharray={latLine === 0 ? '5 4' : '2 5'}
                />
              );
            })}
            {[-120, -60, 0, 60, 120].map((lngLine) => {
              const xPos = ((lngLine + 180) / 360) * 720;
              return (
                <line
                  key={`lng-${lngLine}`}
                  x1={xPos}
                  y1="0"
                  x2={xPos}
                  y2="320"
                  stroke="rgba(56,189,248,0.1)"
                  strokeDasharray="2 5"
                />
              );
            })}

            {/* Bathymetric Ocean Trench Contours */}
            <path
              d="M570,70 Q625,100 618,165 Q610,205 635,235 M120,125 Q165,160 185,200 M385,115 L415,155"
              fill="none"
              stroke="rgba(14, 165, 233, 0.25)"
              strokeWidth="2.5"
              strokeDasharray="3 3"
            />

            {/* Detailed Multi-Continent & Island Silhouettes */}
            <g fill="url(#landGrad)" stroke="#64748b" strokeWidth="0.75" strokeLinejoin="round">
              {/* North America */}
              <path d="M52,55 L95,42 L150,38 L195,52 L212,72 L198,92 L182,102 L166,118 L158,136 L142,130 L128,118 L112,108 L95,92 L78,78 L52,68 Z" />
              {/* Greenland */}
              <path d="M235,24 L276,20 L288,44 L268,66 L242,58 Z" />
              {/* Central America & Caribbean */}
              <path d="M158,136 L176,144 L188,156 L196,164 L188,168 L172,154 Z" />
              <path d="M192,134 L212,136 L216,142 L194,140 Z" />
              {/* South America */}
              <path d="M196,164 L222,162 L252,182 L264,205 L252,235 L234,265 L218,296 L204,298 L202,265 L196,225 L186,192 Z" />
              {/* UK & Ireland */}
              <path d="M338,60 L347,58 L349,72 L339,75 Z" />
              {/* Scandinavia & Continental Europe */}
              <path d="M352,42 L388,34 L408,42 L396,64 L372,66 L354,58 Z" />
              <path d="M340,78 L368,68 L412,64 L424,84 L408,104 L388,106 L378,96 L364,104 L344,102 L334,92 Z" />
              {/* Africa & Madagascar */}
              <path d="M332,116 L374,114 L404,122 L424,148 L446,160 L438,186 L422,216 L402,252 L384,254 L368,218 L360,186 L336,174 L322,148 Z" />
              <path d="M446,204 L456,200 L452,226 L442,224 Z" />
              {/* Middle East & Arabian Peninsula */}
              <path d="M416,112 L456,112 L472,132 L452,154 L428,150 L414,128 Z" />
              {/* Asia Mainland, India & SE Asia */}
              <path d="M412,56 L478,36 L568,38 L642,48 L662,64 L622,78 L602,94 L594,118 L576,142 L552,152 L538,172 L526,158 L512,138 L496,156 L484,142 L470,126 L454,110 L424,104 Z" />
              {/* Japan, Taiwan, Philippines, Indonesia */}
              <path d="M622,82 L636,72 L642,88 L628,102 Z" />
              <path d="M598,118 L604,116 L604,128 L598,128 Z" />
              <path d="M598,136 L608,138 L610,158 L598,156 Z" />
              <path d="M542,174 L574,178 L598,186 L588,194 L548,186 Z" />
              {/* Australia & New Zealand */}
              <path d="M578,208 L624,196 L654,208 L664,238 L644,258 L614,256 L584,244 L572,226 Z" />
              <path d="M694,252 L706,244 L702,268 L688,274 Z" />
            </g>

            {/* Country Pins */}
            {filteredCountries.map((c) => {
              const p = project(c.lat, c.lng);
              const isSelected = c.code === activeCountry.code;
              return (
                <g
                  key={c.code}
                  style={{ cursor: 'pointer' }}
                  onClick={() => setSelectedCode(c.code)}
                >
                  {isSelected && (
                    <circle cx={p.x} cy={p.y} r="10" fill="rgba(250, 204, 21, 0.25)" stroke="#fde047" strokeWidth="1.2" />
                  )}
                  <circle
                    cx={p.x}
                    cy={p.y}
                    r={isSelected ? 5.2 : 3.6}
                    fill={isSelected ? '#facc15' : '#38bdf8'}
                    stroke="#020617"
                    strokeWidth="1"
                  />
                  {isSelected && (
                    <text
                      x={p.x}
                      y={p.y - 9}
                      textAnchor="middle"
                      fontSize="9.5"
                      fontWeight="800"
                      fill="#fef08a"
                    >
                      {getCountryLabel(c, lang)}
                    </text>
                  )}
                </g>
              );
            })}
          </svg>
        </div>

        {/* Search & Region Filter */}
        <div
          style={{
            padding: '8px 16px',
            borderBottom: '1px solid rgba(56, 189, 248, 0.16)',
            display: 'flex',
            flexWrap: 'wrap',
            gap: 8,
            alignItems: 'center',
          }}
        >
          <div style={{ position: 'relative', flex: '1 1 200px' }}>
            <Search
              size={14}
              color="#7dd3fc"
              style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)' }}
            />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={copy.searchPlaceholder}
              style={{
                width: '100%',
                padding: '6px 10px 6px 30px',
                borderRadius: 10,
                border: '1px solid rgba(56,189,248,0.3)',
                background: 'rgba(15, 23, 42, 0.75)',
                color: '#f8fafc',
                fontSize: '0.8rem',
              }}
            />
          </div>
          {['all', 'Asia-Pacific', 'Americas', 'Europe & Atlantic', 'Red Sea & Africa'].map((rg) => (
            <button
              key={rg}
              type="button"
              onClick={() => setRegionFilter(rg)}
              style={{
                padding: '5px 10px',
                borderRadius: 999,
                border: regionFilter === rg ? '1px solid #38bdf8' : '1px solid rgba(148,163,184,0.25)',
                background: regionFilter === rg ? 'rgba(2, 132, 199, 0.45)' : 'rgba(15, 23, 42, 0.65)',
                color: '#e0f2fe',
                fontSize: '0.73rem',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              {rg === 'all' ? copy.allRegions : (copy.regionLabels[rg] ?? rg)}
            </button>
          ))}
        </div>

        {/* Split Country Selector + Site Cards */}
        <div
          style={{
            flex: 1,
            display: 'grid',
            gridTemplateColumns: 'minmax(180px, 240px) 1fr',
            overflow: 'hidden',
          }}
        >
          {/* Country List */}
          <div
            style={{
              overflowY: 'auto',
              borderRight: '1px solid rgba(56, 189, 248, 0.16)',
              padding: 10,
              display: 'flex',
              flexDirection: 'column',
              gap: 4,
            }}
          >
            {filteredCountries.map((c) => {
              const active = c.code === activeCountry.code;
              return (
                <button
                  key={c.code}
                  type="button"
                  onClick={() => setSelectedCode(c.code)}
                  style={{
                    textAlign: 'left',
                    padding: '7px 10px',
                    borderRadius: 10,
                    border: active ? '1px solid #38bdf8' : '1px solid transparent',
                    background: active ? 'rgba(2, 132, 199, 0.35)' : 'transparent',
                    color: active ? '#ffffff' : '#cbd5e1',
                    fontSize: '0.8rem',
                    fontWeight: active ? 800 : 500,
                    cursor: 'pointer',
                    display: 'flex',
                    justifyContent: 'space-between',
                  }}
                >
                  <span>{getCountryLabel(c, lang)}</span>
                  <span style={{ fontSize: '0.7rem', color: '#7dd3fc' }}>{c.sites.length}</span>
                </button>
              );
            })}
          </div>

          {/* Active Country Sites */}
          <div style={{ overflowY: 'auto', padding: 14 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
              <MapPin size={18} color="#facc15" />
              <h3 style={{ margin: 0, fontSize: '1.05rem', color: '#ffffff' }}>
                {getCountryLabel(activeCountry, lang)} ({activeCountry.countryEn})
              </h3>
              <span style={{ fontSize: '0.74rem', color: '#94a3b8' }}>
                · {copy.regionLabels[activeCountry.regionGroup] ?? activeCountry.regionGroup}
              </span>
            </div>
            <div style={{ display: 'grid', gap: 10 }}>
              {activeCountry.sites.map((s) => (
                <div
                  key={s.name}
                  style={{
                    padding: 12,
                    borderRadius: 12,
                    background: 'rgba(15, 23, 42, 0.7)',
                    border: '1px solid rgba(56, 189, 248, 0.22)',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 6 }}>
                    <strong style={{ color: '#f8fafc', fontSize: '0.92rem' }}>{s.name}</strong>
                    <div style={{ display: 'flex', gap: 6, fontSize: '0.72rem' }}>
                      <span
                        style={{
                          padding: '2px 8px',
                          borderRadius: 999,
                          background:
                            s.difficulty === 'OW'
                              ? 'rgba(16,185,129,0.22)'
                              : s.difficulty === 'AOW'
                                ? 'rgba(14,165,233,0.25)'
                                : 'rgba(239,68,68,0.25)',
                          color: '#f8fafc',
                          fontWeight: 700,
                        }}
                      >
                        {copy.levelPrefix}{s.difficulty}
                      </span>
                      <span
                        style={{
                          padding: '2px 8px',
                          borderRadius: 999,
                          background: 'rgba(250,204,21,0.18)',
                          color: '#fde047',
                        }}
                      >
                        {copy.depthPrefix}{s.maxDepthM}m
                      </span>
                    </div>
                  </div>
                  <div style={{ fontSize: '0.76rem', color: '#7dd3fc', marginTop: 4 }}>
                    📍 {s.region} · {copy.seasonPrefix}{s.bestSeason}
                  </div>
                  <p style={{ margin: '6px 0 0', fontSize: '0.82rem', color: '#cbd5e1', lineHeight: 1.45 }}>
                    {s.info}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
