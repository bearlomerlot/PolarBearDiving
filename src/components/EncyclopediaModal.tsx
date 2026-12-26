import React, { useMemo, useState } from 'react';
import { BookOpen, Search, X } from 'lucide-react';
import { ENCYCLOPEDIA_ENTRIES, EncyclopediaEntry } from '../data/encyclopediaData';

interface EncyclopediaModalProps {
  open: boolean;
  onClose: () => void;
}

export const EncyclopediaModal: React.FC<EncyclopediaModalProps> = ({ open, onClose }) => {
  const [query, setQuery] = useState('');
  const [catFilter, setCatFilter] = useState<'all' | 'vertebrate' | 'invertebrate' | 'plant'>('all');
  const [regionFilter, setRegionFilter] = useState<'all' | '台灣' | '日本'>('all');
  const [selected, setSelected] = useState<EncyclopediaEntry | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return ENCYCLOPEDIA_ENTRIES.filter((item) => {
      if (catFilter !== 'all' && item.category !== catFilter) return false;
      if (regionFilter !== 'all' && !item.region.includes(regionFilter)) return false;
      if (!q) return true;
      return (
        item.nameZh.toLowerCase().includes(q) ||
        item.nameEn.toLowerCase().includes(q) ||
        item.nameJa.toLowerCase().includes(q) ||
        item.scientificName.toLowerCase().includes(q) ||
        item.habitat.toLowerCase().includes(q)
      );
    });
  }, [query, catFilter, regionFilter]);

  if (!open) return null;

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 80,
        background: 'rgba(2, 10, 22, 0.85)',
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
          width: 'min(960px, 100%)',
          maxHeight: '90vh',
          background: 'linear-gradient(160deg, #07192d 0%, #03101f 100%)',
          border: '1px solid rgba(56, 189, 248, 0.35)',
          borderRadius: 18,
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          color: '#e0f2fe',
          boxShadow: '0 24px 64px rgba(0, 0, 0, 0.6)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div
          style={{
            padding: '14px 18px',
            borderBottom: '1px solid rgba(56, 189, 248, 0.2)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 10,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <BookOpen size={20} color="#38bdf8" />
            <div>
              <h2 style={{ margin: 0, fontSize: '1.08rem', color: '#f0f9ff' }}>
                🌊 台日水中生物百科全書（100 種動物 ＋ 50 種植物）
              </h2>
              <div style={{ fontSize: '0.75rem', color: '#94a3b8' }}>
                收錄台灣與日本常見脊椎／無脊椎海洋動物與海洋藻類・含學名、習性、棲息地與故事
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

        {/* Filters */}
        <div
          style={{
            padding: '10px 18px',
            borderBottom: '1px solid rgba(56, 189, 248, 0.14)',
            display: 'flex',
            flexWrap: 'wrap',
            gap: 8,
            alignItems: 'center',
          }}
        >
          <div style={{ position: 'relative', flex: '1 1 220px' }}>
            <Search
              size={15}
              color="#7dd3fc"
              style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)' }}
            />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="搜尋名稱、日文、英文、學名或棲息地..."
              style={{
                width: '100%',
                padding: '7px 10px 7px 32px',
                borderRadius: 10,
                border: '1px solid rgba(56,189,248,0.3)',
                background: 'rgba(15, 23, 42, 0.75)',
                color: '#f8fafc',
                fontSize: '0.84rem',
              }}
            />
          </div>
          {[
            { id: 'all', label: '全部 (150)' },
            { id: 'vertebrate', label: '脊椎動物 (50)' },
            { id: 'invertebrate', label: '無脊椎動物 (50)' },
            { id: 'plant', label: '海洋植物/海藻 (50)' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setCatFilter(tab.id as typeof catFilter)}
              style={{
                padding: '6px 11px',
                borderRadius: 999,
                border: catFilter === tab.id ? '1px solid #38bdf8' : '1px solid rgba(148,163,184,0.25)',
                background: catFilter === tab.id ? 'rgba(2, 132, 199, 0.45)' : 'rgba(15, 23, 42, 0.65)',
                color: '#e0f2fe',
                fontSize: '0.76rem',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              {tab.label}
            </button>
          ))}
          <select
            value={regionFilter}
            onChange={(e) => setRegionFilter(e.target.value as typeof regionFilter)}
            style={{
              padding: '6px 10px',
              borderRadius: 10,
              border: '1px solid rgba(56,189,248,0.3)',
              background: '#0f172a',
              color: '#e0f2fe',
              fontSize: '0.78rem',
            }}
          >
            <option value="all">🌏 台灣 & 日本</option>
            <option value="台灣">🇹🇼 台灣海域</option>
            <option value="日本">🇯🇵 日本海域</option>
          </select>
        </div>

        {/* Content */}
        <div style={{ flex: 1, overflowY: 'auto', padding: 16 }}>
          {selected ? (
            <div
              style={{
                background: 'rgba(15, 23, 42, 0.72)',
                border: '1px solid rgba(56, 189, 248, 0.3)',
                borderRadius: 16,
                padding: 18,
              }}
            >
              <button
                type="button"
                onClick={() => setSelected(null)}
                style={{
                  marginBottom: 12,
                  padding: '5px 12px',
                  borderRadius: 999,
                  border: '1px solid rgba(56,189,248,0.4)',
                  background: 'rgba(2, 132, 199, 0.25)',
                  color: '#bae6fd',
                  cursor: 'pointer',
                  fontSize: '0.78rem',
                }}
              >
                ← 返回圖鑑列表 ({filtered.length})
              </button>
              <div style={{ display: 'flex', gap: 18, flexWrap: 'wrap', alignItems: 'center' }}>
                <div
                  style={{
                    width: 112,
                    height: 112,
                    borderRadius: 20,
                    background: `radial-gradient(circle at 30% 30%, ${selected.colorHex}55, #041322)`,
                    border: `2px solid ${selected.colorHex}`,
                    display: 'grid',
                    placeItems: 'center',
                    fontSize: '3.4rem',
                  }}
                >
                  {selected.emoji}
                </div>
                <div style={{ flex: '1 1 260px' }}>
                  <div style={{ fontSize: '0.74rem', color: '#38bdf8', fontWeight: 700 }}>
                    {selected.region} ·{' '}
                    {selected.category === 'vertebrate'
                      ? '脊椎動物'
                      : selected.category === 'invertebrate'
                        ? '無脊椎動物'
                        : '海洋植物／藻類'}
                  </div>
                  <h3 style={{ margin: '4px 0', fontSize: '1.25rem', color: '#ffffff' }}>{selected.nameZh}</h3>
                  <div style={{ fontSize: '0.84rem', color: '#cbd5e1' }}>
                    {selected.nameEn} · {selected.nameJa}
                  </div>
                  <div style={{ fontSize: '0.82rem', fontStyle: 'italic', color: '#7dd3fc', marginTop: 4 }}>
                    學名：{selected.scientificName}
                  </div>
                </div>
              </div>
              <div style={{ display: 'grid', gap: 10, marginTop: 16 }}>
                <div style={{ background: 'rgba(3,19,32,0.75)', padding: 12, borderRadius: 12 }}>
                  <strong style={{ color: '#38bdf8', fontSize: '0.82rem' }}>📍 棲息地</strong>
                  <p style={{ margin: '4px 0 0', fontSize: '0.86rem', lineHeight: 1.5 }}>{selected.habitat}</p>
                </div>
                <div style={{ background: 'rgba(3,19,32,0.75)', padding: 12, borderRadius: 12 }}>
                  <strong style={{ color: '#34d399', fontSize: '0.82rem' }}>🧬 生態習性</strong>
                  <p style={{ margin: '4px 0 0', fontSize: '0.86rem', lineHeight: 1.5 }}>{selected.habits}</p>
                </div>
                <div style={{ background: 'rgba(3,19,32,0.75)', padding: 12, borderRadius: 12 }}>
                  <strong style={{ color: '#fbbf24', fontSize: '0.82rem' }}>📖 海洋故事與小知識</strong>
                  <p style={{ margin: '4px 0 0', fontSize: '0.86rem', lineHeight: 1.5 }}>{selected.story}</p>
                </div>
              </div>
            </div>
          ) : (
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))',
                gap: 10,
              }}
            >
              {filtered.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSelected(item)}
                  style={{
                    textAlign: 'left',
                    padding: 12,
                    borderRadius: 14,
                    border: '1px solid rgba(56, 189, 248, 0.22)',
                    background: 'rgba(15, 23, 42, 0.65)',
                    color: '#e0f2fe',
                    cursor: 'pointer',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 4,
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <span style={{ fontSize: '1.65rem' }}>{item.emoji}</span>
                    <span
                      style={{
                        fontSize: '0.66rem',
                        padding: '2px 7px',
                        borderRadius: 999,
                        background: `${item.colorHex}33`,
                        border: `1px solid ${item.colorHex}88`,
                        color: '#f8fafc',
                      }}
                    >
                      {item.region}
                    </span>
                  </div>
                  <strong style={{ fontSize: '0.88rem', color: '#f8fafc' }}>{item.nameZh}</strong>
                  <span style={{ fontSize: '0.72rem', fontStyle: 'italic', color: '#7dd3fc' }}>
                    {item.scientificName}
                  </span>
                  <span style={{ fontSize: '0.72rem', color: '#94a3b8' }}>📍 {item.habitat}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
