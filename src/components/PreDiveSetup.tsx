import React, { useEffect, useState } from 'react';
import {
  Anchor,
  Calendar,
  CloudSun,
  Compass,
  Droplets,
  Eye,
  Gauge,
  Globe,
  MapPin,
  Moon,
  Play,
  Scale,
  Thermometer,
  Trophy,
  User,
  Users,
  Video,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  CERT_MAX_DEPTH_M,
  CertificationLevel,
  CurrentPatternType,
  CurrentStrengthLevel,
  CustomMapConfig,
  DivePlanConfig,
  DiverProfile,
  DiverRole,
  DiveSite,
  GameMode,
  GearConfig,
  Gender,
  LeaderboardEntry,
  SessionNitrogenState,
  UiFontMode,
  WeatherType,
} from '../types/dive';
import { CYLINDERS, EXPOSURE_SUITS } from '../data/gear';
import { DIVE_SITES } from '../data/diveSites';
import {
  computeCurrentResidualNitrogenMin,
  computePressureGroup,
  estimateDiverBodyBuoyancyKg,
  estimateRecommendedBallastKg,
} from '../engine/buoyancyPhysics';
import {
  computeCurrentSpeedMs,
  computeLightingState,
  computeWaterTemperatureC,
  formatDirectionLabel,
  generateSiteMarineLife,
} from '../engine/environmentEngine';
import { DiveLogEntry, computeLogbookStats, exportDiveLogCsv, exportDiveLogJson } from '../engine/diveLogbook';
import { UnitSystem } from '../engine/diveUnits';
import {
  FirebaseRoomConfig,
  MultiplayerSnapshot,
  generateRoomCode,
} from '../engine/multiplayerRoom';
import {
  GEAR_SHOP_CATALOG,
  LENS_CATALOG,
  LOADOUT_PRESETS,
  PlayerProgression,
  computeGearBonuses,
} from '../engine/progressionStore';
import { AdminPhysicsOverrides, DEFAULT_ADMIN_PHYSICS } from '../engine/buoyancyPhysics';
import { EncyclopediaModal } from './EncyclopediaModal';
import { WorldDiveMapModal } from './WorldDiveMapModal';
import { AdminPanelModal, recordUserEmailActivity } from './AdminPanelModal';
import { LANGUAGE_LABELS, LanguageCode, Translations, formatSpeciesDisplayName, generateRandomFunnyName, getExtraUi } from '../i18n/translations';
import { getLocalizedSiteInfo } from '../i18n/siteTranslations';

interface PreDiveSetupProps {
  lang: LanguageCode;
  t: Translations;
  profile: DiverProfile;
  gear: GearConfig;
  site: DiveSite;
  plan: DivePlanConfig;
  leaderboard: LeaderboardEntry[];
  gasUrl: string;
  gasSyncing: boolean;
  uiFontMode: UiFontMode;
  unitSystem?: UnitSystem;
  onToggleUnitSystem?: () => void;
  customMap: CustomMapConfig;
  isMuted: boolean;
  enableEntryCutscene: boolean;
  sessionNitrogen: SessionNitrogenState;
  logbook: DiveLogEntry[];
  multiplayer: MultiplayerSnapshot;
  firebaseConfig: FirebaseRoomConfig;
  onJoinRoom: (roomCode: string, cfg: FirebaseRoomConfig) => void;
  onLeaveRoom: () => void;
  onChangeLang: (lang: LanguageCode) => void;
  onChangeProfile: (next: DiverProfile) => void;
  onChangeGear: (next: GearConfig) => void;
  onChangeSite: (next: DiveSite) => void;
  onChangePlan: (next: DivePlanConfig) => void;
  onChangeGasUrl: (url: string) => void;
  onChangeUiFontMode: (mode: UiFontMode) => void;
  onChangeCustomMap: (next: CustomMapConfig) => void;
  onToggleMute: () => void;
  onChangeEnableEntryCutscene: (enabled: boolean) => void;
  onRefreshLeaderboard: () => void;
  onOpenTutorial: () => void;
  onStartDive: () => void;
  progression?: PlayerProgression;
  onUpdateProgression?: (next: PlayerProgression) => void;
  batterySaver?: boolean;
  onToggleBatterySaver?: () => void;
  colorblindMode?: boolean;
  onToggleColorblindMode?: () => void;
  useJoystick?: boolean;
  onToggleJoystick?: () => void;
  onCheckUpdate?: () => void;
  checkingUpdate?: boolean;
  adminPhysics?: AdminPhysicsOverrides;
  onChangeAdminPhysics?: (next: AdminPhysicsOverrides) => void;
  extraSites?: DiveSite[];
  onAddGeneratedSite?: (site: DiveSite) => void;
  onDeleteGeneratedSite?: (siteId: string) => void;
  globalDiveCount?: number;
}

export const PreDiveSetup: React.FC<PreDiveSetupProps> = ({
  lang,
  t,
  profile,
  gear,
  site,
  plan,
  leaderboard,
  gasUrl,
  gasSyncing,
  uiFontMode,
  unitSystem = 'metric',
  onToggleUnitSystem,
  customMap,
  isMuted,
  enableEntryCutscene,
  sessionNitrogen,
  logbook,
  multiplayer,
  firebaseConfig,
  onJoinRoom,
  onLeaveRoom,
  onChangeLang,
  onChangeProfile,
  onChangeGear,
  onChangeSite,
  onChangePlan,
  onChangeGasUrl,
  onChangeUiFontMode,
  onChangeCustomMap,
  onToggleMute,
  onChangeEnableEntryCutscene,
  onRefreshLeaderboard,
  onOpenTutorial,
  onStartDive,
  progression,
  onUpdateProgression,
  batterySaver = false,
  onToggleBatterySaver,
  colorblindMode = false,
  onToggleColorblindMode,
  useJoystick = false,
  onToggleJoystick,
  onCheckUpdate,
  checkingUpdate = false,
  adminPhysics = DEFAULT_ADMIN_PHYSICS,
  onChangeAdminPhysics,
  extraSites = [],
  onAddGeneratedSite,
  onDeleteGeneratedSite,
  globalDiveCount = 0,
}) => {
  const ex = getExtraUi(lang);
  const [logbookOpen, setLogbookOpen] = useState(false);
  const [logSearch, setLogSearch] = useState('');
  const [shopToast, setShopToast] = useState('');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [shopCategory, setShopCategory] = useState<string>('全部');
  const [encyclopediaOpen, setEncyclopediaOpen] = useState(false);
  const [worldMapOpen, setWorldMapOpen] = useState(false);
  const [adminOpen, setAdminOpen] = useState(false);
  const [emailInput, setEmailInput] = useState('');
  const [emailSentMsg, setEmailSentMsg] = useState('');
  const [roomInput, setRoomInput] = useState(multiplayer.roomCode || '');
  const [fbCfg, setFbCfg] = useState<FirebaseRoomConfig>(firebaseConfig);
  const [showFbCfg, setShowFbCfg] = useState(false);
  const [showAdvanced, setShowAdvanced] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth > 780 : true
  );
  const [bwrafChecks, setBwrafChecks] = useState<boolean[]>([false, false, false, false, false]);
  const allBwrafOk = bwrafChecks.every(Boolean);
  const [gasCalcOpen, setGasCalcOpen] = useState(false);
  const [gasFo2Pct, setGasFo2Pct] = useState<number>(32);
  const [gasPo2Limit, setGasPo2Limit] = useState<1.4 | 1.6>(1.4);
  const [siteFilter, setSiteFilter] = useState<'all' | 'fav' | 'tropical' | 'cold' | 'wreck'>('all');
  const [favoriteSiteIds, setFavoriteSiteIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem('polarbeardiving_fav_sites_v1');
      return raw ? (JSON.parse(raw) as string[]) : [];
    } catch {
      return [];
    }
  });
  const toggleFavoriteSite = (siteId: string) => {
    setFavoriteSiteIds((prev) => {
      const next = prev.includes(siteId)
        ? prev.filter((id) => id !== siteId)
        : [...prev, siteId];
      try {
        localStorage.setItem('polarbeardiving_fav_sites_v1', JSON.stringify(next));
      } catch {
        // ignore storage quota errors
      }
      return next;
    });
  };
  const allAvailableSites = [...extraSites, ...DIVE_SITES];
  const filteredSites = allAvailableSites.filter((s) => {
    if (siteFilter === 'fav') return favoriteSiteIds.includes(s.id);
    if (siteFilter === 'tropical') return s.climate === 'tropical';
    if (siteFilter === 'cold') return s.climate === 'subpolar' || s.climate === 'temperate' || Boolean(s.isFreshwater);
    if (siteFilter === 'wreck') return s.topography === 'shipwreck' || s.topography === 'steep-wall';
    return true;
  });
  const displaySites = filteredSites.length > 0 ? filteredSites : allAvailableSites;
  const [nowMs, setNowMs] = useState(() => Date.now());
  useEffect(() => {
    if (sessionNitrogen.diveCount === 0) return;
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [sessionNitrogen.diveCount]);

  const currentResidualMin = computeCurrentResidualNitrogenMin(sessionNitrogen, nowMs);
  const currentPg = computePressureGroup(currentResidualMin);
  const surfaceSec =
    sessionNitrogen.lastDiveEndMs !== null
      ? Math.max(0, Math.floor((nowMs - sessionNitrogen.lastDiveEndMs) / 1000))
      : 0;
  const surfaceTimerStr = `${String(Math.floor(surfaceSec / 60)).padStart(2, '0')}:${String(surfaceSec % 60).padStart(2, '0')}`;
  const month = Math.max(1, Math.min(12, Number(plan.diveDate.split('-')[1]) || 7));
  const recommendedBallast = estimateRecommendedBallastKg(profile, gear);
  const bodyBuoyancy = estimateDiverBodyBuoyancyKg(profile);
  const surfaceTemp = computeWaterTemperatureC(site, month, 1);
  const deepTemp = computeWaterTemperatureC(site, month, site.maxDepthM * 0.85);
  const currentSpeed = computeCurrentSpeedMs(site, month);
  const currentDir = formatDirectionLabel(site.currentDirectionDeg);
  const lightingPreview = computeLightingState(site, 5, plan.diveTime, plan.weather);

  const selectedSuit = EXPOSURE_SUITS[gear.suitId];
  const thermalWarning =
    deepTemp < selectedSuit.recommendedTempC[0] - 2 ? t.chillyWarning : null;

  return (
    <div className="setup-screen">
      <header className="setup-header">
        <div className="header-top-row">
          <div className="brand-badge" style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
            <img
              src="./icons/icon-192.png"
              alt="PolarBearDiving"
              style={{ width: 24, height: 24, borderRadius: 6, objectFit: 'cover' }}
            />
            <span>PolarBearDiving</span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
            <button
              type="button"
              className={`chip-btn ${uiFontMode === 'young' ? 'active' : ''}`}
              onClick={() => onChangeUiFontMode('young')}
              style={{ display: 'inline-flex', alignItems: 'center', gap: 4, padding: '6px 10px' }}
            >
              <Eye size={14} />
              <span>{t.ui.fontYoung}</span>
            </button>
            <button
              type="button"
              className={`chip-btn ${uiFontMode === 'presbyopia' ? 'active' : ''}`}
              onClick={() => onChangeUiFontMode('presbyopia')}
              style={{ display: 'inline-flex', alignItems: 'center', gap: 4, padding: '6px 10px' }}
            >
              <Eye size={16} />
              <span>{t.ui.fontPresbyopia}</span>
            </button>
            {onToggleUnitSystem && (
              <button
                type="button"
                className={`chip-btn ${unitSystem === 'imperial' ? 'active' : ''}`}
                onClick={onToggleUnitSystem}
                title={ex.unitToggleTitle}
                style={{ display: 'inline-flex', alignItems: 'center', gap: 4, padding: '6px 10px' }}
              >
                <span>📏 {unitSystem === 'imperial' ? 'ft/psi' : 'm/bar'}</span>
              </button>
            )}
            <button
              type="button"
              className="chip-btn"
              onClick={onToggleMute}
              title={t.ui.musicOn}
              style={{ display: 'inline-flex', alignItems: 'center', gap: 4, padding: '6px 10px' }}
            >
              {isMuted ? <VolumeX size={15} /> : <Volume2 size={15} />}
              <span>{isMuted ? t.ui.musicOff : t.ui.musicOn}</span>
            </button>
            <div className="lang-switcher">
              <Globe size={15} />
              <select
                value={lang}
                onChange={(e) => onChangeLang(e.target.value as LanguageCode)}
                aria-label="Language"
              >
                {(Object.keys(LANGUAGE_LABELS) as LanguageCode[]).map((code) => (
                  <option key={code} value={code}>
                    {LANGUAGE_LABELS[code]}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        <h1 style={{ fontSize: 'clamp(1.75rem, 3.2vw, 2.45rem)', letterSpacing: '0.03em' }}>PolarBearDiving</h1>
        <p className="setup-subtitle" style={{ fontSize: '1.02rem' }}>{t.appSubtitle}</p>
        <div style={{ marginTop: 8, display: 'flex', justifyContent: 'center', gap: 8, flexWrap: 'wrap' }}>
          <span
            className="chip-btn"
            style={{
              padding: '5px 12px',
              fontSize: '0.82rem',
              background: 'rgba(14, 116, 144, 0.35)',
              borderColor: 'rgba(56, 189, 248, 0.45)',
              color: '#bae6fd',
              cursor: 'default',
            }}
          >
            {ex.totalDivesLabel}{globalDiveCount + logbook.length}
          </span>
          <span
            className="chip-btn"
            style={{
              padding: '5px 12px',
              fontSize: '0.82rem',
              background: 'rgba(6, 78, 59, 0.42)',
              borderColor: 'rgba(52, 211, 153, 0.45)',
              color: '#a7f3d0',
              cursor: 'default',
            }}
          >
            {ex.offlineReadyLabel}
          </span>
        </div>
        {/* Redesigned Primary Exploration & Prep Hub (4 Core Actions, Unified Shop + Coins) */}
        <div
          style={{
            marginTop: 12,
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
            gap: 8,
            maxWidth: 760,
            marginLeft: 'auto',
            marginRight: 'auto',
          }}
        >
          <button
            type="button"
            className="chip-btn active"
            onClick={() => setSettingsOpen(true)}
            style={{
              padding: '10px 14px',
              fontSize: '0.88rem',
              fontWeight: 800,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 6,
            }}
          >
            <span>🛒 {ex.gearSettingsBtn.replace(/^⚙️\s*/, '')}</span>
            {progression && (
              <span
                style={{
                  padding: '2px 7px',
                  borderRadius: 999,
                  background: 'rgba(250, 204, 21, 0.22)',
                  border: '1px solid rgba(250, 204, 21, 0.55)',
                  color: '#fef08a',
                  fontSize: '0.76rem',
                }}
              >
                🪙 {progression.diveCoins}
              </span>
            )}
          </button>
          <button
            type="button"
            className="chip-btn"
            onClick={() => setLogbookOpen(true)}
            style={{ padding: '10px 14px', fontSize: '0.88rem', fontWeight: 700 }}
          >
            {t.ui.logbookBtn} ({logbook.length})
          </button>
          <button
            type="button"
            className="chip-btn"
            onClick={() => setEncyclopediaOpen(true)}
            style={{ padding: '10px 14px', fontSize: '0.88rem', fontWeight: 700 }}
          >
            {getExtraUi(lang).encyclopediaBtnShort}
          </button>
          <button
            type="button"
            className="chip-btn"
            onClick={() => setWorldMapOpen(true)}
            style={{ padding: '10px 14px', fontSize: '0.88rem', fontWeight: 700 }}
          >
            {getExtraUi(lang).worldMapBtnShort}
          </button>
        </div>

        {/* Compact Secondary Utility Strip */}
        <div style={{ marginTop: 8, display: 'flex', justifyContent: 'center', gap: 6, flexWrap: 'wrap' }}>
          <button
            type="button"
            className={`chip-btn ${showAdvanced ? 'active' : ''}`}
            onClick={() => setShowAdvanced((v) => !v)}
            style={{ padding: '6px 12px', fontSize: '0.8rem', fontWeight: 700 }}
          >
            {showAdvanced ? t.ui.collapseAdv : t.ui.expandAdv}
          </button>
          <button
            type="button"
            className="chip-btn"
            onClick={onOpenTutorial}
            style={{ padding: '6px 12px', fontSize: '0.8rem', fontWeight: 700 }}
          >
            {t.ui.tutBtn}
          </button>
          {onCheckUpdate && (
            <button
              type="button"
              className="chip-btn"
              disabled={checkingUpdate}
              onClick={onCheckUpdate}
              style={{ padding: '6px 12px', fontSize: '0.8rem', fontWeight: 700 }}
            >
              {checkingUpdate ? ex.checkingUpdate : ex.checkUpdateBtn}
            </button>
          )}
          <button
            type="button"
            className="chip-btn"
            onClick={() => setAdminOpen(true)}
            style={{ padding: '6px 10px', fontSize: '0.78rem', opacity: 0.78 }}
          >
            {ex.adminBtn}
          </button>
        </div>
      </header>

      {sessionNitrogen.diveCount > 0 && (
        <div
          style={{
            margin: '0 auto 12px',
            maxWidth: 1120,
            padding: '10px 14px',
            borderRadius: 14,
            background: 'rgba(14, 116, 144, 0.24)',
            border: '1px solid rgba(56, 189, 248, 0.45)',
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 10,
            fontSize: '0.88rem',
          }}
        >
          <div>
            <strong style={{ color: '#7dd3fc' }}>
              {ex.nitrogenTitle} ({sessionNitrogen.diveCount})
            </strong>
            <span style={{ color: '#cbd5e1', marginLeft: 8 }}>
              {ex.recSurfaceRest}<strong style={{ color: '#fde047' }}>{sessionNitrogen.recommendedSitMin} min</strong>
            </span>
          </div>
          <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap', color: '#e2e8f0' }}>
            <span>
              {ex.restedLabel}<strong>{surfaceTimerStr}</strong>
            </span>
            <span>
              {ex.residualBody}<strong style={{ color: '#38bdf8' }}>{currentResidualMin.toFixed(1)} min</strong> ({currentPg})
            </span>
          </div>
        </div>
      )}

        <div style={{ margin: '0 auto 12px', maxWidth: 1120, display: 'flex', gap: 6, flexWrap: 'wrap', justifyContent: 'center' }}>
          {LOADOUT_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              className="chip-btn"
              style={{ fontSize: '0.8rem', padding: '5px 11px' }}
              onClick={() =>
                onChangeGear({
                  suitId: preset.suitId,
                  cylinderId: preset.cylinderId,
                  ballastWeightKg: preset.ballastKg,
                })
              }
            >
              {preset.id === 'tropical'
                ? t.ui.presetTropical
                : preset.id === 'drift'
                  ? t.ui.presetDrift
                  : t.ui.presetCold}
            </button>
          ))}
        </div>

      {settingsOpen && (
        <div className="modal-backdrop" style={{ zIndex: 90 }} onClick={() => setSettingsOpen(false)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 520, maxHeight: '84vh', overflowY: 'auto' }}>
            <div className="modal-header">
              <h3 style={{ margin: 0 }}>{ex.settingsTitle}</h3>
              <button type="button" className="icon-close" onClick={() => setSettingsOpen(false)}>✕</button>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                {onToggleJoystick && (
                  <button type="button" className={`chip-btn ${useJoystick ? 'active' : ''}`} onClick={onToggleJoystick}>
                    🕹️ {useJoystick ? ex.joystickOn : ex.joystickOff}
                  </button>
                )}
                {onToggleColorblindMode && (
                  <button type="button" className={`chip-btn ${colorblindMode ? 'active' : ''}`} onClick={onToggleColorblindMode}>
                    👁️ {colorblindMode ? ex.colorblindOn : ex.colorblindOff}
                  </button>
                )}
                {onToggleBatterySaver && (
                  <button type="button" className={`chip-btn ${batterySaver ? 'active' : ''}`} onClick={onToggleBatterySaver}>
                    🔋 {batterySaver ? ex.batteryOn : ex.batteryOff}
                  </button>
                )}
              </div>

              {progression && onUpdateProgression && (
                <>
                  <div style={{ fontSize: '0.86rem', fontWeight: 700, color: '#7dd3fc', marginTop: 4 }}>
                    {ex.lensShopTitle} (🪙 {progression.diveCoins})
                  </div>
                  {LENS_CATALOG.map((lens) => {
                    const owned = progression.unlockedLenses.includes(lens.id);
                    const equipped = progression.equippedLens === lens.id;
                    const lensI18n: Record<string, Partial<Record<LanguageCode, { name: string; desc: string }>>> = {
                      standard: {
                        'zh-CN': { name: '标准水下镜头', desc: '均衡对焦与标准得分' },
                        ja: { name: '標準水中レンズ', desc: 'バランス重視のフォーカス＆標準スコア' },
                        en: { name: 'Standard UW Lens', desc: 'Balanced focus & standard photo scoring' },
                        fr: { name: 'Objectif Standard', desc: 'Mise au point équilibrée & score standard' },
                      },
                      macro: {
                        'zh-CN': { name: '微距镜 (+50% 稀有小生物)', desc: '近距海蛞蝓/小丑鱼 +50% 分' },
                        ja: { name: 'マクロレンズ (+50% 小型生物)', desc: 'ウミウシ・クマノミ接写 +50% スコア' },
                        en: { name: 'Macro Lens (+50% Small Life)', desc: '+50% pts for nudibranchs & clownfish' },
                        fr: { name: 'Objectif Macro (+50% Petite Faune)', desc: '+50% pts pour nudibranches & poissons-clowns' },
                      },
                      wide: {
                        'zh-CN': { name: '广角镜 (+40% 大物/鱼群)', desc: '鲨鱼/海龟/鱼球距离容许更广' },
                        ja: { name: 'ワイドレンズ (+40% 大物・魚群)', desc: 'サメ・ウミガメ・魚群の撮影範囲拡大' },
                        en: { name: 'Wide-Angle Lens (+40% Pelagics)', desc: 'Wider framing range for sharks, turtles & schools' },
                        fr: { name: 'Grand-Angle (+40% Pélagiques)', desc: 'Cadrage élargi pour requins, tortues & bancs' },
                      },
                      'dual-strobe': {
                        'zh-CN': { name: '双外接闪灯 (抗浊水)', desc: '低能见度无需开手电筒也能补光' },
                        ja: { name: 'デュアルストロボ (濁り対策)', desc: '低透明度でもライトなしで鮮やかに照射' },
                        en: { name: 'Dual Strobe Rig (Low-Vis)', desc: 'Full flash fill in murky water without torch' },
                        fr: { name: 'Double Flash (Eau Trouble)', desc: 'Éclairage puissant sans lampe en faible visibilité' },
                      },
                    };
                    const lLoc = lensI18n[lens.id]?.[lang];
                    const lensImgMap: Record<string, string> = {
                      standard: 'lens_standard.jpg',
                      macro: 'lens_macro.jpg',
                      wide: 'lens_wide.jpg',
                      'dual-strobe': 'lens_strobe.jpg',
                    };
                    const lensImgSrc = `${import.meta.env.BASE_URL || './'}images/shop/${lensImgMap[lens.id] || 'lens_standard.jpg'}`;
                    return (
                      <div key={lens.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, padding: '7px 10px', borderRadius: 10, background: 'rgba(15,23,42,0.7)', border: '1px solid rgba(148,163,184,0.25)' }}>
                        <img
                          src={lensImgSrc}
                          alt={lLoc?.name ?? lens.name}
                          loading="lazy"
                          style={{ width: 64, height: 48, borderRadius: 8, objectFit: 'cover', flexShrink: 0, border: '1px solid rgba(56,189,248,0.35)', background: '#041423' }}
                        />
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ fontWeight: 700, fontSize: '0.84rem' }}>{lLoc?.name ?? lens.name}</div>
                          <div style={{ fontSize: '0.74rem', color: '#94a3b8' }}>{lLoc?.desc ?? lens.bonusDesc}</div>
                        </div>
                        <button
                          type="button"
                          className={`chip-btn ${equipped ? 'active' : ''}`}
                          onClick={() => {
                            if (owned) {
                              onUpdateProgression({ ...progression, equippedLens: lens.id });
                            } else if (progression.diveCoins >= lens.cost) {
                              onUpdateProgression({
                                ...progression,
                                diveCoins: progression.diveCoins - lens.cost,
                                unlockedLenses: [...progression.unlockedLenses, lens.id],
                                equippedLens: lens.id,
                              });
                            }
                          }}
                        >
                          {equipped ? ex.equipped : owned ? ex.equip : `🪙 ${lens.cost} ${ex.unlock}`}
                        </button>
                      </div>
                    );
                  })}

                  <div style={{ fontSize: '0.88rem', fontWeight: 700, color: '#38bdf8', marginTop: 8 }}>
                    🤿 {lang === 'ja' ? `水中器材ショップ (${GEAR_SHOP_CATALOG.length} 点)` : lang === 'fr' ? `Boutique Équipement (${GEAR_SHOP_CATALOG.length} articles)` : lang === 'en' ? `Underwater Gear Shop (${GEAR_SHOP_CATALOG.length} Pro Items)` : lang === 'zh-CN' ? `水下装备商店 (${GEAR_SHOP_CATALOG.length} 项专业装备)` : `水下裝備商店 (${GEAR_SHOP_CATALOG.length} 項專業裝備)`}
                  </div>
                  {(() => {
                    const b = computeGearBonuses(progression);
                    const chips = [
                      { label: lang === 'en' ? 'Speed' : lang === 'fr' ? 'Vitesse' : lang === 'ja' ? '泳速' : '游速', val: `+${Math.round((b.speedMult - 1) * 100)}%`, col: '#38bdf8' },
                      { label: lang === 'en' ? 'Trim' : 'Trim', val: `+${Math.round((b.trimStabilityMult - 1) * 100)}%`, col: '#34d399' },
                      { label: lang === 'en' ? 'Air Save' : lang === 'fr' ? 'Air' : lang === 'ja' ? '省気' : '省氣', val: `-${Math.round((1 - b.sacMult) * 100)}%`, col: '#a78bfa' },
                      { label: 'NDL', val: `+${Math.round((b.ndlMult - 1) * 100)}%`, col: '#fbbf24' },
                      { label: lang === 'en' ? 'Anti-Fog' : lang === 'fr' ? 'Buée' : lang === 'ja' ? '防曇' : '防霧', val: `+${Math.round((1 - b.maskFogResistMult) * 100)}%`, col: '#22d3ee' },
                      { label: lang === 'en' ? 'Current' : lang === 'fr' ? 'Courant' : lang === 'ja' ? '抗流' : '抗流', val: `+${Math.round((1 - b.currentResistMult) * 100)}%`, col: '#f472b6' },
                      { label: lang === 'en' ? 'Warmth' : lang === 'fr' ? 'Froid' : lang === 'ja' ? '防寒' : '耐寒', val: `+${b.coldResistC}°C`, col: '#fb923c' },
                      { label: lang === 'en' ? 'Score' : lang === 'fr' ? 'Score' : lang === 'ja' ? '得点' : '得分', val: `+${Math.round((b.scoreMult - 1) * 100)}%`, col: '#fde047' },
                    ];
                    return (
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5, padding: '7px 9px', borderRadius: 10, background: 'rgba(8, 47, 73, 0.55)', border: '1px solid rgba(56, 189, 248, 0.35)' }}>
                        {chips.map((c) => (
                          <span key={c.label} style={{ fontSize: '0.69rem', fontWeight: 700, padding: '2px 7px', borderRadius: 999, background: 'rgba(2, 16, 28, 0.72)', color: c.col, border: `1px solid ${c.col}44` }}>
                            {c.label} {c.val}
                          </span>
                        ))}
                      </div>
                    );
                  })()}
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    {(['全部', '面鏡/防霧', '電腦錶', '蛙鞋', '防寒衣/乾衣', '照明/攝影', '安全/導航', '呼吸/配重'] as const).map((cat) => {
                      const catLabels: Record<string, Record<LanguageCode, string>> = {
                        '全部': { 'zh-TW': '全部', 'zh-CN': '全部', ja: 'すべて', en: 'All', fr: 'Tout' },
                        '面鏡/防霧': { 'zh-TW': '面鏡/防霧', 'zh-CN': '面镜/防雾', ja: 'マスク/防曇', en: 'Mask/Anti-Fog', fr: 'Masque/Buée' },
                        '電腦錶': { 'zh-TW': '電腦錶', 'zh-CN': '电脑表', ja: 'ダイブコン', en: 'Computers', fr: 'Ordinateurs' },
                        '蛙鞋': { 'zh-TW': '蛙鞋', 'zh-CN': '脚蹼', ja: 'フィン', en: 'Fins', fr: 'Palmes' },
                        '防寒衣/乾衣': { 'zh-TW': '防寒衣/乾衣', 'zh-CN': '湿衣/干衣', ja: 'スーツ', en: 'Suits', fr: 'Combinaisons' },
                        '照明/攝影': { 'zh-TW': '照明/攝影', 'zh-CN': '照明/摄影', ja: 'ライト/撮影', en: 'Lights/Photo', fr: 'Phares/Photo' },
                        '安全/導航': { 'zh-TW': '安全/導航', 'zh-CN': '安全/导航', ja: '安全/ナビ', en: 'Safety/Nav', fr: 'Sécurité/Nav' },
                        '呼吸/配重': { 'zh-TW': '呼吸/配重', 'zh-CN': '呼吸/配重', ja: 'レギュ/ウェイト', en: 'Reg/Weight', fr: 'Dét./Lest' },
                      };
                      return (
                      <button
                        key={cat}
                        type="button"
                        className={`chip-btn ${shopCategory === cat ? 'active' : ''}`}
                        style={{ fontSize: '0.74rem', padding: '4px 9px' }}
                        onClick={() => setShopCategory(cat)}
                      >
                        {catLabels[cat]?.[lang] ?? cat}
                      </button>
                      );
                    })}
                  </div>
                  {GEAR_SHOP_CATALOG.filter((it) => shopCategory === '全部' || it.category === shopCategory).map((item) => {
                    const owned = (progression.unlockedGear || []).includes(item.id);
                    const equipped = (progression.equippedGear || progression.unlockedGear || []).includes(item.id);
                    const catBadgeMap: Record<string, Record<LanguageCode, string>> = {
                      '面鏡/防霧': { 'zh-TW': '面鏡/防霧', 'zh-CN': '面镜/防雾', ja: 'マスク/防曇', en: 'Anti-Fog', fr: 'Anti-Buée' },
                      '電腦錶': { 'zh-TW': '電腦錶', 'zh-CN': '电脑表', ja: 'ダイブコン', en: 'Computer', fr: 'Ordinateur' },
                      '蛙鞋': { 'zh-TW': '蛙鞋', 'zh-CN': '脚蹼', ja: 'フィン', en: 'Fins', fr: 'Palmes' },
                      '防寒衣/乾衣': { 'zh-TW': '防寒衣/乾衣', 'zh-CN': '湿衣/干衣', ja: 'スーツ', en: 'Exposure', fr: 'Combinaison' },
                      '照明/攝影': { 'zh-TW': '照明/攝影', 'zh-CN': '照明/摄影', ja: 'ライト/撮影', en: 'Light/Photo', fr: 'Phare/Photo' },
                      '安全/導航': { 'zh-TW': '安全/導航', 'zh-CN': '安全/导航', ja: '安全/ナビ', en: 'Safety/Nav', fr: 'Sécurité/Nav' },
                      '呼吸/配重': { 'zh-TW': '呼吸/配重', 'zh-CN': '呼吸/配重', ja: 'レギュ/ウェイト', en: 'Reg/Weight', fr: 'Dét./Lest' },
                    };
                    const catBadge = catBadgeMap[item.category]?.[lang] ?? item.category;
                    const catImgMap: Record<string, string> = {
                      '面鏡/防霧': 'cat_mask.jpg',
                      '電腦錶': 'cat_computer.jpg',
                      '蛙鞋': 'cat_fins.jpg',
                      '防寒衣/乾衣': 'cat_suit.jpg',
                      '照明/攝影': 'cat_light.jpg',
                      '安全/導航': 'cat_safety.jpg',
                      '呼吸/配重': 'cat_regulator.jpg',
                    };
                    const gearImgSrc =
                      item.category === '面鏡/防霧'
                        ? 'https://commons.wikimedia.org/wiki/Special:FilePath/UWH_mask.jpg?width=480'
                        : `${import.meta.env.BASE_URL || './'}images/shop/${catImgMap[item.category] || 'cat_computer.jpg'}`;
                    const maskFallbackUri = `data:image/svg+xml;utf8,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 96"><rect width="128" height="96" fill="#04182b"/><path d="M18 34c0-8 10-12 46-12s46 4 46 12v18c0 14-12 22-28 22-10 0-14-12-18-12s-8 12-18 12c-16 0-28-8-28-22z" fill="#1e293b" stroke="#38bdf8" stroke-width="4"/><path d="M26 38h32v22c-14 4-32-2-32-12zm44 0h32v10c0 10-18 16-32 12z" fill="#0ea5e9" fill-opacity="0.45" stroke="#bae6fd" stroke-width="2"/></svg>')}`;
                    return (
                      <div key={item.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, padding: '7px 10px', borderRadius: 10, background: 'rgba(15,23,42,0.7)', border: '1px solid rgba(56,189,248,0.22)' }}>
                        <img
                          src={gearImgSrc}
                          alt={item.name}
                          loading="lazy"
                          onError={(e) => {
                            const imgEl = e.currentTarget;
                            if (imgEl.dataset.fallbackApplied) return;
                            imgEl.dataset.fallbackApplied = '1';
                            imgEl.src =
                              item.category === '面鏡/防霧'
                                ? maskFallbackUri
                                : `${import.meta.env.BASE_URL || './'}images/shop/cat_computer.jpg`;
                          }}
                          style={{ width: 64, height: 48, borderRadius: 8, objectFit: 'cover', flexShrink: 0, border: '1px solid rgba(56,189,248,0.35)', background: '#041423' }}
                        />
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ fontWeight: 700, fontSize: '0.84rem' }}>{item.icon} {item.name} <span style={{ fontSize: '0.7rem', color: '#7dd3fc' }}>({catBadge})</span></div>
                          <div style={{ fontSize: '0.73rem', color: '#94a3b8' }}>{item.desc}</div>
                          <div style={{ marginTop: 3, display: 'inline-block', fontSize: '0.68rem', fontWeight: 700, color: '#34d399', background: 'rgba(6, 78, 59, 0.45)', border: '1px solid rgba(52, 211, 153, 0.35)', borderRadius: 6, padding: '1px 6px' }}>
                            ⚡ {item.statBadge}
                          </div>
                        </div>
                        <button
                          type="button"
                          className={`chip-btn ${equipped ? 'active' : ''}`}
                          onClick={() => {
                            if (owned) {
                              const curEq = new Set(progression.equippedGear || progression.unlockedGear || []);
                              if (curEq.has(item.id)) curEq.delete(item.id);
                              else curEq.add(item.id);
                              onUpdateProgression({ ...progression, equippedGear: Array.from(curEq) });
                            } else if (progression.diveCoins >= item.cost) {
                              onUpdateProgression({
                                ...progression,
                                diveCoins: progression.diveCoins - item.cost,
                                unlockedGear: [...(progression.unlockedGear || []), item.id],
                                equippedGear: [...(progression.equippedGear || progression.unlockedGear || []), item.id],
                              });
                              setShopToast(
                                lang === 'ja'
                                  ? `✅ 購入＆装備しました：「${item.name}」！`
                                  : lang === 'fr'
                                    ? `✅ Acheté et équipé : ${item.name} !`
                                    : lang === 'en'
                                      ? `✅ Purchased & equipped: ${item.name}!`
                                      : lang === 'zh-CN'
                                        ? `✅ 已购买并自动装备「${item.name}」！`
                                        : `✅ 已購買並自動裝備「${item.name}」！`
                              );
                              setTimeout(() => setShopToast(''), 2800);
                            }
                          }}
                        >
                          {equipped
                            ? (lang === 'ja' ? '✅ 装備中' : lang === 'fr' ? '✅ Équipé' : lang === 'en' ? '✅ Equipped' : lang === 'zh-CN' ? '✅ 已佩戴' : '✅ 已配戴')
                            : owned
                              ? (lang === 'ja' ? '装備する' : lang === 'fr' ? 'Équiper' : lang === 'en' ? 'Equip' : lang === 'zh-CN' ? '装备' : '裝備')
                              : `🪙 ${item.cost} ${ex.unlock}`}
                        </button>
                      </div>
                    );
                  })}
                  {shopToast && (
                    <div style={{ padding: '6px 10px', borderRadius: 8, background: 'rgba(16, 185, 129, 0.2)', border: '1px solid rgba(52, 211, 153, 0.45)', color: '#6ee7b7', fontSize: '0.78rem', fontWeight: 700 }}>
                      {shopToast}
                    </div>
                  )}

                  <div style={{ fontSize: '0.86rem', fontWeight: 700, color: '#7dd3fc', marginTop: 6 }}>
                    {ex.gearColorsTitle}
                  </div>
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
                    <span style={{ fontSize: '0.76rem', color: '#cbd5e1' }}>{lang === 'ja' ? 'スーツ：' : lang === 'fr' ? 'Combinaison : ' : lang === 'en' ? 'Suit: ' : lang === 'zh-CN' ? '防寒衣：' : '防寒衣：'}</span>
                    {['#0f172a', '#0369a1', '#be123c', '#047857', '#4338ca'].map((hex) => (
                      <button
                        key={`suit-${hex}`}
                        type="button"
                        className={`chip-btn ${progression.wetsuitColorHex === hex ? 'active' : ''}`}
                        style={{ backgroundColor: hex, color: '#ffffff', fontWeight: 800, minWidth: 36, border: progression.wetsuitColorHex === hex ? '2px solid #fde047' : undefined }}
                        onClick={() => onUpdateProgression({ ...progression, wetsuitColorHex: hex })}
                      >
                        🤿
                      </button>
                    ))}
                  </div>
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
                    <span style={{ fontSize: '0.76rem', color: '#cbd5e1' }}>{ex.finLabel}:</span>
                    {['#facc15', '#38bdf8', '#fb7185', '#34d399', '#f97316'].map((hex) => (
                      <button
                        key={`fin-${hex}`}
                        type="button"
                        className={`chip-btn ${progression.finColorHex === hex ? 'active' : ''}`}
                        style={{ backgroundColor: hex, color: '#0f172a', fontWeight: 800, minWidth: 42 }}
                        onClick={() => onUpdateProgression({ ...progression, finColorHex: hex })}
                      >
                        {ex.finLabel}
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      <div className="setup-grid">
        {/* 1. Diver Profile */}
        <section className="setup-card">
          <div className="card-title">
            <User size={18} />
            <h2>{t.secProfile}</h2>
          </div>

          <div className="field-group">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
              <label style={{ margin: 0 }}>{t.ui.diverNameLabel}</label>
              <button
                type="button"
                className="chip-btn"
                style={{ padding: '4px 9px', fontSize: '0.76rem' }}
                onClick={() => {
                  onChangeProfile({ ...profile, name: generateRandomFunnyName(lang) });
                }}
              >
                {t.ui.randomNameBtn}
              </button>
            </div>
            <input
              type="text"
              className="select-input"
              maxLength={24}
              value={profile.name}
              placeholder={t.ui.diverNameLabel}
              onChange={(e) => onChangeProfile({ ...profile, name: e.target.value })}
            />
          </div>

          <div className="field-group">
            <label>{t.gender}</label>
            <div className="segmented-control">
              {(['female', 'male', 'non-binary'] as Gender[]).map((g) => (
                <button
                  key={g}
                  type="button"
                  className={profile.gender === g ? 'active' : ''}
                  onClick={() => onChangeProfile({ ...profile, gender: g })}
                >
                  {g === 'female' ? t.female : g === 'male' ? t.male : t.nonBinary}
                </button>
              ))}
            </div>
          </div>

          <div className="field-group">
            <label>{t.ui.gameModeLabel}</label>
            <div className="segmented-control" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(115px, 1fr))' }}>
              {(
                [
                  { id: 'standard', label: t.ui.modeStandard },
                  { id: 'zen', label: t.ui.modeZen },
                  { id: 'instructor', label: t.ui.modeInstructor },
                  { id: 'rescue', label: t.ui.modeRescue },
                ] as { id: GameMode; label: string }[]
              ).map((gm) => (
                <button
                  key={gm.id}
                  type="button"
                  className={plan.gameMode === gm.id ? 'active' : ''}
                  onClick={() => onChangePlan({ ...plan, gameMode: gm.id })}
                >
                  {gm.label}
                </button>
              ))}
            </div>
          </div>

          <div className="field-group">
            <label>{t.ui.certLabel}</label>
            <div className="segmented-control" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(110px, 1fr))' }}>
              {(
                [
                  { id: 'dsd', label: t.ui.certDsd },
                  { id: 'ow', label: 'Open Water (18m)' },
                  { id: 'aow', label: 'Advanced OW (30m)' },
                  { id: 'deep', label: t.ui.certDeep },
                  { id: 'nitrox', label: t.ui.certNitrox },
                ] as { id: CertificationLevel; label: string }[]
              ).map((c) => (
                <button
                  key={c.id}
                  type="button"
                  className={profile.certification === c.id ? 'active' : ''}
                  onClick={() => onChangeProfile({ ...profile, certification: c.id })}
                >
                  {c.label}
                </button>
              ))}
            </div>
            <span style={{ fontSize: '0.72rem', color: '#7dd3fc' }}>
              {t.ui.maxDepthLimit}: {Math.min(site.maxDepthM, CERT_MAX_DEPTH_M[profile.certification])} m
            </span>
          </div>

          <div className="slider-row">
            <div className="slider-label">
              <span>{t.height}</span>
              <strong>{profile.heightCm} cm</strong>
            </div>
            <input
              type="range"
              min={145}
              max={205}
              value={profile.heightCm}
              onChange={(e) =>
                onChangeProfile({ ...profile, heightCm: Number(e.target.value) })
              }
            />
          </div>

          <div className="slider-row">
            <div className="slider-label">
              <span>{t.weight}</span>
              <strong>{profile.weightKg} kg</strong>
            </div>
            <input
              type="range"
              min={45}
              max={125}
              value={profile.weightKg}
              onChange={(e) =>
                onChangeProfile({ ...profile, weightKg: Number(e.target.value) })
              }
            />
          </div>

          <div className="metric-pill">
            {t.bodyBuoyancy}: <strong>+{bodyBuoyancy.toFixed(1)} kg</strong>
          </div>
        </section>

        {/* 2. Exposure Suit & Cylinder (Collapsible on mobile for fast dive start) */}
        {showAdvanced && <section className="setup-card">
          <div className="card-title">
            <Gauge size={18} />
            <h2>{t.secGear}</h2>
          </div>

          <div className="field-group">
            <label>{t.exposureSuit}</label>
            <div className="option-list">
              {Object.values(EXPOSURE_SUITS).map((suit) => (
                <button
                  key={suit.id}
                  type="button"
                  className={`option-card ${gear.suitId === suit.id ? 'selected' : ''}`}
                  onClick={() => onChangeGear({ ...gear, suitId: suit.id })}
                >
                  <div className="option-top">
                    <strong>{t.suits[suit.id]?.name || suit.name}</strong>
                    <span className="tag">
                      {suit.recommendedTempC[0]}–{suit.recommendedTempC[1]}°C
                    </span>
                  </div>
                  <p>{t.suits[suit.id]?.desc || suit.description}</p>
                </button>
              ))}
            </div>
          </div>

          <div className="field-group">
            <label>{t.scubaCylinder}</label>
            <div className="option-list two-col">
              {Object.values(CYLINDERS).map((cyl) => (
                <button
                  key={cyl.id}
                  type="button"
                  className={`option-card ${gear.cylinderId === cyl.id ? 'selected' : ''}`}
                  onClick={() => onChangeGear({ ...gear, cylinderId: cyl.id })}
                >
                  <div className="option-top">
                    <strong>{t.cylinders[cyl.id]?.name || cyl.name}</strong>
                    <span className="tag">200±10 bar</span>
                  </div>
                  <p>
                    {t.fullBuoyancy}: {cyl.fullBuoyancyKg > 0 ? '+' : ''}
                    {cyl.fullBuoyancyKg} kg · {t.emptyBuoyancy}: {cyl.emptyBuoyancyKg > 0 ? '+' : ''}
                    {cyl.emptyBuoyancyKg} kg
                  </p>
                </button>
              ))}
            </div>
          </div>
        </section>}

        {/* 3. Ballast Weight & Entry Method (Boat / Shore) */}
        <section className="setup-card">
          <div className="card-title">
            <Scale size={18} />
            <h2>{t.secBallast}</h2>
          </div>

          <div className="ballast-controls">
            <button
              type="button"
              className="step-btn"
              onClick={() =>
                onChangeGear({
                  ...gear,
                  ballastWeightKg: Math.max(0, Math.round((gear.ballastWeightKg - 0.5) * 2) / 2),
                })
              }
            >
              −0.5 kg
            </button>
            <div className="ballast-readout">
              <strong>{gear.ballastWeightKg.toFixed(1)} kg</strong>
              <span>{t.leadWeightBelt}</span>
            </div>
            <button
              type="button"
              className="step-btn"
              onClick={() =>
                onChangeGear({
                  ...gear,
                  ballastWeightKg: Math.min(20, Math.round((gear.ballastWeightKg + 0.5) * 2) / 2),
                })
              }
            >
              +0.5 kg
            </button>
          </div>

          <div className="recommend-row">
            <span>
              {t.recommendedBallast}: <strong>{recommendedBallast.toFixed(1)} kg</strong>
            </span>
            <button
              type="button"
              className="ghost-btn"
              onClick={() =>
                onChangeGear({ ...gear, ballastWeightKg: recommendedBallast })
              }
            >
              {t.autoMatch}
            </button>
          </div>

          <div className="field-group">
            <label>
              <Anchor size={13} /> {t.entryMethod}
            </label>
            <div className="option-list two-col">
              <button
                type="button"
                className={`option-card ${plan.entryMethod === 'boat' ? 'selected' : ''}`}
                onClick={() => onChangePlan({ ...plan, entryMethod: 'boat' })}
              >
                <strong>🚤 {t.boatDive}</strong>
                <p>{t.boatDiveDesc}</p>
              </button>
              <button
                type="button"
                className={`option-card ${plan.entryMethod === 'shore' ? 'selected' : ''}`}
                onClick={() => onChangePlan({ ...plan, entryMethod: 'shore' })}
              >
                <strong>🏖️ {t.shoreDive}</strong>
                <p>{t.shoreDiveDesc}</p>
              </button>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 8, gap: 8, flexWrap: 'wrap' }}>
              <span style={{ fontSize: '0.82rem', color: '#cbd5e1' }}>{t.ui.cutsceneLabel}</span>
              <button
                type="button"
                className={`chip-btn ${enableEntryCutscene ? 'active' : ''}`}
                onClick={() => onChangeEnableEntryCutscene(!enableEntryCutscene)}
              >
                {enableEntryCutscene ? t.ui.cutsceneOn : t.ui.cutsceneOff}
              </button>
            </div>
          </div>

          <div className="field-group">
            <label>
              <Users size={13} /> {t.buddyCountLabel}: <strong>{plan.buddyCount}</strong>
            </label>
            <input
              type="range"
              min={1}
              max={5}
              value={plan.buddyCount}
              onChange={(e) =>
                onChangePlan({ ...plan, buddyCount: Math.max(1, Number(e.target.value)) })
              }
            />
          </div>

          <div className="field-group">
            <label>{t.diverRoleLabel}</label>
            <div className="segmented-control">
              {(
                [
                  { id: 'guide', label: t.roleGuide },
                  { id: 'participant', label: t.roleParticipant },
                  { id: 'sweep', label: t.roleSweep },
                ] as { id: DiverRole; label: string }[]
              ).map((r) => (
                <button
                  key={r.id}
                  type="button"
                  className={plan.diverRole === r.id ? 'active' : ''}
                  onClick={() => onChangePlan({ ...plan, diverRole: r.id })}
                >
                  {r.label}
                </button>
              ))}
            </div>
          </div>

          {thermalWarning && <div className="warning-banner">{thermalWarning}</div>}
        </section>

        {/* 4. Dive Site, Date, Time & Weather */}
        <section className="setup-card">
          <div className="card-title">
            <MapPin size={18} />
            <h2>{t.secSite}</h2>
          </div>

          <div className="option-list two-col">
            <div className="field-group">
              <label>
                <Calendar size={12} /> {t.diveDateLabel}
              </label>
              <input
                type="date"
                className="select-input"
                value={plan.diveDate}
                onChange={(e) => onChangePlan({ ...plan, diveDate: e.target.value })}
              />
            </div>
            <div className="field-group">
              <label>
                {lightingPreview.isNightDive ? <Moon size={12} /> : <CloudSun size={12} />} {t.diveTimeLabel}
              </label>
              <input
                type="time"
                className="select-input"
                value={plan.diveTime}
                onChange={(e) => onChangePlan({ ...plan, diveTime: e.target.value })}
              />
            </div>
          </div>

          <div className="field-group">
            <label>{t.weatherLabel}</label>
            <div className="segmented-control" style={{ gridTemplateColumns: 'repeat(4, 1fr)' }}>
              {(
                [
                  { id: 'sunny', label: t.weatherSunny },
                  { id: 'cloudy', label: t.weatherCloudy },
                  { id: 'overcast', label: t.weatherOvercast },
                  { id: 'stormy', label: t.weatherStormy },
                ] as { id: WeatherType; label: string }[]
              ).map((w) => (
                <button
                  key={w.id}
                  type="button"
                  className={plan.weather === w.id ? 'active' : ''}
                  onClick={() => onChangePlan({ ...plan, weather: w.id })}
                >
                  {w.label}
                </button>
              ))}
            </div>
          </div>

          <div className="metric-pill">
            {lightingPreview.isNightDive
              ? t.nightDiveBanner
              : `${t.dayLightBanner}${Math.round(lightingPreview.ambientLight * 100)}%`}
          </div>

          <div className="field-group">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6, flexWrap: 'wrap', marginBottom: 4 }}>
              <label htmlFor="dive-site-select" style={{ margin: 0 }}>
                {t.ui.siteSelectLabel} ({displaySites.length}/{allAvailableSites.length})
              </label>
              <button
                type="button"
                className="chip-btn"
                style={{ padding: '3px 8px', fontSize: '0.72rem' }}
                onClick={() => {
                  const pool = displaySites.length > 1 ? displaySites.filter((s) => s.id !== site.id) : displaySites;
                  const pick = pool[Math.floor(Math.random() * pool.length)];
                  if (pick) onChangeSite(pick);
                }}
              >
                {ex.siteRandomBtn}
              </button>
            </div>
            <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap', marginBottom: 6 }}>
              {(
                [
                  { id: 'all', label: ex.siteFilterAll },
                  { id: 'fav', label: `${ex.siteFilterFav} (${favoriteSiteIds.length})` },
                  { id: 'tropical', label: ex.siteFilterTropical },
                  { id: 'cold', label: ex.siteFilterCold },
                  { id: 'wreck', label: ex.siteFilterWreck },
                ] as const
              ).map((flt) => (
                <button
                  key={flt.id}
                  type="button"
                  className={`chip-btn ${siteFilter === flt.id ? 'active' : ''}`}
                  style={{ padding: '3px 8px', fontSize: '0.72rem' }}
                  onClick={() => setSiteFilter(flt.id)}
                >
                  {flt.label}
                </button>
              ))}
            </div>
            <select
              id="dive-site-select"
              value={displaySites.some((s) => s.id === site.id) ? site.id : displaySites[0]?.id ?? site.id}
              onChange={(e) => {
                const found = allAvailableSites.find((s) => s.id === e.target.value);
                if (found) onChangeSite(found);
              }}
              style={{
                width: '100%',
                padding: '10px 12px',
                borderRadius: 10,
                background: 'rgba(15, 23, 42, 0.88)',
                border: '1.5px solid rgba(56, 189, 248, 0.5)',
                color: '#f8fafc',
                fontSize: '0.92rem',
                fontWeight: 700,
              }}
            >
              {displaySites.map((s) => {
                const loc = getLocalizedSiteInfo(s, lang);
                const isFav = favoriteSiteIds.includes(s.id);
                return (
                  <option key={s.id} value={s.id}>
                    {isFav ? '⭐ ' : ''}{loc.name} ({s.maxDepthM}{t.maxDepthUnit} · {t.topographies[s.topography] || s.topography})
                  </option>
                );
              })}
            </select>
          </div>

          {(() => {
            const locSite = getLocalizedSiteInfo(site, lang);
            const isFav = favoriteSiteIds.includes(site.id);
            return (
              <div className="option-card selected" style={{ marginTop: 4 }}>
                <div className="option-top" style={{ gap: 6 }}>
                  <strong>{locSite.name}</strong>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <button
                      type="button"
                      className={`chip-btn ${isFav ? 'active' : ''}`}
                      style={{ padding: '2px 8px', fontSize: '0.72rem' }}
                      onClick={() => toggleFavoriteSite(site.id)}
                    >
                      {isFav ? ex.siteFavSaved : ex.siteFavAdd}
                    </button>
                    <span className="tag">{site.maxDepthM}{t.maxDepthUnit}</span>
                  </div>
                </div>
                <p>
                  {site.region} · {t.topographies[site.topography] || site.topography.replace('-', ' ')}
                </p>
                <p style={{ marginTop: 4, color: '#cbd5e1' }}>{locSite.description}</p>
                {site.panorama.youtubeVideoId && (
                  <span className="yt-badge">
                    <Video size={12} /> {t.videoRef}:{' '}
                    {site.panorama.referenceVideos
                      ? site.panorama.referenceVideos.map((v) => v.youtubeVideoId).join(' / ')
                      : site.panorama.youtubeVideoId}
                  </span>
                )}
              </div>
            );
          })()}

          <div className="env-summary">
            <div>
              <Thermometer size={14} />
              <span>
                {surfaceTemp}°C → {deepTemp}°C
              </span>
            </div>
            <div>
              <Compass size={14} />
              <span>
                {t.current} {currentSpeed} m/s ({currentDir})
              </span>
            </div>
            <div>
              <Droplets size={14} />
              <span>{t.visibilityLabel} {customMap.useCustomMap ? customMap.visibilityM : site.visibilityM}m</span>
            </div>
          </div>

          {/* Structured Dive Site Briefing */}
          <div
            style={{
              marginTop: 8,
              padding: '9px 11px',
              borderRadius: 11,
              background: 'rgba(15, 23, 42, 0.72)',
              border: '1px solid rgba(56, 189, 248, 0.28)',
              fontSize: '0.78rem',
              lineHeight: 1.45,
              color: '#cbd5e1',
              display: 'flex',
              flexDirection: 'column',
              gap: 4,
            }}
          >
            <strong style={{ color: '#7dd3fc', fontSize: '0.82rem' }}>{ex.briefingTitle}</strong>
            <div>
              • <strong>{ex.briefingPlan}:</strong> 8m → {Math.min(site.maxDepthM, CERT_MAX_DEPTH_M[profile.certification])}m · 25–40 min · 5m/3min
              {profile.certification === 'nitrox' ? (
                <span style={{ color: site.maxDepthM > 33 ? '#fbbf24' : '#6ee7b7', marginLeft: 6 }}>
                  (EAN32 MOD 33.7m · PO₂ 1.4 bar)
                </span>
              ) : (
                <span style={{ color: '#94a3b8', marginLeft: 6 }}>
                  (Air PO₂ {(0.21 * (1 + Math.min(site.maxDepthM, CERT_MAX_DEPTH_M[profile.certification]) / 10)).toFixed(2)} bar)
                </span>
              )}
            </div>
            <div>
              • <strong>{ex.briefingTemp}:</strong> {surfaceTemp}°C → {deepTemp}°C ({site.thermoclineDepthM}m, −{site.thermoclineDropC}°C)
            </div>
            <div>
              • <strong>{ex.briefingTopo}:</strong> {t.topographies[site.topography] || site.topography} · {plan.entryMethod === 'boat' ? t.boatDive : t.shoreDive} · {currentDir} ({currentSpeed} m/s)
            </div>
            <div>
              • <strong>{ex.briefingEco}:</strong>{' '}
              {site.climate === 'subpolar' ? ex.briefingEcoCold : ex.briefingEcoTropical}
              {' · '}
              {Array.from(
                new Set(
                  generateSiteMarineLife(site, month).map((s) =>
                    formatSpeciesDisplayName(s.species.commonName, lang)
                  )
                )
              )
                .slice(0, 5)
                .join(lang === 'en' || lang === 'fr' ? ', ' : '、')}
            </div>
            {site.culturalHistory && (lang === 'zh-TW' || lang === 'zh-CN') && (
              <div>
                • <strong>當地人文風情與歷史:</strong> {site.culturalHistory}
              </div>
            )}
          </div>

          {/* v4.8.0: Collapsible Interactive PADI Nitrox / MOD / Best-Mix / EAD Gas Planner */}
          <div style={{ marginTop: 8, padding: '8px 10px', borderRadius: 11, background: 'rgba(15, 23, 42, 0.62)', border: '1px solid rgba(56, 189, 248, 0.28)' }}>
            <button
              type="button"
              onClick={() => setGasCalcOpen((v) => !v)}
              style={{
                width: '100%',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                background: 'transparent',
                border: 'none',
                color: '#7dd3fc',
                fontSize: '0.8rem',
                fontWeight: 700,
                cursor: 'pointer',
                padding: 0,
              }}
            >
              <span>{ex.gasCalcTitle}</span>
              <span>{gasCalcOpen ? '▲' : '▼'}</span>
            </button>
            {gasCalcOpen && (() => {
              const plannedDepth = Math.min(site.maxDepthM, CERT_MAX_DEPTH_M[profile.certification]);
              const fo2 = gasFo2Pct / 100;
              const modM = Math.max(0, (gasPo2Limit / fo2 - 1) * 10);
              const bestMixPct = Math.max(21, Math.min(40, Math.floor((gasPo2Limit / (1 + plannedDepth / 10)) * 100)));
              const eadM = Math.max(0, ((1 - fo2) / 0.79) * (plannedDepth + 10) - 10);
              const cylLiters = gear.cylinderId === 'steel-hp100' ? 12.9 : 11.1;
              const usableLiters = cylLiters * 150; // 200 bar -> 50 bar reserve
              const estMin = Math.round(usableLiters / (18 * (1 + (plannedDepth * 0.65) / 10)));
              const exceedsMod = plannedDepth > modM;
              return (
                <div style={{ marginTop: 8, display: 'flex', flexDirection: 'column', gap: 8, fontSize: '0.76rem', color: '#e2e8f0' }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                    <span>FO₂: <strong style={{ color: '#38bdf8' }}>{gasFo2Pct}%</strong> {gasFo2Pct === 21 ? '(Air)' : `(EAN${gasFo2Pct})`}</span>
                    <div style={{ display: 'flex', gap: 4 }}>
                      <button
                        type="button"
                        className={`chip-btn ${gasPo2Limit === 1.4 ? 'active' : ''}`}
                        style={{ padding: '2px 7px', fontSize: '0.7rem' }}
                        onClick={() => setGasPo2Limit(1.4)}
                      >
                        PO₂ 1.4
                      </button>
                      <button
                        type="button"
                        className={`chip-btn ${gasPo2Limit === 1.6 ? 'active' : ''}`}
                        style={{ padding: '2px 7px', fontSize: '0.7rem' }}
                        onClick={() => setGasPo2Limit(1.6)}
                      >
                        PO₂ 1.6
                      </button>
                    </div>
                  </div>
                  <input
                    type="range"
                    min={21}
                    max={40}
                    step={1}
                    value={gasFo2Pct}
                    onChange={(e) => setGasFo2Pct(Number(e.target.value))}
                  />
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 6 }}>
                    <div>📏 {ex.gasCalcMod}: <strong style={{ color: exceedsMod ? '#f87171' : '#34d399' }}>{modM.toFixed(1)}m</strong></div>
                    <div>🎯 {ex.gasCalcBestMix}: <strong style={{ color: '#fde047' }}>EAN{bestMixPct}</strong></div>
                    <div>🫧 {ex.gasCalcEad}: <strong>{eadM.toFixed(1)}m</strong></div>
                    <div>⏱️ {ex.gasCalcEstTime}: <strong>~{estMin} min</strong></div>
                  </div>
                  <div style={{ fontSize: '0.72rem', color: exceedsMod ? '#fca5a5' : '#6ee7b7', fontWeight: 700 }}>
                    {exceedsMod ? ex.gasCalcModWarn : ex.gasCalcSafe}
                  </div>
                </div>
              );
            })()}
          </div>

          {/* GPS + Pedometer Mode Toggle (Default OFF) */}
          <div style={{ padding: '10px 12px', borderRadius: 12, background: 'rgba(15, 23, 42, 0.55)', border: '1px solid rgba(52, 211, 153, 0.3)', display: 'flex', flexDirection: 'column', gap: 6 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <strong style={{ fontSize: '0.88rem', color: '#34d399' }}>{t.ui.gpsModeTitle}</strong>
              <button
                type="button"
                className={`chip-btn ${plan.gpsModeEnabled ? 'active' : ''}`}
                onClick={() => onChangePlan({ ...plan, gpsModeEnabled: !plan.gpsModeEnabled })}
              >
                {plan.gpsModeEnabled ? t.ui.gpsModeOn : t.ui.gpsModeOff}
              </button>
            </div>
            <p style={{ margin: 0, fontSize: '0.78rem', color: '#cbd5e1', lineHeight: 1.4 }}>
              {plan.gpsModeEnabled ? t.ui.gpsDescOn : t.ui.gpsDescOff}
            </p>
          </div>

          {/* Custom Dive Map Parameters */}
          <div style={{ padding: '10px 12px', borderRadius: 12, background: 'rgba(15, 23, 42, 0.55)', border: '1px solid rgba(125, 211, 252, 0.25)', display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <strong style={{ fontSize: '0.88rem', color: '#38bdf8' }}>{t.ui.customMapTitle} ({CERT_MAX_DEPTH_M[profile.certification]}m)</strong>
              <button
                type="button"
                className={`chip-btn ${customMap.useCustomMap ? 'active' : ''}`}
                onClick={() => onChangeCustomMap({ ...customMap, useCustomMap: !customMap.useCustomMap })}
              >
                {customMap.useCustomMap ? t.ui.customMapActive : t.ui.customMapEnable}
              </button>
            </div>
            {customMap.useCustomMap && (
              <>
                <div className="field-group">
                  <label>{t.ui.currentStrengthLabel}</label>
                  <div className="segmented-control" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(54px, 1fr))' }}>
                    {(
                      [
                        { id: 'none', label: t.ui.curNone },
                        { id: 'weak', label: t.ui.curWeak },
                        { id: 'moderate', label: t.ui.curMod },
                        { id: 'strong', label: t.ui.curStrong },
                        { id: 'extreme', label: t.ui.curExtreme },
                      ] as { id: CurrentStrengthLevel; label: string }[]
                    ).map((lv) => (
                      <button
                        key={lv.id}
                        type="button"
                        className={customMap.currentStrength === lv.id ? 'active' : ''}
                        onClick={() => onChangeCustomMap({ ...customMap, currentStrength: lv.id })}
                      >
                        {lv.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="field-group">
                  <label>{t.ui.currentPatternLabel}</label>
                  <div className="segmented-control" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(78px, 1fr))' }}>
                    {(
                      [
                        { id: 'against', label: t.ui.patAgainst },
                        { id: 'with', label: t.ui.patWith },
                        { id: 'up-down', label: t.ui.patUpDown },
                        { id: 'washing-machine', label: t.ui.patWash },
                      ] as { id: CurrentPatternType; label: string }[]
                    ).map((pt) => (
                      <button
                        key={pt.id}
                        type="button"
                        className={customMap.currentPattern === pt.id ? 'active' : ''}
                        onClick={() => onChangeCustomMap({ ...customMap, currentPattern: pt.id })}
                      >
                        {pt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="slider-row">
                  <div className="slider-label">
                    <span>{t.ui.customVisLabel}</span>
                    <strong>{customMap.visibilityM} m</strong>
                  </div>
                  <input
                    type="range"
                    min={5}
                    max={50}
                    step={1}
                    value={customMap.visibilityM}
                    onChange={(e) => onChangeCustomMap({ ...customMap, visibilityM: Number(e.target.value) })}
                  />
                </div>
              </>
            )}
          </div>
        </section>

        {/* 4. Dedicated Friends Leaderboard & Multiplayer Room Card */}
        <section className="setup-card">
          {/* Firebase Realtime Database Multiplayer Room (Default: Solo Mode) */}
          <div style={{ padding: '10px 12px', borderRadius: 12, background: 'rgba(15, 23, 42, 0.65)', border: '1px solid rgba(56, 189, 248, 0.35)', display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 4 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <strong style={{ fontSize: '0.88rem', color: '#38bdf8' }}>
                {ex.multiplayerTitle} ({multiplayer.status === 'connected' ? `${multiplayer.roomCode} · ${multiplayer.peers.length + 1}` : ex.soloDefault})
              </strong>
              <button type="button" className="chip-btn" style={{ padding: '3px 8px', fontSize: '0.72rem' }} onClick={() => setShowFbCfg((v) => !v)}>
                {showFbCfg ? ex.fbHide : ex.fbShow}
              </button>
            </div>

            {multiplayer.status === 'connected' ? (
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <span style={{ fontSize: '0.8rem', color: '#6ee7b7', fontWeight: 700 }}>
                  {ex.roomConnected} {multiplayer.roomCode}
                </span>
                <button
                  type="button"
                  className="chip-btn"
                  style={{ padding: '4px 10px', fontSize: '0.76rem' }}
                  onClick={() => navigator.clipboard?.writeText(multiplayer.roomCode).catch(() => {})}
                >
                  {ex.copyRoom}
                </button>
                <button type="button" className="chip-btn" style={{ padding: '4px 10px', fontSize: '0.76rem', borderColor: '#f87171', color: '#fca5a5' }} onClick={onLeaveRoom}>
                  {ex.leaveRoom}
                </button>
              </div>
            ) : (
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                <input
                  type="text"
                  value={roomInput}
                  onChange={(e) => setRoomInput(e.target.value.toUpperCase())}
                  placeholder={ex.roomPlaceholder}
                  style={{ flex: '1 1 130px', fontSize: '0.84rem', padding: '7px 10px', borderRadius: 8, background: 'rgba(2,16,28,0.85)', border: '1px solid rgba(125,211,252,0.35)', color: '#f8fafc' }}
                />
                <button
                  type="button"
                  className="chip-btn"
                  onClick={() => setRoomInput(generateRoomCode())}
                >
                  {ex.genRoom}
                </button>
                <button
                  type="button"
                  className="chip-btn active"
                  disabled={multiplayer.status === 'connecting'}
                  onClick={() => {
                    const code = roomInput.trim() || generateRoomCode();
                    setRoomInput(code);
                    onJoinRoom(code, fbCfg);
                  }}
                >
                  {multiplayer.status === 'connecting' ? ex.connecting : ex.joinRoom}
                </button>
              </div>
            )}

            {multiplayer.errorMessage && (
              <div style={{ fontSize: '0.76rem', color: '#fde68a' }}>
                ⚠️ {multiplayer.errorMessage}
              </div>
            )}

            {showFbCfg && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6, paddingTop: 4, borderTop: '1px solid rgba(148,163,184,0.2)' }}>
                <input
                  type="url"
                  value={fbCfg.databaseURL}
                  onChange={(e) => setFbCfg({ ...fbCfg, databaseURL: e.target.value })}
                  placeholder="Firebase databaseURL (https://polarbeardiving-dca94-default-rtdb.firebaseio.com)"
                  style={{ fontSize: '0.78rem', padding: '6px 8px', borderRadius: 6, background: 'rgba(2,16,28,0.85)', border: '1px solid rgba(125,211,252,0.28)', color: '#e2e8f0' }}
                />
                <input
                  type="text"
                  value={fbCfg.apiKey}
                  onChange={(e) => setFbCfg({ ...fbCfg, apiKey: e.target.value })}
                  placeholder={lang === 'ja' ? 'Firebase auth/apiKey（公開RTDBの場合は空欄可）' : lang === 'fr' ? 'Firebase auth/apiKey (vide si RTDB public)' : lang === 'en' ? 'Firebase auth/apiKey (optional if public RTDB)' : lang === 'zh-CN' ? 'Firebase auth/apiKey（若 RTDB 规则为公开读写可留空）' : 'Firebase auth/apiKey（若 RTDB 規則為公開讀寫可留空）'}
                  style={{ fontSize: '0.78rem', padding: '6px 8px', borderRadius: 6, background: 'rgba(2,16,28,0.85)', border: '1px solid rgba(125,211,252,0.28)', color: '#e2e8f0' }}
                />
              </div>
            )}
          </div>

          <div className="card-title" style={{ justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Trophy size={18} color="#fbbf24" />
              <h2>{t.ui.leaderboardTitle}</h2>
            </div>
            <button
              type="button"
              className="chip-btn"
              onClick={onRefreshLeaderboard}
              disabled={gasSyncing}
            >
              {gasSyncing ? t.ui.syncing : t.ui.syncLeaderboard}
            </button>
          </div>
          <div className="leaderboard-box" style={{ marginTop: 0 }}>
            {leaderboard.length === 0 ? (
              <div style={{ fontSize: '0.86rem', color: '#94a3b8', padding: '8px 0' }}>
                {t.ui.noLeaderboard}
              </div>
            ) : (
              leaderboard.slice(0, 10).map((entry, idx) => (
                <div key={entry.id} className="leaderboard-row">
                  <span>
                    #{idx + 1} <strong>{entry.diverName}</strong> ·{' '}
                    <em style={{ color: '#7dd3fc' }}>{entry.rarestSpeciesName}</em>
                  </span>
                  <strong>{entry.totalScore} pts</strong>
                </div>
              ))
            )}
            <div style={{ marginTop: 10 }}>
              <input
                type="url"
                value={gasUrl}
                onChange={(e) => onChangeGasUrl(e.target.value)}
                placeholder={t.ui.gasUrlPlaceholder}
                style={{ width: '100%', fontSize: '0.84rem', padding: '8px 10px', borderRadius: 8, background: 'rgba(15,23,42,0.75)', border: '1px solid rgba(125,211,252,0.3)', color: '#f8fafc' }}
              />
            </div>
          </div>
        </section>
      </div>

      <div
        className="setup-footer"
        style={{
          position: 'sticky',
          bottom: 8,
          zIndex: 40,
          paddingTop: 8,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 6,
          background: 'linear-gradient(to top, rgba(2, 16, 28, 0.92), transparent)',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 5,
            flexWrap: 'wrap',
            justifyContent: 'center',
            padding: '5px 10px',
            borderRadius: 999,
            background: 'rgba(15, 23, 42, 0.85)',
            border: `1px solid ${allBwrafOk ? 'rgba(52, 211, 153, 0.65)' : 'rgba(56, 189, 248, 0.3)'}`,
            fontSize: '0.72rem',
          }}
        >
          <span style={{ color: allBwrafOk ? '#6ee7b7' : '#94a3b8', fontWeight: 700 }}>
            {allBwrafOk ? ex.bwrafBonusReady : ex.bwrafTitle}
          </span>
          {ex.bwrafItems.map((label, idx) => (
            <button
              key={label}
              type="button"
              onClick={() =>
                setBwrafChecks((prev) => prev.map((v, i) => (i === idx ? !v : v)))
              }
              style={{
                padding: '2px 7px',
                borderRadius: 999,
                border: `1px solid ${bwrafChecks[idx] ? '#34d399' : 'rgba(148,163,184,0.35)'}`,
                background: bwrafChecks[idx] ? 'rgba(6, 78, 59, 0.78)' : 'rgba(30, 41, 59, 0.7)',
                color: bwrafChecks[idx] ? '#a7f3d0' : '#cbd5e1',
                fontSize: '0.7rem',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              {bwrafChecks[idx] ? '✓ ' : ''}
              {label}
            </button>
          ))}
        </div>
        <button
          type="button"
          className="primary-dive-btn"
          onClick={() => {
            try {
              if (allBwrafOk) sessionStorage.setItem('polarbear_bwraf_ok', '1');
              else sessionStorage.removeItem('polarbear_bwraf_ok');
            } catch {
              // ignore
            }
            onStartDive();
          }}
        >
          <Play size={20} />
          <span>{t.startDive}</span>
        </button>
      </div>

      {logbookOpen && (
        <div className="entry-modal-backdrop" onClick={() => setLogbookOpen(false)}>
          <div
            className="dive-computer-card"
            style={{ maxWidth: 520, width: '92vw', maxHeight: '84vh', overflowY: 'auto' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="dc-header">
              <span>{t.ui.logbookTitle}</span>
              <button type="button" className="ghost-btn" onClick={() => setLogbookOpen(false)}>
                {t.ui.closeBtn}
              </button>
            </div>
            {/* Email Dive Log & Score (Coins remain strictly local to browser/APK) */}
            <div style={{ marginBottom: 12, padding: 10, borderRadius: 10, background: 'rgba(2,16,28,0.8)', border: '1px solid rgba(56,189,248,0.28)', display: 'flex', flexDirection: 'column', gap: 6 }}>
              <div style={{ fontSize: '0.78rem', color: '#7dd3fc', fontWeight: 700 }}>
                {lang === 'ja'
                  ? '📧 成績とダイブログをメール送信（注意：ダイブコインは端末ローカルのみに保存されます）'
                  : lang === 'fr'
                    ? '📧 Envoyer vos scores & carnet par Email (Les pièces restent stockées localement)'
                    : lang === 'en'
                      ? '📧 Email Dive Log & Scores (Note: Dive Coins stay local to this browser/APK)'
                      : lang === 'zh-CN'
                        ? '📧 发送成绩与潜水日志到 Email（注：潜水币仅保存于本地浏览器／APK 端，不随邮件转移）'
                        : '📧 寄送成績與潛水日誌到 Email（註：潛水幣僅保存於本機瀏覽器／APK 端，不隨信件轉移）'}
              </div>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                <input
                  type="email"
                  value={emailInput}
                  onChange={(e) => setEmailInput(e.target.value)}
                  placeholder={
                    lang === 'ja'
                      ? 'メールアドレスを入力...'
                      : lang === 'fr'
                        ? 'Entrez votre adresse email...'
                        : lang === 'en'
                          ? 'Enter your email address...'
                          : lang === 'zh-CN'
                            ? '输入您的 Email 邮箱...'
                            : '輸入您的 Email 信箱...'
                  }
                  style={{ flex: '1 1 180px', padding: '6px 10px', borderRadius: 8, background: '#0f172a', border: '1px solid rgba(56,189,248,0.3)', color: '#fff', fontSize: '0.8rem' }}
                />
                <button
                  type="button"
                  className="chip-btn active"
                  onClick={() => {
                    const addr = emailInput.trim();
                    if (!addr || !addr.includes('@')) {
                      setEmailSentMsg(
                        lang === 'ja'
                          ? '⚠️ 有効なメールアドレスを入力してください'
                          : lang === 'fr'
                            ? '⚠️ Veuillez saisir une adresse email valide'
                            : lang === 'en'
                              ? '⚠️ Please enter a valid email address'
                              : lang === 'zh-CN'
                                ? '⚠️ 请输入有效的 Email 地址'
                                : '⚠️ 請輸入有效的 Email 地址'
                      );
                      return;
                    }
                    recordUserEmailActivity({
                      diverName: profile.name || 'Diver',
                      email: addr,
                      lastSite: site.name,
                      bestScore: progression?.bestScore || 0,
                      diveCount: logbook.length,
                    });
                    const bodyLines = logbook.slice(0, 10).map(
                      (l) => `#${l.diveNumber} ${l.siteName} (${l.date}) - Max ${l.maxDepthM.toFixed(1)}m - ${l.score} pts`
                    );
                    const subject = encodeURIComponent(
                      lang === 'en' || lang === 'fr'
                        ? `PolarBearDiving Dive Log & Score - ${profile.name}`
                        : `PolarBearDiving 潛水日誌與成績 - ${profile.name}`
                    );
                    const body = encodeURIComponent(
                      `Diver: ${profile.name}\nBest Score: ${progression?.bestScore || 0} pts\nTotal Dives: ${logbook.length}\n\nRecent Dives:\n${bodyLines.join('\n')}`
                    );
                    window.location.href = `mailto:${addr}?subject=${subject}&body=${body}`;
                    setEmailSentMsg(
                      lang === 'ja'
                        ? `✅ ${addr} 宛ての送信準備が完了しました`
                        : lang === 'fr'
                          ? `✅ Prêt pour l’envoi à ${addr}`
                          : lang === 'en'
                            ? `✅ Ready to send to ${addr} & logged`
                            : lang === 'zh-CN'
                              ? `✅ 已准备发送至 ${addr} 并登记记录`
                              : `✅ 已準備寄送至 ${addr} 並登錄紀錄`
                    );
                  }}
                >
                  {lang === 'ja' ? '記録を送信' : lang === 'fr' ? 'Envoyer' : lang === 'en' ? 'Send Log' : lang === 'zh-CN' ? '发送记录' : '寄送紀錄'}
                </button>
              </div>
              {emailSentMsg && <div style={{ fontSize: '0.74rem', color: '#34d399' }}>{emailSentMsg}</div>}
            </div>
            {logbook.length === 0 ? (
              <p style={{ fontSize: '0.86rem', color: '#94a3b8' }}>
                {t.ui.logbookEmpty}
              </p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {(() => {
                  const st = computeLogbookStats(logbook);
                  const sacBadge =
                    st.sacTier === 'pro'
                      ? ex.logSacPro
                      : st.sacTier === 'optimal'
                        ? ex.logSacOpt
                        : ex.logSacRelax;
                  const sacColor =
                    st.sacTier === 'pro'
                      ? '#34d399'
                      : st.sacTier === 'optimal'
                        ? '#38bdf8'
                        : '#fbbf24';
                  return (
                    <div
                      style={{
                        padding: '8px 10px',
                        borderRadius: 10,
                        background: 'rgba(14, 116, 144, 0.18)',
                        border: '1px solid rgba(56, 189, 248, 0.35)',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 6,
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.78rem', fontWeight: 700, color: '#7dd3fc' }}>
                        <span>{ex.logStatsTitle}</span>
                        <span style={{ color: sacColor, fontSize: '0.72rem' }}>{sacBadge}</span>
                      </div>
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(92px, 1fr))', gap: 6, fontSize: '0.74rem', color: '#e2e8f0' }}>
                        <div>🤿 {ex.logTotalDives}: <strong>{st.totalDives}</strong></div>
                        <div>⏱️ {ex.logTotalTime}: <strong>{st.totalBottomMinutes}m</strong></div>
                        <div>📏 {ex.logDeepest}: <strong>{st.deepestDepthM.toFixed(1)}m</strong></div>
                        <div>💨 {ex.logAvgSac}: <strong>{st.avgSacLMin.toFixed(1)}</strong></div>
                        <div>📷 {ex.logTotalPhotos}: <strong>{st.totalPhotos}</strong></div>
                      </div>
                    </div>
                  );
                })()}
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
                  <input
                    type="search"
                    value={logSearch}
                    onChange={(e) => setLogSearch(e.target.value)}
                    placeholder={lang === 'ja' ? 'スポット・日付・器材・メモを検索...' : lang === 'fr' ? 'Rechercher site, date, équipement ou note...' : lang === 'en' ? 'Search site, date, gear, or notes...' : lang === 'zh-CN' ? '搜索潜点、日期、装备或备注...' : '搜尋潛點、日期、裝備或備註...'}
                    style={{ flex: '1 1 180px', padding: '6px 10px', borderRadius: 8, background: '#0f172a', border: '1px solid rgba(56,189,248,0.3)', color: '#fff', fontSize: '0.8rem' }}
                  />
                  <button
                    type="button"
                    className="chip-btn active"
                    onClick={() => {
                      const csv = exportDiveLogCsv(logbook);
                      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
                      const file = new File([blob], `PolarBearDiving_Logbook_${new Date().toISOString().slice(0, 10)}.csv`, { type: 'text/csv' });
                      if (navigator.canShare && navigator.canShare({ files: [file] })) {
                        navigator.share({ files: [file], title: 'PolarBearDiving Logbook' }).catch(() => {});
                        return;
                      }
                      const url = URL.createObjectURL(blob);
                      const a = document.createElement('a');
                      a.href = url;
                      a.download = `PolarBearDiving_Logbook_${new Date().toISOString().slice(0, 10)}.csv`;
                      document.body.appendChild(a);
                      a.click();
                      document.body.removeChild(a);
                      URL.revokeObjectURL(url);
                    }}
                  >
                    📥 {lang === 'ja' ? 'CSV 書き出し' : lang === 'fr' ? 'Exporter CSV' : lang === 'en' ? 'Export CSV' : lang === 'zh-CN' ? '导出 CSV' : '匯出 CSV'}
                  </button>
                  <button
                    type="button"
                    className="chip-btn"
                    onClick={() => {
                      const json = exportDiveLogJson(logbook);
                      const blob = new Blob([json], { type: 'application/json;charset=utf-8;' });
                      const url = URL.createObjectURL(blob);
                      const a = document.createElement('a');
                      a.href = url;
                      a.download = `PolarBearDiving_Logbook_${new Date().toISOString().slice(0, 10)}.json`;
                      document.body.appendChild(a);
                      a.click();
                      document.body.removeChild(a);
                      URL.revokeObjectURL(url);
                    }}
                  >
                    💾 {ex.logExportJson}
                  </button>
                </div>
                {logbook
                  .filter((item) => {
                    const q = logSearch.trim().toLowerCase();
                    if (!q) return true;
                    return (
                      item.siteName.toLowerCase().includes(q) ||
                      item.date.toLowerCase().includes(q) ||
                      (item.suitName ?? '').toLowerCase().includes(q) ||
                      (item.notes ?? '').toLowerCase().includes(q)
                    );
                  })
                  .map((item) => (
                  <div
                    key={item.id}
                    style={{
                      padding: '8px 10px',
                      borderRadius: 10,
                      background: 'rgba(15, 23, 42, 0.72)',
                      border: '1px solid rgba(56, 189, 248, 0.25)',
                      fontSize: '0.8rem',
                      color: '#e2e8f0',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700, color: '#7dd3fc' }}>
                      <span>#{item.diveNumber} · {item.siteName}</span>
                      <span>{item.score} pts</span>
                    </div>
                    <div style={{ marginTop: 5, color: '#cbd5e1', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(128px, 1fr))', gap: '4px 10px', fontSize: '0.76rem' }}>
                      <span>📅 {t.ui.logDate}: {item.date}</span>
                      <span>⏰ {t.ui.logTime}: {item.timeIn ?? '10:30'} → {item.timeOut ?? '--:--'}</span>
                      <span>🚤 {t.ui.logEntry}: {item.entryMethod ?? t.boatDive}</span>
                      <span>⏱️ {t.ui.logDuration}: {Math.floor(item.durationSec / 60)}m{Math.round(item.durationSec % 60)}s</span>
                      <span>📏 {t.ui.logMaxDepth}: {item.maxDepthM.toFixed(1)}m</span>
                      <span>📊 {t.ui.logAvgDepth}: {(item.avgDepthM ?? item.maxDepthM * 0.58).toFixed(1)}m</span>
                      <span>🫧 {t.ui.logPressure}: {Math.round(item.startBar ?? 200)} → {Math.round(item.remainingBar)} bar</span>
                      <span>💨 {t.ui.logSac}: {item.avgSacLMin.toFixed(1)} L/min</span>
                      <span>🦺 {t.ui.logSuit}: {item.suitName ?? t.ui.presetTropical}</span>
                      <span>⚖️ {t.ui.logBallast}: {(item.ballastKg ?? 5.5).toFixed(1)} kg</span>
                      <span>🌡️ {t.ui.logTemp}: {(item.waterTempC ?? 26).toFixed(1)}°C</span>
                      <span>👁️ {t.ui.logVisibility}: {item.visibilityM ?? 22} m</span>
                      <span>🌊 {t.ui.logCurrent}: {(item.currentSpeedMs ?? 0.3).toFixed(2)} m/s</span>
                      <span>🤿 {t.ui.logBuddy}: {item.buddyName ?? 'Buddy'}</span>
                    </div>
                    <div style={{ marginTop: 5, paddingTop: 4, borderTop: '1px dashed rgba(148, 163, 184, 0.25)', color: '#94a3b8', fontSize: '0.74rem' }}>
                      📝 {item.notes ?? `${t.ui.missionsLabel} ${item.missionsCompleted} · 📷 ${item.photoCount} ${ex.logPhotoUnit}`}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
      <EncyclopediaModal open={encyclopediaOpen} lang={lang} onClose={() => setEncyclopediaOpen(false)} />
      <WorldDiveMapModal
        open={worldMapOpen}
        lang={lang}
        onClose={() => setWorldMapOpen(false)}
        onSelectDiveSite={(newSite) => {
          onAddGeneratedSite?.(newSite);
          onChangeSite(newSite);
          setWorldMapOpen(false);
        }}
      />
      {progression && onUpdateProgression && (
        <AdminPanelModal
          open={adminOpen}
          lang={lang}
          onClose={() => setAdminOpen(false)}
          progression={progression}
          onUpdateProgression={onUpdateProgression}
          adminPhysics={adminPhysics}
          onChangeAdminPhysics={(next) => onChangeAdminPhysics?.(next)}
          logbook={logbook}
          extraSites={extraSites}
          onDeleteGeneratedSite={onDeleteGeneratedSite}
          onCreateGeneratedSite={(newSite) => {
            onAddGeneratedSite?.(newSite);
            onChangeSite(newSite);
          }}
        />
      )}
    </div>
  );
};
