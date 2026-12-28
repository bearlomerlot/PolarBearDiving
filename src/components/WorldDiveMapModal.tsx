import React, { useMemo, useRef, useState } from 'react';
import {
  Anchor,
  Compass,
  ExternalLink,
  Globe,
  Layers,
  MapPin,
  Minus,
  Plus,
  Search,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import {
  CountryDiveProfile,
  WORLD_DIVE_COUNTRIES,
  WorldDiveSiteInfo,
  getDiveSiteHeroPhoto,
  resolveWorldSiteCoords,
} from '../data/worldDiveMapData';
import { DIVE_SITES } from '../data/diveSites';
import { DiveSite } from '../types/dive';
import {
  ChartBaseLayer,
  buildExternalChartLinks,
  deleteSavedChartSite,
  estimateBathymetryProfile,
  generateBathymetryDiveSite,
  getTileUrl,
  latLngToWorldTile,
  loadSavedChartSites,
  parseGoogleMapsCoordInput,
  saveChartSite,
  worldTileToLatLng,
} from '../engine/bathymetryChartService';
import { LanguageCode } from '../i18n/translations';
import { localizeWorldCountryName, localizeWorldSite } from '../i18n/worldMapI18n';

interface WorldDiveMapModalProps {
  open: boolean;
  lang?: LanguageCode;
  onClose: () => void;
  onSelectDiveSite?: (site: DiveSite) => void;
}

interface WorldMapCopy {
  title: (countries: number, sites: number) => string;
  subtitle: string;
  searchPlaceholder: string;
  coordPlaceholder: string;
  parseBtn: string;
  parseErr: string;
  layerOcean: string;
  layerSat: string;
  layerSeamark: string;
  layerLabels: string;
  allRegions: string;
  regionLabels: Record<string, string>;
  levelPrefix: string;
  depthPrefix: string;
  seasonPrefix: string;
  profilerTitle: string;
  diveHereBtn: string;
  saveSpotBtn: string;
  savedTitle: string;
  googleMapsBtn: string;
  openSeaMapBtn: string;
  tapHint: string;
  locateSiteBtn: string;
  diveThisSiteBtn: string;
  builtInBadge: string;
  selectedBadge: string;
}

const WORLD_MAP_COPY: Record<LanguageCode, WorldMapCopy> = {
  'zh-TW': {
    title: (c, s) => `🌍 真實海圖與世界潛水地圖（${c} 國 · ${s} 潛點）`,
    subtitle: '即時 Esri 海洋等深線海圖＋OpenSeaMap 航標疊層，支援點選國家各別潛點、貼上 Google 地圖連結或點選海域直接生成 3D 潛點',
    searchPlaceholder: '搜尋國家、潛點或特色（鎚頭鯊、沈船、洞穴）...',
    coordPlaceholder: '貼上 Google 地圖網址或經緯度（如 21.932, 120.745）',
    parseBtn: '解析定位',
    parseErr: '找不到有效座標，請貼上 Google 地圖連結或輸入「緯度, 經度」',
    layerOcean: '海圖等深線',
    layerSat: '衛星珊瑚礁',
    layerSeamark: 'OpenSeaMap 航標',
    layerLabels: '海洋地名',
    allRegions: '全部',
    regionLabels: {
      'Asia-Pacific': '亞太區',
      Americas: '美洲區',
      'Europe & Atlantic': '歐洲與大西洋',
      'Red Sea & Africa': '紅海與非洲',
    },
    levelPrefix: '等級：',
    depthPrefix: '深度 ',
    seasonPrefix: '🗓️ 季節：',
    profilerTitle: '2D 海床等深剖面圖（點選海圖可即時重新取樣）',
    diveHereBtn: '🤿 生成此處 3D 潛點並設為目標',
    saveSpotBtn: '⭐ 收藏海圖潛點',
    savedTitle: '已收藏的自訂海圖潛點',
    googleMapsBtn: 'Google 地圖',
    openSeaMapBtn: 'OpenSeaMap 海圖',
    tapHint: '拖曳平移 · 點擊各別潛點圓標或任一海域即可切換與產生 3D 潛點',
    locateSiteBtn: '📍 海圖定位',
    diveThisSiteBtn: '🤿 選擇此潛點',
    builtInBadge: '精選 3D',
    selectedBadge: '目前檢視',
  },
  'zh-CN': {
    title: (c, s) => `🌍 真实海图与世界潜水地图（${c} 国 · ${s} 潜点）`,
    subtitle: '实时 Esri 海洋等深线海图＋OpenSeaMap 航标叠层，支持点选国家各别潜点、粘贴 Google 地图链接或点选海域直接生成 3D 潜点',
    searchPlaceholder: '搜索国家、潜点或特色（锤头鲨、沉船、洞穴）...',
    coordPlaceholder: '粘贴 Google 地图网址或经纬度（如 21.932, 120.745）',
    parseBtn: '解析定位',
    parseErr: '未找到有效坐标，请粘贴 Google 地图链接或输入“纬度, 经度”',
    layerOcean: '海图等深线',
    layerSat: '卫星珊瑚礁',
    layerSeamark: 'OpenSeaMap 航标',
    layerLabels: '海洋地名',
    allRegions: '全部',
    regionLabels: {
      'Asia-Pacific': '亚太区',
      Americas: '美洲区',
      'Europe & Atlantic': '欧洲与大西洋',
      'Red Sea & Africa': '红海与非洲',
    },
    levelPrefix: '等级：',
    depthPrefix: '深度 ',
    seasonPrefix: '🗓️ 季节：',
    profilerTitle: '2D 海床等深剖面图（点选海图可即时重新采样）',
    diveHereBtn: '🤿 生成此处 3D 潜点并设为目标',
    saveSpotBtn: '⭐ 收藏海图潜点',
    savedTitle: '已收藏的自定义海图潜点',
    googleMapsBtn: 'Google 地图',
    openSeaMapBtn: 'OpenSeaMap 海图',
    tapHint: '拖动平移 · 点击各别潜点圆标或任一海域即可切换与产生 3D 潜点',
    locateSiteBtn: '📍 海图定位',
    diveThisSiteBtn: '🤿 选择此潜点',
    builtInBadge: '精选 3D',
    selectedBadge: '当前查看',
  },
  ja: {
    title: (c, s) => `🌍 リアル海図＆世界ダイビングマップ（${c}ヶ国 · ${s}スポット）`,
    subtitle: 'Esri 海洋等深線マップ＋OpenSeaMap 航路標識レイヤー。各潜点選択・GoogleマップURL・海域タップで3D潜点を生成',
    searchPlaceholder: '国・ポイント名・特徴を検索...',
    coordPlaceholder: 'GoogleマップURLまたは緯度経度（例: 26.866, 127.848）',
    parseBtn: '座標解析',
    parseErr: '有効な座標が見つかりませんでした',
    layerOcean: '海洋等深線',
    layerSat: '衛星リーフ',
    layerSeamark: 'OpenSeaMap',
    layerLabels: '地名ラベル',
    allRegions: 'すべて',
    regionLabels: {
      'Asia-Pacific': 'アジア太平洋',
      Americas: 'アメリカ大陸',
      'Europe & Atlantic': 'ヨーロッパ・大西洋',
      'Red Sea & Africa': '紅海・アフリカ',
    },
    levelPrefix: 'レベル：',
    depthPrefix: '水深 ',
    seasonPrefix: '🗓️ 時期：',
    profilerTitle: '2D 海底断面プロファイル',
    diveHereBtn: '🤿 この海域で3D潜点を生成して選択',
    saveSpotBtn: '⭐ 保存',
    savedTitle: '保存済みの海図ポイント',
    googleMapsBtn: 'Googleマップ',
    openSeaMapBtn: 'OpenSeaMap',
    tapHint: 'ドラッグ移動・各潜点マーカーまたは海域タップで切替',
    locateSiteBtn: '📍 海図で表示',
    diveThisSiteBtn: '🤿 この潜点を選ぶ',
    builtInBadge: '3D厳選',
    selectedBadge: '選択中',
  },
  en: {
    title: (c, s) => `🌍 Live Nautical Chart & World Dive Map (${c} Countries · ${s} Sites)`,
    subtitle: 'Esri Ocean Bathymetry + OpenSeaMap seamark overlay. Select any country sub-site, paste a Google Maps link, or click ocean to generate a 3D dive site',
    searchPlaceholder: 'Search country, dive site, or feature (hammerhead, wreck, cave)...',
    coordPlaceholder: 'Paste Google Maps URL or lat, lng (e.g. 21.932, 120.745)',
    parseBtn: 'Locate',
    parseErr: 'No valid coordinates found — paste a Google Maps URL or "lat, lng"',
    layerOcean: 'Ocean Bathymetry',
    layerSat: 'Satellite Reef',
    layerSeamark: 'OpenSeaMap',
    layerLabels: 'Ocean Labels',
    allRegions: 'All',
    regionLabels: {
      'Asia-Pacific': 'Asia-Pacific',
      Americas: 'Americas',
      'Europe & Atlantic': 'Europe & Atlantic',
      'Red Sea & Africa': 'Red Sea & Africa',
    },
    levelPrefix: 'Level: ',
    depthPrefix: 'Depth ',
    seasonPrefix: '🗓️ Season: ',
    profilerTitle: '2D Bathymetry Depth Cross-Section Profiler',
    diveHereBtn: '🤿 Generate 3D Dive Site Here',
    saveSpotBtn: '⭐ Save Chart Spot',
    savedTitle: 'Saved Custom Chart Spots',
    googleMapsBtn: 'Google Maps',
    openSeaMapBtn: 'OpenSeaMap',
    tapHint: 'Drag to pan · Click any site marker or ocean area to inspect & dive',
    locateSiteBtn: '📍 Locate',
    diveThisSiteBtn: '🤿 Dive Here',
    builtInBadge: '3D Curated',
    selectedBadge: 'Selected',
  },
  fr: {
    title: (c, s) => `🌍 Carte Marine Réelle & Sites Mondiaux (${c} Pays · ${s} Sites)`,
    subtitle: 'Bathymétrie Esri Ocean + balises OpenSeaMap. Choisissez chaque site d’un pays, collez un lien Google Maps ou cliquez en mer',
    searchPlaceholder: 'Rechercher pays, site ou attraction...',
    coordPlaceholder: 'Coller un lien Google Maps ou lat, lng (ex. 21.932, 120.745)',
    parseBtn: 'Localiser',
    parseErr: 'Coordonnées invalides — entrez un lien Google Maps ou "lat, lng"',
    layerOcean: 'Bathymétrie',
    layerSat: 'Satellite',
    layerSeamark: 'OpenSeaMap',
    layerLabels: 'Étiquettes',
    allRegions: 'Tous',
    regionLabels: {
      'Asia-Pacific': 'Asie-Pacifique',
      Americas: 'Amériques',
      'Europe & Atlantic': 'Europe & Atlantique',
      'Red Sea & Africa': 'Mer Rouge & Afrique',
    },
    levelPrefix: 'Niveau : ',
    depthPrefix: 'Prof. ',
    seasonPrefix: '🗓️ Saison : ',
    profilerTitle: 'Profil bathymétrique 2D des fonds marins',
    diveHereBtn: '🤿 Générer ce site 3D',
    saveSpotBtn: '⭐ Enregistrer',
    savedTitle: 'Sites personnalisés enregistrés',
    googleMapsBtn: 'Google Maps',
    openSeaMapBtn: 'OpenSeaMap',
    tapHint: 'Glisser pour déplacer · Cliquez sur un marqueur de site ou en mer',
    locateSiteBtn: '📍 Localiser',
    diveThisSiteBtn: '🤿 Plonger ici',
    builtInBadge: '3D Sélection',
    selectedBadge: 'Actif',
  },
};

const TILE_SIZE = 256;
const MAP_HEIGHT = 270;

function getCountryLabel(c: CountryDiveProfile, lang: LanguageCode): string {
  return localizeWorldCountryName(c, lang);
}

export const WorldDiveMapModal: React.FC<WorldDiveMapModalProps> = ({
  open,
  lang = 'en',
  onClose,
  onSelectDiveSite,
}) => {
  const [selectedCode, setSelectedCode] = useState<string>('TW');
  const [selectedSiteName, setSelectedSiteName] = useState<string>(WORLD_DIVE_COUNTRIES[0].sites[0].name);
  const [regionFilter, setRegionFilter] = useState<string>('all');
  const [query, setQuery] = useState('');

  // Slippy Nautical Chart state
  const [centerLat, setCenterLat] = useState(21.94);
  const [centerLng, setCenterLng] = useState(120.78);
  const [zoom, setZoom] = useState(4);
  const [baseLayer, setBaseLayer] = useState<ChartBaseLayer>('esri-ocean');
  const [showSeamarks, setShowSeamarks] = useState(true);
  const [showLabels, setShowLabels] = useState(true);

  const [pinLat, setPinLat] = useState(21.932);
  const [pinLng, setPinLng] = useState(120.745);
  const [pinLabel, setPinLabel] = useState('墾丁出海口 · Kenting Reef');
  const [coordInput, setCoordInput] = useState('');
  const [coordError, setCoordError] = useState('');
  const [savedSpots, setSavedSpots] = useState<DiveSite[]>(() => loadSavedChartSites());
  const [photoSrc, setPhotoSrc] = useState<string | null>(null);
  const [mapWidth, setMapWidth] = useState(760);

  const mapBoxRef = useRef<HTMLDivElement | null>(null);
  React.useEffect(() => {
    if (!open) return;
    const syncSize = () => {
      if (mapBoxRef.current?.clientWidth) {
        setMapWidth(mapBoxRef.current.clientWidth);
      }
    };
    syncSize();
    window.addEventListener('resize', syncSize);
    return () => window.removeEventListener('resize', syncSize);
  }, [open]);
  const dragRef = useRef<{ active: boolean; moved: boolean; startX: number; startY: number; startTx: number; startTy: number }>({
    active: false,
    moved: false,
    startX: 0,
    startY: 0,
    startTx: 0,
    startTy: 0,
  });

  const copy = WORLD_MAP_COPY[lang] ?? WORLD_MAP_COPY.en;

  const filteredCountries = useMemo(() => {
    const q = query.trim().toLowerCase();
    return WORLD_DIVE_COUNTRIES.filter((c) => {
      if (regionFilter !== 'all' && c.regionGroup !== regionFilter) return false;
      if (!q) return true;
      const locCountry = localizeWorldCountryName(c, lang).toLowerCase();
      return (
        c.countryZh.toLowerCase().includes(q) ||
        c.countryEn.toLowerCase().includes(q) ||
        locCountry.includes(q) ||
        c.sites.some((s, idx) => {
          const loc = localizeWorldSite(c, s, idx, lang);
          return (
            s.name.toLowerCase().includes(q) ||
            s.region.toLowerCase().includes(q) ||
            s.info.toLowerCase().includes(q) ||
            loc.name.toLowerCase().includes(q) ||
            loc.region.toLowerCase().includes(q) ||
            loc.info.toLowerCase().includes(q)
          );
        })
      );
    });
  }, [regionFilter, query, lang]);

  const activeCountry: CountryDiveProfile = useMemo(() => {
    return (
      filteredCountries.find((c) => c.code === selectedCode) ??
      filteredCountries[0] ??
      WORLD_DIVE_COUNTRIES[0]
    );
  }, [filteredCountries, selectedCode]);

  const activeSiteIdx = useMemo(() => {
    const idx = activeCountry.sites.findIndex((s) => s.name === selectedSiteName);
    return idx >= 0 ? idx : 0;
  }, [activeCountry, selectedSiteName]);

  const activeSiteObj = activeCountry.sites[activeSiteIdx];
  const activeSiteLoc = useMemo(
    () => (activeSiteObj ? localizeWorldSite(activeCountry, activeSiteObj, activeSiteIdx, lang) : null),
    [activeCountry, activeSiteObj, activeSiteIdx, lang]
  );

  const heroPhoto = useMemo(
    () => getDiveSiteHeroPhoto(activeCountry, activeSiteObj),
    [activeCountry, activeSiteObj]
  );

  React.useEffect(() => {
    setPhotoSrc(null);
  }, [activeCountry.code, selectedSiteName]);

  const bathyProfile = useMemo(
    () =>
      estimateBathymetryProfile(pinLat, pinLng, {
        name: `${activeSiteObj?.name ?? ''} ${pinLabel}`.trim(),
        topography: activeSiteObj?.topography,
        maxDepthM: activeSiteObj?.maxDepthM,
      }),
    [pinLat, pinLng, activeSiteObj, pinLabel]
  );

  const externalLinks = useMemo(
    () => buildExternalChartLinks(pinLat, pinLng),
    [pinLat, pinLng]
  );

  const totalSitesCount = useMemo(
    () => WORLD_DIVE_COUNTRIES.reduce((acc, c) => acc + c.sites.length, 0),
    []
  );

  if (!open) return null;

  const focusCoords = (lat: number, lng: number, label: string, nextZoom?: number) => {
    setCenterLat(lat);
    setCenterLng(lng);
    setPinLat(lat);
    setPinLng(lng);
    setPinLabel(label);
    if (nextZoom !== undefined) setZoom(nextZoom);
    setCoordError('');
  };

  const handleSelectCountry = (c: CountryDiveProfile) => {
    setSelectedCode(c.code);
    setPhotoSrc(null);
    const firstSite = c.sites[0];
    if (firstSite) {
      const coords = resolveWorldSiteCoords(c, firstSite, 0);
      const locFirst = localizeWorldSite(c, firstSite, 0, lang);
      setSelectedSiteName(firstSite.name);
      focusCoords(coords.lat, coords.lng, locFirst.name, Math.max(zoom, 6));
    } else {
      setSelectedSiteName('');
      focusCoords(c.lat, c.lng, getCountryLabel(c, lang), Math.max(zoom, 5));
    }
  };

  const handleFocusSubSite = (c: CountryDiveProfile, s: WorldDiveSiteInfo, idx: number, minZoom = 8) => {
    const coords = resolveWorldSiteCoords(c, s, idx);
    const loc = localizeWorldSite(c, s, idx, lang);
    setSelectedSiteName(s.name);
    focusCoords(coords.lat, coords.lng, loc.name, Math.max(zoom, minZoom));
  };

  const handleDiveWorldSite = (c: CountryDiveProfile, s: WorldDiveSiteInfo, idx: number) => {
    const coords = resolveWorldSiteCoords(c, s, idx);
    const loc = localizeWorldSite(c, s, idx, lang);
    setSelectedSiteName(s.name);
    focusCoords(coords.lat, coords.lng, loc.name, Math.max(zoom, 8));
    const builtIn = s.builtInSiteId ? DIVE_SITES.find((ds) => ds.id === s.builtInSiteId) : undefined;
    const chosen: DiveSite =
      builtIn ??
      generateBathymetryDiveSite(coords.lat, coords.lng, loc.name, {
        maxDepthM: s.maxDepthM,
        topography: s.topography,
        region: `${getCountryLabel(c, lang)} · ${loc.region}`,
        description: `${loc.info} (${copy.seasonPrefix}${loc.bestSeason})`,
      });
    if (onSelectDiveSite) {
      onSelectDiveSite(chosen);
    } else {
      setSavedSpots(saveChartSite(chosen));
      onClose();
    }
  };

  const handleParseCoord = () => {
    const parsed = parseGoogleMapsCoordInput(coordInput);
    if (!parsed) {
      setCoordError(copy.parseErr);
      return;
    }
    focusCoords(
      parsed.lat,
      parsed.lng,
      parsed.label || `${parsed.lat.toFixed(3)}, ${parsed.lng.toFixed(3)}`,
      Math.max(zoom, 10)
    );
  };

  const handleGenerateAndDive = () => {
    const generated = generateBathymetryDiveSite(pinLat, pinLng, pinLabel, {
      topography: activeSiteObj?.topography,
      maxDepthM: activeSiteObj?.maxDepthM,
    });
    if (onSelectDiveSite) {
      onSelectDiveSite(generated);
    } else {
      setSavedSpots(saveChartSite(generated));
      onClose();
    }
  };

  const handleSaveCurrentSpot = () => {
    const generated = generateBathymetryDiveSite(pinLat, pinLng, pinLabel, {
      topography: activeSiteObj?.topography,
      maxDepthM: activeSiteObj?.maxDepthM,
    });
    setSavedSpots(saveChartSite(generated));
  };

  // Compute visible slippy map tiles around center
  const viewW = mapWidth;
  const viewH = MAP_HEIGHT;
  const centerWorld = latLngToWorldTile(centerLat, centerLng, zoom);
  const maxTiles = Math.pow(2, zoom);

  const halfTilesX = Math.ceil(viewW / TILE_SIZE / 2) + 1;
  const halfTilesY = Math.ceil(viewH / TILE_SIZE / 2) + 1;
  const cTileX = Math.floor(centerWorld.tx);
  const cTileY = Math.floor(centerWorld.ty);

  const tiles: { key: string; x: number; y: number; left: number; top: number }[] = [];
  for (let dy = -halfTilesY; dy <= halfTilesY; dy++) {
    const ty = cTileY + dy;
    if (ty < 0 || ty >= maxTiles) continue;
    for (let dx = -halfTilesX; dx <= halfTilesX; dx++) {
      const tx = cTileX + dx;
      const left = viewW / 2 + (tx - centerWorld.tx) * TILE_SIZE;
      const top = viewH / 2 + (ty - centerWorld.ty) * TILE_SIZE;
      if (left > viewW || left + TILE_SIZE < 0 || top > viewH || top + TILE_SIZE < 0) continue;
      tiles.push({ key: `${zoom}-${tx}-${ty}`, x: tx, y: ty, left, top });
    }
  }

  const projectToView = (lat: number, lng: number) => {
    const pt = latLngToWorldTile(lat, lng, zoom);
    let dxTiles = pt.tx - centerWorld.tx;
    if (dxTiles > maxTiles / 2) dxTiles -= maxTiles;
    if (dxTiles < -maxTiles / 2) dxTiles += maxTiles;
    return {
      x: viewW / 2 + dxTiles * TILE_SIZE,
      y: viewH / 2 + (pt.ty - centerWorld.ty) * TILE_SIZE,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    dragRef.current = {
      active: true,
      moved: false,
      startX: e.clientX,
      startY: e.clientY,
      startTx: centerWorld.tx,
      startTy: centerWorld.ty,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current.active) return;
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    if (Math.hypot(dx, dy) > 5) dragRef.current.moved = true;
    const nextTx = dragRef.current.startTx - dx / TILE_SIZE;
    const nextTy = Math.max(0.2, Math.min(maxTiles - 0.2, dragRef.current.startTy - dy / TILE_SIZE));
    const ll = worldTileToLatLng(nextTx, nextTy, zoom);
    setCenterLat(ll.lat);
    setCenterLng(ll.lng);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current.active) return;
    const wasMoved = dragRef.current.moved;
    dragRef.current.active = false;
    e.currentTarget.releasePointerCapture(e.pointerId);
    if (!wasMoved && mapBoxRef.current) {
      const rect = mapBoxRef.current.getBoundingClientRect();
      const px = e.clientX - rect.left;
      const py = e.clientY - rect.top;
      const clickTx = centerWorld.tx + (px - rect.width / 2) / TILE_SIZE;
      const clickTy = centerWorld.ty + (py - rect.height / 2) / TILE_SIZE;
      const ll = worldTileToLatLng(clickTx, clickTy, zoom);
      setPinLat(Math.round(ll.lat * 10000) / 10000);
      setPinLng(Math.round(ll.lng * 10000) / 10000);
      setPinLabel(`${ll.lat.toFixed(3)}°, ${ll.lng.toFixed(3)}°`);
    }
  };

  const pinPx = projectToView(pinLat, pinLng);

  // Build 2D Bathymetry Depth Cross-Section SVG path
  const profW = 460;
  const profH = 104;
  const maxChartDepth = Math.max(40, bathyProfile.estimatedMaxDepthM + 4);
  const depthY = (d: number) => 12 + (d / maxChartDepth) * (profH - 22);
  const profPoints = bathyProfile.depthProfileM.map((d, idx) => {
    const x = 18 + (idx / Math.max(1, bathyProfile.depthProfileM.length - 1)) * (profW - 36);
    const y = depthY(d);
    return { x, y, d };
  });
  const profLine = profPoints.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
  const profFill = `18,${profH - 6} ${profLine} ${profW - 18},${profH - 6}`;

  const handleSearchEnter = () => {
    const q = query.trim().toLowerCase();
    if (!q) return;
    for (const c of filteredCountries) {
      const mIdx = c.sites.findIndex((s, idx) => {
        const loc = localizeWorldSite(c, s, idx, lang);
        return (
          s.name.toLowerCase().includes(q) ||
          s.region.toLowerCase().includes(q) ||
          s.info.toLowerCase().includes(q) ||
          loc.name.toLowerCase().includes(q) ||
          loc.region.toLowerCase().includes(q) ||
          loc.info.toLowerCase().includes(q)
        );
      });
      if (mIdx >= 0) {
        setSelectedCode(c.code);
        setPhotoSrc(null);
        handleFocusSubSite(c, c.sites[mIdx], mIdx, 8);
        return;
      }
    }
    if (filteredCountries[0]) handleSelectCountry(filteredCountries[0]);
  };

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 80,
        background: 'rgba(2, 10, 22, 0.88)',
        backdropFilter: 'blur(8px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 10,
      }}
      onClick={onClose}
    >
      <div
        style={{
          width: 'min(1120px, 100%)',
          maxHeight: '94vh',
          background: 'linear-gradient(160deg, #07192d 0%, #03101f 100%)',
          border: '1px solid rgba(56, 189, 248, 0.35)',
          borderRadius: 18,
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          color: '#e0f2fe',
          boxShadow: '0 24px 64px rgba(0, 0, 0, 0.68)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div
          style={{
            padding: '10px 16px',
            borderBottom: '1px solid rgba(56, 189, 248, 0.2)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 10,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <Globe size={20} color="#38bdf8" />
            <div>
              <h2 style={{ margin: 0, fontSize: '1.0rem', color: '#f0f9ff' }}>
                {copy.title(WORLD_DIVE_COUNTRIES.length, totalSitesCount)}
              </h2>
              <div style={{ fontSize: '0.72rem', color: '#94a3b8' }}>{copy.subtitle}</div>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            style={{
              width: 34,
              height: 34,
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

        {/* Google Maps URL / Coordinate Parser + Layer Toggles */}
        <div
          style={{
            padding: '8px 14px',
            background: 'rgba(3, 19, 34, 0.92)',
            borderBottom: '1px solid rgba(56, 189, 248, 0.16)',
            display: 'flex',
            flexWrap: 'wrap',
            gap: 8,
            alignItems: 'center',
          }}
        >
          <div style={{ display: 'flex', flex: '1 1 280px', gap: 6 }}>
            <input
              type="text"
              value={coordInput}
              onChange={(e) => setCoordInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleParseCoord();
              }}
              placeholder={copy.coordPlaceholder}
              style={{
                flex: 1,
                padding: '6px 10px',
                borderRadius: 10,
                border: '1px solid rgba(56,189,248,0.35)',
                background: 'rgba(15, 23, 42, 0.82)',
                color: '#f8fafc',
                fontSize: '0.76rem',
              }}
            />
            <button
              type="button"
              onClick={handleParseCoord}
              style={{
                padding: '6px 12px',
                borderRadius: 10,
                border: '1px solid #38bdf8',
                background: 'rgba(2, 132, 199, 0.55)',
                color: '#f0f9ff',
                fontSize: '0.75rem',
                fontWeight: 700,
                cursor: 'pointer',
                whiteSpace: 'nowrap',
              }}
            >
              <Compass size={13} style={{ verticalAlign: 'middle', marginRight: 4 }} />
              {copy.parseBtn}
            </button>
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5, alignItems: 'center' }}>
            <Layers size={14} color="#7dd3fc" />
            <button
              type="button"
              onClick={() => setBaseLayer('esri-ocean')}
              style={chipStyle(baseLayer === 'esri-ocean')}
            >
              {copy.layerOcean}
            </button>
            <button
              type="button"
              onClick={() => setBaseLayer('esri-satellite')}
              style={chipStyle(baseLayer === 'esri-satellite')}
            >
              {copy.layerSat}
            </button>
            <button
              type="button"
              onClick={() => setShowSeamarks((v) => !v)}
              style={chipStyle(showSeamarks)}
            >
              ⚓ {copy.layerSeamark}
            </button>
            <button
              type="button"
              onClick={() => setShowLabels((v) => !v)}
              style={chipStyle(showLabels)}
            >
              {copy.layerLabels}
            </button>
          </div>
          {coordError && (
            <div style={{ width: '100%', fontSize: '0.72rem', color: '#fca5a5' }}>{coordError}</div>
          )}
        </div>

        {/* Interactive Real Slippy Bathymetry & Nautical Chart */}
        <div
          ref={mapBoxRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          style={{
            position: 'relative',
            width: '100%',
            height: MAP_HEIGHT,
            overflow: 'hidden',
            background: '#052b47',
            cursor: 'grab',
            userSelect: 'none',
            touchAction: 'none',
            flexShrink: 0,
            borderBottom: '1px solid rgba(56, 189, 248, 0.28)',
          }}
        >
          {/* Base Ocean / Satellite Tiles */}
          {tiles.map((t) => (
            <React.Fragment key={t.key}>
              <img
                src={getTileUrl(baseLayer, zoom, t.x, t.y)}
                alt=""
                draggable={false}
                style={{
                  position: 'absolute',
                  left: t.left,
                  top: t.top,
                  width: TILE_SIZE + 1,
                  height: TILE_SIZE + 1,
                  pointerEvents: 'none',
                }}
              />
              {showLabels && baseLayer === 'esri-ocean' && (
                <img
                  src={getTileUrl('esri-ocean-ref', zoom, t.x, t.y)}
                  alt=""
                  draggable={false}
                  style={{
                    position: 'absolute',
                    left: t.left,
                    top: t.top,
                    width: TILE_SIZE + 1,
                    height: TILE_SIZE + 1,
                    pointerEvents: 'none',
                    opacity: 0.9,
                  }}
                />
              )}
              {showSeamarks && zoom >= 4 && (
                <img
                  src={getTileUrl('openseamap', zoom, t.x, t.y)}
                  alt=""
                  draggable={false}
                  onError={(e) => {
                    (e.currentTarget as HTMLImageElement).style.display = 'none';
                  }}
                  style={{
                    position: 'absolute',
                    left: t.left,
                    top: t.top,
                    width: TILE_SIZE + 1,
                    height: TILE_SIZE + 1,
                    pointerEvents: 'none',
                  }}
                />
              )}
            </React.Fragment>
          ))}

          {/* Country Markers */}
          {filteredCountries.map((c) => {
            const p = projectToView(c.lat, c.lng);
            if (p.x < -16 || p.x > viewW + 16 || p.y < -16 || p.y > viewH + 16) return null;
            const isSel = c.code === activeCountry.code;
            return (
              <button
                key={c.code}
                type="button"
                title={`${getCountryLabel(c, lang)} (${c.sites.length})`}
                onPointerDown={(ev) => ev.stopPropagation()}
                onClick={(ev) => {
                  ev.stopPropagation();
                  handleSelectCountry(c);
                }}
                style={{
                  position: 'absolute',
                  left: p.x,
                  top: p.y,
                  transform: 'translate(-50%, -50%)',
                  width: isSel ? 18 : 12,
                  height: isSel ? 18 : 12,
                  borderRadius: '50%',
                  border: isSel ? '2.5px solid #fef08a' : '1.5px solid #020617',
                  background: isSel ? '#f97316' : '#0ea5e9',
                  boxShadow: isSel ? '0 0 12px rgba(250,204,21,0.9)' : '0 2px 6px rgba(0,0,0,0.6)',
                  cursor: 'pointer',
                  padding: 0,
                }}
              />
            );
          })}

          {/* Active Country Sub-Site Clickable Pins on Nautical Chart */}
          {activeCountry.sites.map((s, idx) => {
            const coords = resolveWorldSiteCoords(activeCountry, s, idx);
            const loc = localizeWorldSite(activeCountry, s, idx, lang);
            const sp = projectToView(coords.lat, coords.lng);
            if (sp.x < -18 || sp.x > viewW + 18 || sp.y < -18 || sp.y > viewH + 18) return null;
            const isActiveSite = s.name === selectedSiteName;
            return (
              <button
                key={`subpin-${activeCountry.code}-${s.name}`}
                type="button"
                title={`${idx + 1}. ${loc.name} (${s.maxDepthM}m)`}
                onPointerDown={(ev) => ev.stopPropagation()}
                onClick={(ev) => {
                  ev.stopPropagation();
                  handleFocusSubSite(activeCountry, s, idx, 8);
                }}
                style={{
                  position: 'absolute',
                  left: sp.x,
                  top: sp.y,
                  transform: 'translate(-50%, -50%)',
                  minWidth: isActiveSite ? 22 : 18,
                  height: isActiveSite ? 22 : 18,
                  borderRadius: '50%',
                  border: isActiveSite ? '2px solid #fef08a' : '1.5px solid #e0f2fe',
                  background: isActiveSite ? '#f59e0b' : 'rgba(2, 132, 199, 0.92)',
                  color: '#fff',
                  fontSize: '0.62rem',
                  fontWeight: 800,
                  display: 'grid',
                  placeItems: 'center',
                  boxShadow: isActiveSite ? '0 0 14px rgba(250,204,21,0.95)' : '0 2px 6px rgba(0,0,0,0.6)',
                  cursor: 'pointer',
                  padding: 0,
                  zIndex: isActiveSite ? 5 : 3,
                }}
              >
                {idx + 1}
              </button>
            );
          })}

          {/* Dropped Sample Pin */}
          {pinPx.x >= -20 && pinPx.x <= viewW + 20 && pinPx.y >= -20 && pinPx.y <= viewH + 20 && (
            <div
              style={{
                position: 'absolute',
                left: pinPx.x,
                top: pinPx.y,
                transform: 'translate(-50%, -95%)',
                pointerEvents: 'none',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
              }}
            >
              <span
                style={{
                  padding: '2px 7px',
                  borderRadius: 6,
                  background: 'rgba(2, 16, 28, 0.9)',
                  border: '1px solid #facc15',
                  color: '#fef08a',
                  fontSize: '0.68rem',
                  fontWeight: 800,
                  whiteSpace: 'nowrap',
                  marginBottom: 2,
                }}
              >
                {pinLabel} · {bathyProfile.estimatedMaxDepthM}m
              </span>
              <Anchor size={20} color="#facc15" style={{ filter: 'drop-shadow(0 2px 4px #000)' }} />
            </div>
          )}

          {/* Zoom Controls */}
          <div style={{ position: 'absolute', right: 10, top: 10, display: 'flex', flexDirection: 'column', gap: 6 }}>
            <button
              type="button"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={() => setZoom((z) => Math.min(13, z + 1))}
              style={zoomBtnStyle}
              aria-label="Zoom in"
            >
              <Plus size={16} />
            </button>
            <button
              type="button"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={() => setZoom((z) => Math.max(2, z - 1))}
              style={zoomBtnStyle}
              aria-label="Zoom out"
            >
              <Minus size={16} />
            </button>
            <div
              style={{
                fontSize: '0.68rem',
                fontWeight: 800,
                textAlign: 'center',
                padding: '2px 4px',
                borderRadius: 6,
                background: 'rgba(2,16,28,0.85)',
                color: '#7dd3fc',
              }}
            >
              z{zoom}
            </div>
          </div>

          {/* Hint + External Map Deep-Links */}
          <div
            style={{
              position: 'absolute',
              left: 10,
              bottom: 8,
              right: 10,
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: 6,
              pointerEvents: 'none',
            }}
          >
            <span
              style={{
                padding: '3px 9px',
                borderRadius: 999,
                background: 'rgba(2, 16, 28, 0.84)',
                fontSize: '0.68rem',
                color: '#bae6fd',
                border: '1px solid rgba(56,189,248,0.35)',
              }}
            >
              {copy.tapHint}
            </span>
            <div style={{ display: 'flex', gap: 6, pointerEvents: 'auto' }}>
              <a
                href={externalLinks.googleMapsTerrainUrl}
                target="_blank"
                rel="noreferrer"
                onPointerDown={(e) => e.stopPropagation()}
                style={extLinkStyle}
              >
                <ExternalLink size={12} /> {copy.googleMapsBtn}
              </a>
              <a
                href={externalLinks.openSeaMapUrl}
                target="_blank"
                rel="noreferrer"
                onPointerDown={(e) => e.stopPropagation()}
                style={extLinkStyle}
              >
                <ExternalLink size={12} /> {copy.openSeaMapBtn}
              </a>
            </div>
          </div>
        </div>

        {/* Lower Split Body: Country List + Representative Photo + 2D Bathymetry Profiler + Sites */}
        <div
          style={{
            flex: 1,
            overflowY: 'auto',
            display: 'grid',
            gridTemplateColumns: 'minmax(170px, 230px) 1fr',
            minHeight: 220,
          }}
        >
          {/* Left: Region Filter & Country List */}
          <div
            style={{
              borderRight: '1px solid rgba(56, 189, 248, 0.16)',
              padding: 10,
              display: 'flex',
              flexDirection: 'column',
              gap: 6,
            }}
          >
            <div style={{ position: 'relative' }}>
              <Search size={13} color="#7dd3fc" style={{ position: 'absolute', left: 9, top: '50%', transform: 'translateY(-50%)' }} />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleSearchEnter();
                }}
                placeholder={copy.searchPlaceholder}
                style={{
                  width: '100%',
                  padding: '5px 8px 5px 27px',
                  borderRadius: 8,
                  border: '1px solid rgba(56,189,248,0.28)',
                  background: 'rgba(15, 23, 42, 0.78)',
                  color: '#f8fafc',
                  fontSize: '0.74rem',
                }}
              />
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
              {['all', 'Asia-Pacific', 'Americas', 'Europe & Atlantic', 'Red Sea & Africa'].map((rg) => (
                <button
                  key={rg}
                  type="button"
                  onClick={() => setRegionFilter(rg)}
                  style={chipStyle(regionFilter === rg)}
                >
                  {rg === 'all' ? copy.allRegions : (copy.regionLabels[rg] ?? rg)}
                </button>
              ))}
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 3, maxHeight: 260, overflowY: 'auto' }}>
              {filteredCountries.map((c) => {
                const active = c.code === activeCountry.code;
                return (
                  <button
                    key={c.code}
                    type="button"
                    onClick={() => handleSelectCountry(c)}
                    style={{
                      textAlign: 'left',
                      padding: '6px 9px',
                      borderRadius: 9,
                      border: active ? '1px solid #38bdf8' : '1px solid transparent',
                      background: active ? 'rgba(2, 132, 199, 0.35)' : 'transparent',
                      color: active ? '#fff' : '#cbd5e1',
                      fontSize: '0.78rem',
                      fontWeight: active ? 800 : 500,
                      cursor: 'pointer',
                      display: 'flex',
                      justifyContent: 'space-between',
                    }}
                  >
                    <span>{getCountryLabel(c, lang)}</span>
                    <span style={{ fontSize: '0.68rem', color: '#7dd3fc' }}>{c.sites.length}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right: 2D Bathymetry Profiler + Country Photo + Saved Spots + Dive Site Cards */}
          <div style={{ padding: 12, display: 'flex', flexDirection: 'column', gap: 10 }}>
            {/* Top Grid: 16:9 Hero Photo + 2D Bathymetry Cross-Section Profiler */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 10 }}>
              {/* 16:9 Representative Photo Card */}
              <div
                style={{
                  position: 'relative',
                  borderRadius: 12,
                  overflow: 'hidden',
                  border: '1px solid rgba(56, 189, 248, 0.3)',
                  background: '#082f49',
                  aspectRatio: '16 / 9',
                }}
              >
                <img
                  src={photoSrc ?? heroPhoto.photoUrl}
                  alt={activeSiteLoc?.name ?? heroPhoto.caption}
                  onError={() => setPhotoSrc(heroPhoto.fallbackUrl)}
                  style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                />
                <div
                  style={{
                    position: 'absolute',
                    inset: 'auto 0 0 0',
                    padding: '14px 10px 7px',
                    background: 'linear-gradient(180deg, transparent 0%, rgba(2,10,22,0.88) 100%)',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'flex-end',
                    gap: 6,
                  }}
                >
                  <div>
                    <div style={{ fontSize: '0.86rem', fontWeight: 800, color: '#fff' }}>
                      {getCountryLabel(activeCountry, lang)} {lang === 'en' || lang === 'fr' ? '' : `(${activeCountry.countryEn})`}
                    </div>
                    <div style={{ fontSize: '0.68rem', color: '#bae6fd' }}>{activeSiteLoc?.name ?? heroPhoto.caption}</div>
                  </div>
                </div>
              </div>

              {/* 2D Bathymetry Depth Cross-Section Profiler */}
              <div
                style={{
                  padding: 10,
                  borderRadius: 12,
                  background: 'rgba(15, 23, 42, 0.78)',
                  border: '1px solid rgba(56, 189, 248, 0.3)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 6,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.74rem', fontWeight: 700, color: '#7dd3fc', gap: 6, flexWrap: 'wrap' }}>
                  <span>📊 {copy.profilerTitle}</span>
                  <span>
                    {bathyProfile.minReefDepthM}–{bathyProfile.estimatedMaxDepthM}m · {bathyProfile.slopeDegrees}°
                  </span>
                </div>
                <div style={{ fontSize: '0.67rem', color: '#94a3b8', marginTop: -2 }}>
                  {bathyProfile.profileSourceLabel}
                </div>
                <svg viewBox={`0 0 ${profW} ${profH}`} style={{ width: '100%', height: 96, borderRadius: 8, background: '#031526' }}>
                  {[
                    { d: 0, label: '0m', color: '#bae6fd' },
                    { d: 5, label: '5m Stop', color: '#34d399' },
                    { d: 18, label: '18m OW', color: '#38bdf8' },
                    { d: 30, label: '30m AOW', color: '#fbbf24' },
                    { d: 40, label: '40m Rec', color: '#f87171' },
                  ].map((ln) => (
                    <g key={ln.d}>
                      <line
                        x1="18"
                        y1={depthY(ln.d)}
                        x2={profW - 18}
                        y2={depthY(ln.d)}
                        stroke={ln.color}
                        strokeDasharray="4 4"
                        strokeWidth="0.9"
                        opacity="0.55"
                      />
                      <text x="20" y={depthY(ln.d) - 2} fill={ln.color} fontSize="8" fontWeight="700">
                        {ln.label}
                      </text>
                    </g>
                  ))}
                  <polygon points={profFill} fill="rgba(14,165,233,0.28)" />
                  <polyline points={profLine} fill="none" stroke="#38bdf8" strokeWidth="2.4" strokeLinejoin="round" />
                  {profPoints.map((pt, idx) => (
                    <circle key={idx} cx={pt.x} cy={pt.y} r="2.2" fill="#fde047" />
                  ))}
                </svg>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    onClick={handleGenerateAndDive}
                    style={{
                      flex: 1,
                      padding: '6px 10px',
                      borderRadius: 9,
                      border: 'none',
                      background: 'linear-gradient(90deg, #0284c7, #0ea5e9)',
                      color: '#fff',
                      fontSize: '0.76rem',
                      fontWeight: 800,
                      cursor: 'pointer',
                    }}
                  >
                    {copy.diveHereBtn}
                  </button>
                  <button
                    type="button"
                    onClick={handleSaveCurrentSpot}
                    style={{
                      padding: '6px 10px',
                      borderRadius: 9,
                      border: '1px solid rgba(250,204,21,0.55)',
                      background: 'rgba(113,63,18,0.45)',
                      color: '#fef08a',
                      fontSize: '0.74rem',
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    <Star size={12} style={{ verticalAlign: 'middle', marginRight: 3 }} />
                    {copy.saveSpotBtn}
                  </button>
                </div>
              </div>
            </div>

            {/* Saved Custom Chart Spots */}
            {savedSpots.length > 0 && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                <div style={{ fontSize: '0.74rem', fontWeight: 700, color: '#fde047' }}>
                  ⭐ {copy.savedTitle} ({savedSpots.length})
                </div>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  {savedSpots.map((sp) => (
                    <div
                      key={sp.id}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 6,
                        padding: '4px 8px',
                        borderRadius: 999,
                        background: 'rgba(15, 23, 42, 0.8)',
                        border: '1px solid rgba(250, 204, 21, 0.35)',
                        fontSize: '0.72rem',
                      }}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          if (onSelectDiveSite) onSelectDiveSite(sp);
                          else if (sp.longitude !== undefined) focusCoords(sp.latitude, sp.longitude, sp.name, 10);
                        }}
                        style={{ background: 'none', border: 'none', color: '#fef08a', cursor: 'pointer', fontWeight: 700, padding: 0 }}
                      >
                        {sp.name} ({sp.maxDepthM}m)
                      </button>
                      <button
                        type="button"
                        onClick={() => setSavedSpots(deleteSavedChartSite(sp.id))}
                        style={{ background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer', padding: 0, display: 'flex' }}
                        aria-label="Delete saved spot"
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Active Country Dive Sites */}
            <div style={{ display: 'grid', gap: 8 }}>
              {activeCountry.sites.map((s, idx) => {
                const coords = resolveWorldSiteCoords(activeCountry, s, idx);
                const loc = localizeWorldSite(activeCountry, s, idx, lang);
                const isSelectedSite = s.name === selectedSiteName;
                const hasBuiltIn = Boolean(s.builtInSiteId && DIVE_SITES.some((ds) => ds.id === s.builtInSiteId));
                return (
                  <div
                    key={s.name}
                    onClick={() => handleFocusSubSite(activeCountry, s, idx, 8)}
                    style={{
                      padding: 10,
                      borderRadius: 11,
                      background: isSelectedSite ? 'rgba(2, 132, 199, 0.28)' : 'rgba(15, 23, 42, 0.72)',
                      border: isSelectedSite ? '1.5px solid #facc15' : '1px solid rgba(56, 189, 248, 0.22)',
                      cursor: 'pointer',
                      transition: 'border-color 0.15s ease, background 0.15s ease',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 6 }}>
                      <strong style={{ color: '#f8fafc', fontSize: '0.88rem', display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                        <span
                          style={{
                            width: 18,
                            height: 18,
                            borderRadius: '50%',
                            background: isSelectedSite ? '#f59e0b' : 'rgba(14,165,233,0.45)',
                            color: '#fff',
                            fontSize: '0.68rem',
                            display: 'inline-grid',
                            placeItems: 'center',
                          }}
                        >
                          {idx + 1}
                        </span>
                        <MapPin size={14} color={isSelectedSite ? '#fef08a' : '#facc15'} /> {loc.name}
                        {hasBuiltIn && (
                          <span style={{ padding: '1px 6px', borderRadius: 999, background: 'rgba(16,185,129,0.28)', color: '#6ee7b7', fontSize: '0.64rem', fontWeight: 700 }}>
                            {copy.builtInBadge}
                          </span>
                        )}
                        {isSelectedSite && (
                          <span style={{ padding: '1px 6px', borderRadius: 999, background: 'rgba(250,204,21,0.22)', color: '#fef08a', fontSize: '0.64rem', fontWeight: 700 }}>
                            {copy.selectedBadge}
                          </span>
                        )}
                      </strong>
                      <div style={{ display: 'flex', gap: 5, fontSize: '0.7rem' }}>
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
                    <div style={{ fontSize: '0.74rem', color: '#7dd3fc', marginTop: 3 }}>
                      📍 {loc.region} ({coords.lat.toFixed(3)}°, {coords.lng.toFixed(3)}°) · {copy.seasonPrefix}{loc.bestSeason}
                    </div>
                    <p style={{ margin: '5px 0 7px', fontSize: '0.78rem', color: '#cbd5e1', lineHeight: 1.4 }}>
                      {loc.info}
                    </p>
                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                      <button
                        type="button"
                        onClick={(ev) => {
                          ev.stopPropagation();
                          handleFocusSubSite(activeCountry, s, idx, 9);
                        }}
                        style={{
                          padding: '5px 10px',
                          borderRadius: 8,
                          border: '1px solid rgba(56,189,248,0.45)',
                          background: 'rgba(2, 132, 199, 0.28)',
                          color: '#e0f2fe',
                          fontSize: '0.73rem',
                          fontWeight: 700,
                          cursor: 'pointer',
                        }}
                      >
                        {copy.locateSiteBtn}
                      </button>
                      <button
                        type="button"
                        onClick={(ev) => {
                          ev.stopPropagation();
                          handleDiveWorldSite(activeCountry, s, idx);
                        }}
                        style={{
                          padding: '5px 12px',
                          borderRadius: 8,
                          border: 'none',
                          background: 'linear-gradient(90deg, #0284c7, #0ea5e9)',
                          color: '#fff',
                          fontSize: '0.73rem',
                          fontWeight: 800,
                          cursor: 'pointer',
                        }}
                      >
                        {copy.diveThisSiteBtn}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

const chipStyle = (active: boolean): React.CSSProperties => ({
  padding: '4px 9px',
  borderRadius: 999,
  border: active ? '1px solid #38bdf8' : '1px solid rgba(148,163,184,0.28)',
  background: active ? 'rgba(2, 132, 199, 0.5)' : 'rgba(15, 23, 42, 0.72)',
  color: active ? '#f0f9ff' : '#cbd5e1',
  fontSize: '0.7rem',
  fontWeight: 700,
  cursor: 'pointer',
});

const zoomBtnStyle: React.CSSProperties = {
  width: 30,
  height: 30,
  borderRadius: 8,
  border: '1px solid rgba(56,189,248,0.45)',
  background: 'rgba(2, 16, 28, 0.88)',
  color: '#f0f9ff',
  display: 'grid',
  placeItems: 'center',
  cursor: 'pointer',
};

const extLinkStyle: React.CSSProperties = {
  display: 'inline-flex',
  alignItems: 'center',
  gap: 4,
  padding: '3px 8px',
  borderRadius: 999,
  background: 'rgba(2, 16, 28, 0.88)',
  border: '1px solid rgba(56,189,248,0.45)',
  color: '#bae6fd',
  fontSize: '0.68rem',
  fontWeight: 700,
  textDecoration: 'none',
};
