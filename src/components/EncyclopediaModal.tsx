import React, { useMemo, useState } from 'react';
import { BookOpen, Search, X } from 'lucide-react';
import { ENCYCLOPEDIA_ENTRIES, EncyclopediaEntry } from '../data/encyclopediaData';
import { LanguageCode } from '../i18n/translations';
import { SpeciesPortrait } from './SpeciesPortrait';

interface EncyclopediaModalProps {
  open: boolean;
  lang?: LanguageCode;
  onClose: () => void;
}

interface EncyUiCopy {
  title: string;
  subtitle: string;
  searchPlaceholder: string;
  allTab: string;
  vertTab: string;
  invertTab: string;
  plantTab: string;
  regionAll: string;
  regionTw: string;
  regionJp: string;
  backToList: string;
  vertLabel: string;
  invertLabel: string;
  plantLabel: string;
  scientificPrefix: string;
  habitatLabel: string;
  habitsLabel: string;
  storyLabel: string;
  twJpRegion: string;
  twRegion: string;
  jpRegion: string;
}

const ENCY_COPY: Record<LanguageCode, EncyUiCopy> = {
  'zh-TW': {
    title: '🌊 水中生物百科全書（100 種動物 ＋ 50 種植物）',
    subtitle: '收錄常見脊椎／無脊椎海洋動物與海洋藻類・含學名、習性、棲息地與故事',
    searchPlaceholder: '搜尋名稱、日文、英文、學名或棲息地...',
    allTab: '全部 (150)',
    vertTab: '脊椎動物 (50)',
    invertTab: '無脊椎動物 (50)',
    plantTab: '海洋植物/海藻 (50)',
    regionAll: '🌏 台灣 & 日本',
    regionTw: '🇹🇼 台灣海域',
    regionJp: '🇯🇵 日本海域',
    backToList: '← 返回圖鑑列表',
    vertLabel: '脊椎動物',
    invertLabel: '無脊椎動物',
    plantLabel: '海洋植物／藻類',
    scientificPrefix: '學名：',
    habitatLabel: '📍 棲息地',
    habitsLabel: '🧬 生態習性',
    storyLabel: '📖 海洋故事與小知識',
    twJpRegion: '台灣・日本',
    twRegion: '台灣',
    jpRegion: '日本',
  },
  'zh-CN': {
    title: '🌊 水下生物百科全书（100 种动物 ＋ 50 种植物）',
    subtitle: '收录常见脊椎／无脊椎海洋动物与海洋藻类・含学名、习性、栖息地与故事',
    searchPlaceholder: '搜索名称、日文、英文、学名或栖息地...',
    allTab: '全部 (150)',
    vertTab: '脊椎动物 (50)',
    invertTab: '无脊椎动物 (50)',
    plantTab: '海洋植物/海藻 (50)',
    regionAll: '🌏 台湾 & 日本',
    regionTw: '🇹🇼 台湾海域',
    regionJp: '🇯🇵 日本海域',
    backToList: '← 返回图鉴列表',
    vertLabel: '脊椎动物',
    invertLabel: '无脊椎动物',
    plantLabel: '海洋植物／藻类',
    scientificPrefix: '学名：',
    habitatLabel: '📍 栖息地',
    habitsLabel: '🧬 生态习性',
    storyLabel: '📖 海洋故事与小知识',
    twJpRegion: '台湾・日本',
    twRegion: '台湾',
    jpRegion: '日本',
  },
  ja: {
    title: '🌊 海洋生物百科事典（動物100種 ＋ 植物50種）',
    subtitle: '代表的な脊椎・無脊椎海洋生物と海藻を収録・学名・生態・生息域・豆知識付き',
    searchPlaceholder: '和名・英名・学名・生息域で検索...',
    allTab: 'すべて (150)',
    vertTab: '脊椎動物 (50)',
    invertTab: '無脊椎動物 (50)',
    plantTab: '海洋植物・海藻 (50)',
    regionAll: '🌏 台湾 & 日本',
    regionTw: '🇹🇼 台湾海域',
    regionJp: '🇯🇵 日本海域',
    backToList: '← 図鑑一覧へ戻る',
    vertLabel: '脊椎動物',
    invertLabel: '無脊椎動物',
    plantLabel: '海洋植物・海藻',
    scientificPrefix: '学名：',
    habitatLabel: '📍 生息域',
    habitsLabel: '🧬 生態・行動',
    storyLabel: '📖 海の豆知識',
    twJpRegion: '台湾・日本',
    twRegion: '台湾',
    jpRegion: '日本',
  },
  en: {
    title: '🌊 Marine Life Encyclopedia (100 Animals + 50 Plants)',
    subtitle: 'Vertebrates, invertebrates & marine algae with scientific names, ecology & stories',
    searchPlaceholder: 'Search name, scientific name, or habitat...',
    allTab: 'All (150)',
    vertTab: 'Vertebrates (50)',
    invertTab: 'Invertebrates (50)',
    plantTab: 'Marine Algae & Plants (50)',
    regionAll: '🌏 Taiwan & Japan',
    regionTw: '🇹🇼 Taiwan Waters',
    regionJp: '🇯🇵 Japan Waters',
    backToList: '← Back to Species List',
    vertLabel: 'Vertebrate',
    invertLabel: 'Invertebrate',
    plantLabel: 'Marine Plant / Algae',
    scientificPrefix: 'Scientific Name: ',
    habitatLabel: '📍 Habitat',
    habitsLabel: '🧬 Ecology & Behavior',
    storyLabel: '📖 Marine Trivia & Story',
    twJpRegion: 'Taiwan & Japan',
    twRegion: 'Taiwan',
    jpRegion: 'Japan',
  },
  fr: {
    title: '🌊 Encyclopédie Marine (100 Animaux + 50 Plantes)',
    subtitle: 'Vertébrés, invertébrés et algues marines avec noms scientifiques, écologie et récits',
    searchPlaceholder: 'Rechercher nom, nom scientifique ou habitat...',
    allTab: 'Tous (150)',
    vertTab: 'Vertébrés (50)',
    invertTab: 'Invertébrés (50)',
    plantTab: 'Plantes / Algues (50)',
    regionAll: '🌏 Taïwan & Japon',
    regionTw: '🇹🇼 Eaux de Taïwan',
    regionJp: '🇯🇵 Eaux du Japon',
    backToList: '← Retour à la liste',
    vertLabel: 'Vertébré',
    invertLabel: 'Invertébré',
    plantLabel: 'Plante / Algue marine',
    scientificPrefix: 'Nom scientifique : ',
    habitatLabel: '📍 Habitat',
    habitsLabel: '🧬 Écologie et comportement',
    storyLabel: '📖 Anecdote marine',
    twJpRegion: 'Taïwan & Japon',
    twRegion: 'Taïwan',
    jpRegion: 'Japon',
  },
};

function getLocalizedEntryTitle(entry: EncyclopediaEntry, lang: LanguageCode): string {
  if (lang === 'ja') return entry.nameJa;
  if (lang === 'en' || lang === 'fr') return entry.nameEn;
  return entry.nameZh;
}

function getLocalizedRegion(region: string, copy: EncyUiCopy): string {
  if (region.includes('台灣') && region.includes('日本')) return copy.twJpRegion;
  if (region.includes('台灣')) return copy.twRegion;
  if (region.includes('日本')) return copy.jpRegion;
  return region;
}

export const EncyclopediaModal: React.FC<EncyclopediaModalProps> = ({
  open,
  lang = 'en',
  onClose,
}) => {
  const [query, setQuery] = useState('');
  const [catFilter, setCatFilter] = useState<'all' | 'vertebrate' | 'invertebrate' | 'plant'>('all');
  const [regionFilter, setRegionFilter] = useState<'all' | 'tw' | 'jp'>('all');
  const [selected, setSelected] = useState<EncyclopediaEntry | null>(null);
  const copy = ENCY_COPY[lang] ?? ENCY_COPY.en;

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return ENCYCLOPEDIA_ENTRIES.filter((item) => {
      if (catFilter !== 'all' && item.category !== catFilter) return false;
      if (regionFilter === 'tw' && !item.region.includes('台灣')) return false;
      if (regionFilter === 'jp' && !item.region.includes('日本')) return false;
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
                {copy.title}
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
              placeholder={copy.searchPlaceholder}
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
            { id: 'all', label: copy.allTab },
            { id: 'vertebrate', label: copy.vertTab },
            { id: 'invertebrate', label: copy.invertTab },
            { id: 'plant', label: copy.plantTab },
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
            <option value="all">{copy.regionAll}</option>
            <option value="tw">{copy.regionTw}</option>
            <option value="jp">{copy.regionJp}</option>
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
                {copy.backToList} ({filtered.length})
              </button>
              <SpeciesPortrait entry={selected} variant="detail" lang={lang} />
              <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap', alignItems: 'center' }}>
                <div style={{ flex: '1 1 260px' }}>
                  <div style={{ fontSize: '0.74rem', color: '#38bdf8', fontWeight: 700 }}>
                    {getLocalizedRegion(selected.region, copy)} ·{' '}
                    {selected.category === 'vertebrate'
                      ? copy.vertLabel
                      : selected.category === 'invertebrate'
                        ? copy.invertLabel
                        : copy.plantLabel}
                  </div>
                  <h3 style={{ margin: '4px 0', fontSize: '1.25rem', color: '#ffffff' }}>
                    {getLocalizedEntryTitle(selected, lang)}
                  </h3>
                  <div style={{ fontSize: '0.84rem', color: '#cbd5e1' }}>
                    {selected.nameEn} · {selected.nameJa}
                  </div>
                  <div style={{ fontSize: '0.82rem', fontStyle: 'italic', color: '#7dd3fc', marginTop: 4 }}>
                    {copy.scientificPrefix}{selected.scientificName}
                  </div>
                </div>
              </div>
              <div style={{ display: 'grid', gap: 10, marginTop: 16 }}>
                <div style={{ background: 'rgba(3,19,32,0.75)', padding: 12, borderRadius: 12 }}>
                  <strong style={{ color: '#38bdf8', fontSize: '0.82rem' }}>{copy.habitatLabel}</strong>
                  <p style={{ margin: '4px 0 0', fontSize: '0.86rem', lineHeight: 1.5 }}>{selected.habitat}</p>
                </div>
                <div style={{ background: 'rgba(3,19,32,0.75)', padding: 12, borderRadius: 12 }}>
                  <strong style={{ color: '#34d399', fontSize: '0.82rem' }}>{copy.habitsLabel}</strong>
                  <p style={{ margin: '4px 0 0', fontSize: '0.86rem', lineHeight: 1.5 }}>{selected.habits}</p>
                </div>
                <div style={{ background: 'rgba(3,19,32,0.75)', padding: 12, borderRadius: 12 }}>
                  <strong style={{ color: '#fbbf24', fontSize: '0.82rem' }}>{copy.storyLabel}</strong>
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
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                    <SpeciesPortrait entry={item} size={68} lang={lang} />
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
                      {getLocalizedRegion(item.region, copy)}
                    </span>
                  </div>
                  <strong style={{ fontSize: '0.88rem', color: '#f8fafc' }}>
                    {getLocalizedEntryTitle(item, lang)}
                  </strong>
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
