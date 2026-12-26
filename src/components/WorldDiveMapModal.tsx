import React, { useMemo, useState } from 'react';
import { Globe, MapPin, Search, X } from 'lucide-react';
import { CountryDiveProfile, WORLD_DIVE_COUNTRIES } from '../data/worldDiveMapData';

interface WorldDiveMapModalProps {
  open: boolean;
  onClose: () => void;
}

export const WorldDiveMapModal: React.FC<WorldDiveMapModalProps> = ({ open, onClose }) => {
  const [selectedCode, setSelectedCode] = useState<string>('TW');
  const [regionFilter, setRegionFilter] = useState<string>('all');
  const [query, setQuery] = useState('');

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
                🌍 世界潛水地圖（{WORLD_DIVE_COUNTRIES.length} 個國家 · {totalSitesCount} 個知名潛點）
              </h2>
              <div style={{ fontSize: '0.75rem', color: '#94a3b8' }}>
                點選地圖標記或國家列表查看潛點資訊、推薦潛水季節與等級難度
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

        {/* Interactive World Map SVG */}
        <div style={{ padding: '10px 16px 4px', background: 'rgba(2, 16, 30, 0.8)' }}>
          <svg
            viewBox="0 0 720 320"
            style={{
              width: '100%',
              maxHeight: 220,
              borderRadius: 12,
              background: 'radial-gradient(circle at 50% 40%, #0c4a6e 0%, #041b30 100%)',
              border: '1px solid rgba(56,189,248,0.25)',
            }}
          >
            {/* Equator & Tropics grid */}
            <line x1="0" y1="160" x2="720" y2="160" stroke="rgba(56,189,248,0.18)" strokeDasharray="4 4" />
            <line x1="0" y1="118" x2="720" y2="118" stroke="rgba(250,204,21,0.12)" strokeDasharray="3 5" />
            <line x1="0" y1="202" x2="720" y2="202" stroke="rgba(250,204,21,0.12)" strokeDasharray="3 5" />
            <line x1="360" y1="0" x2="360" y2="320" stroke="rgba(56,189,248,0.14)" strokeDasharray="4 4" />

            {/* Stylized Continent Silhouettes */}
            <g fill="rgba(148, 163, 184, 0.18)" stroke="rgba(148, 163, 184, 0.3)" strokeWidth="0.8">
              {/* North & Central America */}
              <path d="M70,40 L185,40 L215,95 L180,145 L155,165 L140,145 L110,120 L75,85 Z" />
              {/* South America */}
              <path d="M185,168 L238,180 L255,225 L220,295 L195,290 L182,225 Z" />
              {/* Europe */}
              <path d="M330,45 L410,40 L425,95 L385,112 L340,108 L325,80 Z" />
              {/* Africa */}
              <path d="M335,118 L415,118 L445,165 L420,245 L385,260 L360,210 L330,160 Z" />
              {/* Asia */}
              <path d="M415,38 L615,45 L645,105 L590,155 L520,165 L455,145 L425,105 Z" />
              {/* Australia */}
              <path d="M575,205 L650,200 L665,255 L615,270 L570,245 Z" />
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
                      {c.countryZh}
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
              placeholder="搜尋國家、潛點或特色（如：鎚頭鯊、沈船、洞穴）..."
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
              {rg === 'all' ? '全部區域' : rg}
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
                  <span>{c.countryZh}</span>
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
                {activeCountry.countryZh} ({activeCountry.countryEn})
              </h3>
              <span style={{ fontSize: '0.74rem', color: '#94a3b8' }}>
                · {activeCountry.regionGroup}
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
                        等級：{s.difficulty}
                      </span>
                      <span
                        style={{
                          padding: '2px 8px',
                          borderRadius: 999,
                          background: 'rgba(250,204,21,0.18)',
                          color: '#fde047',
                        }}
                      >
                        深度 {s.maxDepthM}m
                      </span>
                    </div>
                  </div>
                  <div style={{ fontSize: '0.76rem', color: '#7dd3fc', marginTop: 4 }}>
                    📍 {s.region} · 🗓️ 推薦季節：{s.bestSeason}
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
