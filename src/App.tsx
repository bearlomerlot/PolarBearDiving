import React, { Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { registerPlugin } from '@capacitor/core';

interface AppUpdaterNativePlugin {
  addListener?: (
    ev: 'updateProgress',
    cb: (d: { percent: number; downloadedMb?: number; totalMb?: number }) => void
  ) => Promise<{ remove: () => void }>;
  downloadAndInstall: (opts: { url: string }) => Promise<{ started?: boolean; needsPermission?: boolean }>;
}

const NativeAppUpdater = registerPlugin<AppUpdaterNativePlugin>('AppUpdater');
import {
  CERT_MAX_DEPTH_M,
  ControlInputs,
  CurrentChallengeLevel,
  CurrentChallengeState,
  CurrentStrengthLevel,
  CustomMapConfig,
  DivePlanConfig,
  DiverProfile,
  DiveSite,
  GearConfig,
  LeaderboardEntry,
  PhotoFilterMode,
  PhysicsState,
  RarityTier,
  SafetyStopState,
  SessionNitrogenState,
  SpawnedSpeciesInstance,
  UiFontMode,
} from './types/dive';
import { DIVE_SITES } from './data/diveSites';
import { EXPOSURE_SUITS } from './data/gear';
import {
  AdminPhysicsOverrides,
  DEFAULT_ADMIN_PHYSICS,
  computeCurrentResidualNitrogenMin,
  computeNeutralBcdLiters,
  computePressureGroup,
  computeRecommendedSurfaceIntervalMin,
  computeThermalWarning,
  createInitialPhysicsState,
  estimateRecommendedBallastKg,
  stepDivePhysics,
} from './engine/buoyancyPhysics';
import {
  computeCurrentSpeedMs,
  computeLightingState,
  computeWaterTemperatureC,
  generateSiteMarineLife,
} from './engine/environmentEngine';
import {
  getReefObstacles,
  getSeabedHeight,
  resolveDiverCollisions,
} from './engine/reefObstacles';
import { buildYouTube360EmbedUrl } from './scene/panoramaFactory';
import { PreDiveSetup } from './components/PreDiveSetup';
import type { DiveHighlightFrame, LivePhotoResult } from './scene/DiveSceneCanvas';
const DiveSceneCanvas = React.lazy(() =>
  import('./scene/DiveSceneCanvas')
    .then((m) => ({ default: m.DiveSceneCanvas }))
    .catch((err) => {
      // Auto-recover once if a cached index.html references an older hashed chunk after deploy
      try {
        if (!sessionStorage.getItem('chunk_reload_attempted')) {
          sessionStorage.setItem('chunk_reload_attempted', '1');
          window.location.reload();
        }
      } catch {
        // ignore storage errors
      }
      throw err;
    })
);
import { DiveHUD } from './components/DiveHUD';
import { TouchControls } from './components/TouchControls';
import { SpeciesLogModal } from './components/SpeciesLogModal';
import { PhotoMiniGameModal } from './components/PhotoMiniGameModal';
import { SafetyStopComputer } from './components/SafetyStopComputer';
import { BoatEntryStyle, EntryTransitionModal } from './components/EntryTransitionModal';
import { GameTutorialModal } from './components/GameTutorialModal';
import { DiveChartModal, DiveTrailPoint } from './components/DiveChartModal';
import { MaskClearingOverlay, MaskClearStage } from './components/MaskClearingOverlay';
import { RescueTrainingPanel } from './components/RescueTrainingPanel';
import { PadiSkillModal } from './components/PadiSkillModal';
import {
  RescueStage,
  RescueTrainingState,
  computeRescueRank,
  createInitialRescueState,
} from './engine/rescueEngine';
import {
  fetchSharedLeaderboard,
  getSavedGasUrl,
  saveGasUrl,
  submitScoreToGas,
} from './engine/leaderboardService';
import { audioHaptics } from './engine/audioHaptics';
import {
  DiveLogEntry,
  appendDiveLogEntry,
  loadDiveLogbook,
  loadPersistedNitrogen,
  savePersistedNitrogen,
} from './engine/diveLogbook';
import { DiveMission, generateDiveMissions } from './engine/diveMissions';
import { GpsPedometerController, GpsPedometerSnapshot } from './engine/gpsPedometerEngine';
import {
  FirebaseRoomConfig,
  MultiplayerRoomClient,
  MultiplayerSnapshot,
  RemoteDiverState,
  loadSavedFirebaseConfig,
} from './engine/multiplayerRoom';
import { isMobileOrTabletDevice } from './scene/underwaterShaders';
import {
  LanguageCode,
  TRANSLATIONS,
  formatSpeciesDisplayName,
  generateRandomFunnyName,
  getExtraUi,
} from './i18n/translations';
import { getLocalizedSiteInfo } from './i18n/siteTranslations';
import { getToastMsgs } from './i18n/toastI18n';
import { APP_BUILD_ID, APP_VERSION } from './version';
import {
  PlayerProgression,
  computeGearBonuses,
  loadProgression,
  saveProgression,
} from './engine/progressionStore';
import {
  drainOfflineLeaderboardQueue,
  queueOfflineLeaderboardEntry,
  recordTelemetryEvent,
} from './engine/telemetryQueue';
import { UnitSystem, loadUnitSystem, saveUnitSystem } from './engine/diveUnits';
import { recordSpeciesCapture } from './engine/speciesCaptureStore';
import { HAND_SIGNALS, HandSignalId } from './i18n/handSignalsI18n';

const LEADERBOARD_KEY = 'pelagic360_leaderboard_v1';

const DEFAULT_PROFILE: DiverProfile = {
  name: generateRandomFunnyName('zh-TW'),
  gender: 'male',
  certification: 'aow',
  heightCm: 175,
  weightKg: 72,
};

const DEFAULT_GEAR: GearConfig = {
  suitId: 'wetsuit-3mm',
  cylinderId: 'al80',
  ballastWeightKg: 6.0,
};

const EMPTY_CONTROLS: ControlInputs = {
  bcdInflate: false,
  bcdDeflate: false,
  drysuitInflate: false,
  drysuitDeflate: false,
  moveForward: false,
  moveBackward: false,
  turnLeft: false,
  turnRight: false,
  dpvEnabled: false,
  dpvSpeedLevel: 2,
  flashlightMode: 'off',
  kickStyle: 'frog',
};

const RARITY_RANK: Record<RarityTier, number> = {
  common: 1,
  uncommon: 2,
  rare: 3,
  legendary: 4,
};

function pickRandomCurrentChallenge(): CurrentChallengeState {
  const levels: { level: CurrentChallengeLevel; pts: number; surge: number }[] = [
    { level: 'mild', pts: 80, surge: 0.25 },
    { level: 'moderate', pts: 180, surge: 0.55 },
    { level: 'strong', pts: 320, surge: 0.9 },
    { level: 'washing-machine', pts: 550, surge: 1.35 },
  ];
  const chosen = levels[Math.floor(Math.random() * levels.length)];
  return {
    status: 'pending',
    level: chosen.level,
    neutralSecondsHeld: 0,
    targetSeconds: 30,
    rewardPoints: chosen.pts,
    verticalSurgeForce: chosen.surge,
  };
}

function loadLeaderboard(): LeaderboardEntry[] {
  try {
    const raw = localStorage.getItem(LEADERBOARD_KEY);
    return raw ? (JSON.parse(raw) as LeaderboardEntry[]) : [];
  } catch {
    return [];
  }
}

export const App: React.FC = () => {
  const [lang, setLang] = useState<LanguageCode>('zh-TW');
  const t = TRANSLATIONS[lang];

  const [mode, setMode] = useState<'setup' | 'diving'>('setup');
  const [profile, setProfile] = useState<DiverProfile>(DEFAULT_PROFILE);
  const [gear, setGear] = useState<GearConfig>(() => ({
    ...DEFAULT_GEAR,
    ballastWeightKg: estimateRecommendedBallastKg(DEFAULT_PROFILE, DEFAULT_GEAR),
  }));
  const [site, setSite] = useState<DiveSite>(
    () => DIVE_SITES.find((s) => s.isRandomSite) || DIVE_SITES[0]
  );
  const [plan, setPlan] = useState<DivePlanConfig>({
    entryMethod: 'boat',
    diveDate: new Date().toLocaleDateString('en-CA'),
    diveTime: '10:30',
    weather: 'sunny',
    buddyCount: 2,
    diverRole: 'participant',
    gpsModeEnabled: false,
    gameMode: 'standard',
  });
  const month = Math.max(1, Math.min(12, Number(plan.diveDate.split('-')[1]) || 7));

  const [controls, setControls] = useState<ControlInputs>(EMPTY_CONTROLS);
  const controlsRef = useRef<ControlInputs>(EMPTY_CONTROLS);
  const headingRef = useRef<number>(0);
  const pitchRef = useRef<number>(0);

  const [physics, setPhysics] = useState<PhysicsState>(() =>
    createInitialPhysicsState(
      DEFAULT_PROFILE,
      DEFAULT_GEAR,
      computeWaterTemperatureC(DIVE_SITES[0], 7, 3),
      'boat'
    )
  );
  const physicsRef = useRef<PhysicsState>(physics);
  const turnaroundWarnedRef = useRef<boolean>(false);
  const ndlWarnedRef = useRef<boolean>(false);
  const reserveWarnedRef = useRef<boolean>(false);

  const [sessionNitrogen, setSessionNitrogen] = useState<SessionNitrogenState>(() =>
    loadPersistedNitrogen<SessionNitrogenState>({
      diveCount: 0,
      residualNitrogenMin: 0,
      lastDiveEndMs: null,
      recommendedSitMin: 0,
      pressureGroup: 'A',
    })
  );

  const [speciesList, setSpeciesList] = useState<SpawnedSpeciesInstance[]>([]);
  const [logOpen, setLogOpen] = useState(false);
  const [selectedSpecies, setSelectedSpecies] = useState<SpawnedSpeciesInstance | null>(
    null
  );
  const [photoTarget, setPhotoTarget] = useState<SpawnedSpeciesInstance | null>(null);
  const [score, setScore] = useState(0);
  const scoreRef = useRef(0);
  const [rarestCatch, setRarestCatch] = useState<{ name: string; tier: RarityTier }>({
    name: '—',
    tier: 'common',
  });
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>(loadLeaderboard);
  const [gasUrl, setGasUrl] = useState<string>(getSavedGasUrl);
  const [gasSyncing, setGasSyncing] = useState(false);
  const [enableEntryCutscene, setEnableEntryCutscene] = useState(false);
  const [showEntryModal, setShowEntryModal] = useState(false);
  const [uiFontMode, setUiFontMode] = useState<UiFontMode>('young');
  const [isMuted, setIsMuted] = useState(false);
  const [progression, setProgression] = useState<PlayerProgression>(loadProgression);
  const [batterySaver, setBatterySaver] = useState(false);
  const [colorblindMode, setColorblindMode] = useState(false);
  const [useJoystick, setUseJoystick] = useState(false);
  const [thirdPerson, setThirdPerson] = useState(false);
  const [cleanPhotoMode, setCleanPhotoMode] = useState(false);
  const [unitSystem, setUnitSystem] = useState<UnitSystem>(loadUnitSystem);
  const [photoGalleryOpen, setPhotoGalleryOpen] = useState(false);
  const [highlightReel, setHighlightReel] = useState<DiveHighlightFrame[]>([]);
  const [diveTrail, setDiveTrail] = useState<DiveTrailPoint[]>([]);
  const lastTrailSampleSecRef = useRef<number>(-10);
  useEffect(() => {
    if (mode !== 'diving') {
      setCleanPhotoMode(false);
      setPhotoGalleryOpen(false);
      setHighlightReel([]);
    } else {
      setDiveTrail([]);
      lastTrailSampleSecRef.current = -10;
    }
  }, [mode]);
  const [updateInfo, setUpdateInfo] = useState<{
    version?: string;
    buildId: string;
    apkUrl: string;
    webUrl: string;
    changelog?: string[];
    changelogByLang?: Partial<Record<LanguageCode, string[]>>;
  } | null>(null);
  const [updateModalOpen, setUpdateModalOpen] = useState(false);
  const [checkingUpdate, setCheckingUpdate] = useState(false);

  const runVersionCheck = useCallback(async (manual: boolean) => {
    if (manual) setCheckingUpdate(true);
    try {
      const res = await fetch(
        `https://bearlomerlot.github.io/PolarBearDiving/version.json?t=${Date.now()}`,
        { cache: 'no-store' }
      );
      if (res.ok) {
        const data = (await res.json()) as {
          version?: string;
          buildId: string;
          apkUrl: string;
          webUrl: string;
          changelog?: string[];
          changelogByLang?: Partial<Record<LanguageCode, string[]>>;
        };
        if (data && data.buildId) {
          const hasNew = data.buildId !== APP_BUILD_ID;
          if (hasNew || manual) {
            setUpdateInfo(data);
            setUpdateModalOpen(true);
          }
        }
      } else if (manual) {
        setUpdateModalOpen(true);
      }
    } catch {
      if (manual) {
        setUpdateInfo({
          version: '2.1.0',
          buildId: APP_BUILD_ID,
          apkUrl: 'https://github.com/bearlomerlot/PolarBearDiving/releases/latest/download/PolarBearDiving.apk',
          webUrl: 'https://bearlomerlot.github.io/PolarBearDiving/',
          changelog: [],
        });
        setUpdateModalOpen(true);
      }
    } finally {
      if (manual) setCheckingUpdate(false);
    }
  }, []);

  // Auto-update listener (Service Worker for Web/PWA + version.json check for mobile APK & browsers)
  useEffect(() => {
    if ('serviceWorker' in navigator && (window.location.protocol === 'https:' || window.location.hostname === 'localhost')) {
      navigator.serviceWorker.register('./sw.js').then((reg) => {
        reg.update().catch(() => {});
      }).catch(() => {});
    }
    runVersionCheck(false);
    const onFocusCheck = () => runVersionCheck(false);
    window.addEventListener('focus', onFocusCheck);
    return () => window.removeEventListener('focus', onFocusCheck);
  }, [runVersionCheck]);
  const [customMap, setCustomMap] = useState<CustomMapConfig>({
    useCustomMap: false,
    currentStrength: 'moderate',
    currentPattern: 'with',
    visibilityM: 25,
  });

  useEffect(() => {
    document.documentElement.setAttribute('data-font-mode', uiFontMode);
    document.documentElement.lang = lang;
  }, [uiFontMode, lang]);

  const handleToggleMute = () => {
    const next = !isMuted;
    setIsMuted(next);
    audioHaptics.setMuted(next);
  };

  const handleRefreshLeaderboard = useCallback(async (overrideUrl?: string) => {
    const targetUrl = overrideUrl ?? gasUrl;
    if (!targetUrl.trim()) return;
    setGasSyncing(true);
    const remote = await fetchSharedLeaderboard(targetUrl);
    setGasSyncing(false);
    if (remote && remote.length > 0) {
      setLeaderboard(remote);
      try {
        localStorage.setItem(LEADERBOARD_KEY, JSON.stringify(remote));
      } catch {
        // ignore
      }
    }
  }, [gasUrl]);

  useEffect(() => {
    if (gasUrl.trim()) {
      handleRefreshLeaderboard(gasUrl);
    }
  }, []);

  const [currentChallenge, setCurrentChallenge] = useState<CurrentChallengeState>(() =>
    pickRandomCurrentChallenge()
  );
  const challengeRef = useRef<CurrentChallengeState>(currentChallenge);

  const [safetyStop, setSafetyStop] = useState<SafetyStopState>({
    phase: 'idle',
    remainingSeconds: 180,
    maxDepthReachedM: 8.0,
    inZone: false,
    dsmbChoice: 'orange',
    dsmbDeployed: false,
  });
  const safetyStopRef = useRef<SafetyStopState>(safetyStop);

  const [toast, setToast] = useState<string | null>(null);
  const [tutorialOpen, setTutorialOpen] = useState(false);
  const [chartOpen, setChartOpen] = useState(false);
  const lastTurtleTouchRef = useRef<number>(0);
  const [gyroEnabled, setGyroEnabled] = useState(() => isMobileOrTabletDevice());
  const [showYouTubeRef, setShowYouTubeRef] = useState(false);
  const [activeVideoIndex, setActiveVideoIndex] = useState(0);
  const [qualityMode, setQualityMode] = useState<'high' | 'eco'>(() =>
    isMobileOrTabletDevice() ? 'eco' : 'high'
  );
  const gpsTurnDeltaRef = useRef<number>(0);
  const gpsControllerRef = useRef<GpsPedometerController | null>(null);
  const capturePhotoRequestRef = useRef<((result: LivePhotoResult) => void) | null>(null);
  const sandKickActiveRef = useRef<boolean>(false);
  const nextEqualizeDepthRef = useRef<number>(3.5);
  const teddyPhotographedRef = useRef<boolean>(false);
  const padiExamUsedRef = useRef<boolean>(false);
  const activeSignalRef = useRef<{ id: string; atMs: number } | null>(null);
  const lastEqualizeAtMsRef = useRef<number>(0);
  const [padiExamDone, setPadiExamDone] = useState<boolean>(false);
  const [padiModalOpen, setPadiModalOpen] = useState<boolean>(false);
  const buddySignalUsedRef = useRef<Set<string>>(new Set());
  const [isInAppBrowser] = useState<boolean>(() =>
    typeof navigator !== 'undefined' && /LINE|FBAN|FBAV|Instagram|MicroMessenger/i.test(navigator.userAgent)
  );
  const [capturedPhotos, setCapturedPhotos] = useState<string[]>([]);
  const [headingDeg, setHeadingDeg] = useState<number>(0);
  const [photoFilter, setPhotoFilter] = useState<PhotoFilterMode>('natural');
  const [rescueState, setRescueState] = useState<RescueTrainingState>({
    stage: 'idle',
    elapsedSeconds: 0,
    safeAscentViolations: 0,
    breathsGiven: 0,
    victimPos: [5, -9, -12],
    distanceToVictimM: 10,
    rank: null,
  });
  const remotePeersRef = useRef<RemoteDiverState[]>([]);
  const multiplayerClientRef = useRef<MultiplayerRoomClient | null>(null);
  const [firebaseConfig, setFirebaseConfig] = useState<FirebaseRoomConfig>(() =>
    loadSavedFirebaseConfig()
  );
  const [multiplayer, setMultiplayer] = useState<MultiplayerSnapshot>({
    status: 'solo',
    roomCode: '',
    playerId: '',
    peers: [],
    errorMessage: null,
  });

  useEffect(() => {
    const client = new MultiplayerRoomClient((snap) => {
      remotePeersRef.current = snap.peers;
      setMultiplayer(snap);
    });
    multiplayerClientRef.current = client;
    const onUnload = () => client.leaveRoom();
    window.addEventListener('beforeunload', onUnload);
    return () => {
      window.removeEventListener('beforeunload', onUnload);
      client.leaveRoom();
    };
  }, []);
  const [buddyDistanceM, setBuddyDistanceM] = useState<number>(3.5);
  const [equalizeNeeded, setEqualizeNeeded] = useState<boolean>(false);
  const [equalizeUrgent, setEqualizeUrgent] = useState<boolean>(false);
  const equalizePendingDepthRef = useRef<number | null>(null);
  const [missions, setMissions] = useState<DiveMission[]>(() => generateDiveMissions(DIVE_SITES[0]));
  const [logbook, setLogbook] = useState<DiveLogEntry[]>(() => loadDiveLogbook());
  const [adminPhysics, setAdminPhysics] = useState<AdminPhysicsOverrides>(DEFAULT_ADMIN_PHYSICS);
  const [extraSites, setExtraSites] = useState<DiveSite[]>(() => {
    try {
      const raw = localStorage.getItem('polarbear_generated_sites_v1');
      return raw ? (JSON.parse(raw) as DiveSite[]) : [];
    } catch {
      return [];
    }
  });
  const [globalDiveCount, setGlobalDiveCount] = useState<number>(() => {
    try {
      const raw = localStorage.getItem('polarbear_global_dives_v1');
      return raw ? Math.max(0, Number(raw)) : 128; // baseline cross-device simulator dives
    } catch {
      return 128;
    }
  });
  const [trimLost, setTrimLost] = useState(false);
  const [drysuitLegGasHigh, setDrysuitLegGasHigh] = useState(false);
  const [sandKickWarning, setSandKickWarning] = useState(false);
  const [maskFogLevel, setMaskFogLevel] = useState(0);
  const [maskFloodLevel, setMaskFloodLevel] = useState(0);
  const [maskClearStage, setMaskClearStage] = useState<MaskClearStage>('none');
  const maskFogRef = useRef(0);
  const maskFloodRef = useRef(0);
  const maskStageRef = useRef<MaskClearStage>('none');
  const maskFloodTriggeredRef = useRef(false);
  const maskClearCooldownRef = useRef(0);
  const trimDriftSecRef = useRef(0);
  const drysuitLegGasRef = useRef(0);
  const safetyStopOutOfZoneSecRef = useRef(0);
  const photoSpeciesCountRef = useRef<Record<string, number>>({});
  const lastPhysAlertAtRef = useRef(0);
  const [apkDownloadPct, setApkDownloadPct] = useState<number | null>(null);
  const [apkDownloadDetail, setApkDownloadDetail] = useState<string>('');
  const [gpsSnapshot, setGpsSnapshot] = useState<GpsPedometerSnapshot>({
    status: 'idle',
    steps: 0,
    distanceM: 0,
    forwardDirection: 1,
    lastHeadingDeg: null,
    unlockedChunks: 0,
    errorReason: null,
    hasLiveGps: false,
    hasLiveMotion: false,
  });

  useEffect(() => {
    if (mode !== 'diving' || !plan.gpsModeEnabled) {
      gpsControllerRef.current?.stop();
      gpsControllerRef.current = null;
      return;
    }
    const reefObs = getReefObstacles(site, plan.entryMethod);
    const ctrl = new GpsPedometerController({
      onMoveStep: (deltaMeters, headingDeltaRad, unlockedChunks) => {
        if (headingDeltaRad !== 0) {
          gpsTurnDeltaRef.current += headingDeltaRad;
        }
        if (deltaMeters !== 0) {
          const prev = physicsRef.current;
          const h = headingRef.current;
          const fx = Math.sin(h);
          const fz = -Math.cos(h);
          const rawX = Math.max(-180, Math.min(180, prev.posX + fx * deltaMeters));
          const rawZ = Math.max(-180, Math.min(180, prev.posZ + fz * deltaMeters));
          const col = resolveDiverCollisions(
            rawX,
            rawZ,
            prev.depthM,
            site,
            plan.entryMethod,
            reefObs
          );
          const nextState: PhysicsState = {
            ...prev,
            posX: col.posX,
            posZ: col.posZ,
            depthM: col.depthM,
            distanceTraveledM: prev.distanceTraveledM + Math.abs(deltaMeters),
          };
          physicsRef.current = nextState;
          setPhysics(nextState);
        }
        if (unlockedChunks > 0) {
          const chunkMsg: Record<LanguageCode, string> = {
            'zh-TW': `🗺️ GPS/計步推進解鎖新海底區塊 #${unlockedChunks}`,
            'zh-CN': `🗺️ GPS/计步推进解锁新海底区块 #${unlockedChunks}`,
            ja: `🗺️ GPS・歩数連動で新エリア #${unlockedChunks} を解放！`,
            en: `🗺️ GPS/Pedometer unlocked new seabed sector #${unlockedChunks}`,
            fr: `🗺️ GPS/Podomètre : nouveau secteur sous-marin #${unlockedChunks} débloqué`,
          };
          setToast(chunkMsg[lang] ?? chunkMsg.en);
        }
      },
      onStatusChange: (snap) => setGpsSnapshot(snap),
    });
    gpsControllerRef.current = ctrl;
    ctrl.start();
    return () => {
      ctrl.stop();
      if (gpsControllerRef.current === ctrl) gpsControllerRef.current = null;
    };
  }, [mode, plan.gpsModeEnabled, site, plan.entryMethod]);

  const handleToggleGpsMode = useCallback(() => {
    setPlan((prev) => {
      const nextEnabled = !prev.gpsModeEnabled;
      const gpsMsg: Record<LanguageCode, string> = nextEnabled
        ? {
            'zh-TW': '📍 已切換至 GPS 計步探索模式（保留目前潛水進度）',
            'zh-CN': '📍 已切换至 GPS 计步探索模式（保留当前潜水进度）',
            ja: '📍 GPS・歩数探索モードに切り替えました（進行状況保持）',
            en: '📍 Switched to GPS + Pedometer mode (dive progress kept)',
            fr: '📍 Mode GPS + Podomètre activé (progression conservée)',
          }
        : {
            'zh-TW': '🎮 已切換回傳統按鈕控制模式（保留目前潛水進度）',
            'zh-CN': '🎮 已切换回传统按钮控制模式（保留当前潜水进度）',
            ja: '🎮 通常ボタン操作モードに切り替えました（進行状況保持）',
            en: '🎮 Switched to Touch Button mode (dive progress kept)',
            fr: '🎮 Mode boutons tactiles activé (progression conservée)',
          };
      setToast(gpsMsg[lang] ?? gpsMsg.en);
      return { ...prev, gpsModeEnabled: nextEnabled };
    });
  }, [lang]);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3600);
  }, []);

  // Daily first-dive login bonus (+100 Dive Coins)
  useEffect(() => {
    try {
      const today = new Date().toISOString().slice(0, 10);
      const lastBonus = localStorage.getItem('polarbear_daily_bonus_v1');
      if (lastBonus !== today) {
        localStorage.setItem('polarbear_daily_bonus_v1', today);
        setProgression((prev) => {
          const next = { ...prev, diveCoins: prev.diveCoins + 100 };
          saveProgression(next);
          return next;
        });
        showToast(getToastMsgs(lang).dailyBonus);
      }
    } catch {
      // ignore storage errors
    }
  }, [showToast]);

  // Android / Capacitor hardware backButton handler
  useEffect(() => {
    const onBackButton = (ev: Event) => {
      if (logOpen) {
        ev.preventDefault?.();
        setLogOpen(false);
      } else if (chartOpen) {
        ev.preventDefault?.();
        setChartOpen(false);
      } else if (showYouTubeRef) {
        ev.preventDefault?.();
        setShowYouTubeRef(false);
      } else if (tutorialOpen) {
        ev.preventDefault?.();
        setTutorialOpen(false);
      } else if (mode === 'diving') {
        ev.preventDefault?.();
        handleRequestEndDive();
      }
    };
    document.addEventListener('backbutton', onBackButton);
    const capApp = (window as unknown as { Capacitor?: { Plugins?: { App?: { addListener?: (ev: string, cb: () => void) => { remove?: () => void } } } } }).Capacitor?.Plugins?.App;
    const handle = capApp?.addListener?.('backButton', () => onBackButton(new Event('backbutton')));
    return () => {
      document.removeEventListener('backbutton', onBackButton);
      handle?.remove?.();
    };
  });

  const handleJoinRoom = useCallback(
    async (roomCode: string, cfg: FirebaseRoomConfig) => {
      setFirebaseConfig(cfg);
      const client = multiplayerClientRef.current;
      if (!client) return;
      const ok = await client.joinRoom(
        roomCode,
        {
          name: profile.name || 'Diver',
          x: physicsRef.current.posX,
          y: -physicsRef.current.depthM,
          z: physicsRef.current.posZ,
          headingRad: headingRef.current,
          kickStyle: controlsRef.current.kickStyle,
          gpsChunks: gpsSnapshot.unlockedChunks,
        },
        cfg
      );
      if (ok) {
        showToast(getToastMsgs(lang).roomJoined(roomCode.trim().toUpperCase()));
      } else {
        showToast(getToastMsgs(lang).roomFallback);
      }
    },
    [profile.name, gpsSnapshot.unlockedChunks, showToast, lang]
  );

  const handleLeaveRoom = useCallback(() => {
    multiplayerClientRef.current?.leaveRoom();
    showToast(getToastMsgs(lang).roomLeft);
  }, [showToast, lang]);

  const handleTurtleTouch = useCallback(() => {
    const now = performance.now();
    if (now - lastTurtleTouchRef.current < 3200) return;
    lastTurtleTouchRef.current = now;
    if (plan.gameMode !== 'zen') {
      scoreRef.current = Math.max(0, scoreRef.current - 100);
      setScore(scoreRef.current);
    }
    audioHaptics.triggerHaptic([60, 40, 60]);
    showToast(getToastMsgs(lang).turtlePenalty);
  }, [plan.gameMode, showToast, lang]);

  const updateControls = useCallback((patch: Partial<ControlInputs>) => {
    setControls((prev) => {
      const next = { ...prev, ...patch };
      controlsRef.current = next;
      return next;
    });
  }, []);

  const handleStartDive = () => {
    audioHaptics.startAmbientMusic();
    if (enableEntryCutscene) {
      setShowEntryModal(true);
    } else {
      handleCompleteEntry();
    }
  };

  const handleCompleteEntry = (boatStyle?: BoatEntryStyle) => {
    setShowEntryModal(false);
    const chosenVisM = customMap.useCustomMap
      ? customMap.visibilityM
      : Math.round(5 + Math.random() * 45);
    const strengthMap: Record<CurrentStrengthLevel, number> = {
      none: 0,
      weak: 0.25,
      moderate: 0.55,
      strong: 0.95,
      extreme: 1.45,
    };
    const activeSite: DiveSite = {
      ...site,
      visibilityM: chosenVisM,
      maxDepthM: customMap.useCustomMap ? CERT_MAX_DEPTH_M[profile.certification] : site.maxDepthM,
      baseCurrentSpeedMs: customMap.useCustomMap
        ? strengthMap[customMap.currentStrength]
        : site.baseCurrentSpeedMs,
      currentDirectionDeg: customMap.useCustomMap
        ? customMap.currentPattern === 'against'
          ? 180
          : 0
        : site.currentDirectionDeg,
    };
    setSite(activeSite);

    const seabedDepthAtOrigin = Math.max(
      2.5,
      activeSite.maxDepthM - 2 - getSeabedHeight(0, 0, activeSite, plan.entryMethod)
    );
    const startDepth =
      plan.entryMethod === 'shore'
        ? Math.min(1.4, Math.max(0.8, seabedDepthAtOrigin - 2.0))
        : Math.min(8.0, Math.max(2.2, seabedDepthAtOrigin - 2.4));
    const initialTemp = computeWaterTemperatureC(activeSite, month, startDepth);
    const carriedNitrogen = computeCurrentResidualNitrogenMin(sessionNitrogen);
    const initialPhys = createInitialPhysicsState(
      profile,
      gear,
      initialTemp,
      plan.entryMethod,
      carriedNitrogen
    );
    initialPhys.depthM = startDepth;
    if (initialTemp < 10 && gear.suitId === 'wetsuit-3mm') {
      showToast(getExtraUi(lang).thermalColdWarn);
    }
    physicsRef.current = initialPhys;
    setPhysics(initialPhys);
    setControls(EMPTY_CONTROLS);
    controlsRef.current = EMPTY_CONTROLS;
    setSpeciesList(generateSiteMarineLife(activeSite, month));
    setSelectedSpecies(null);
    setPhotoTarget(null);
    setLogOpen(false);
    setShowYouTubeRef(false);
    setActiveVideoIndex(0);
    let bwrafBonus = 0;
    try {
      if (sessionStorage.getItem('polarbear_bwraf_ok') === '1') {
        bwrafBonus = 30;
        sessionStorage.removeItem('polarbear_bwraf_ok');
      }
    } catch {
      // ignore
    }
    scoreRef.current = bwrafBonus;
    setScore(bwrafBonus);
    setRarestCatch({ name: '—', tier: 'common' });
    setMissions(generateDiveMissions(activeSite, lang));
    setEqualizeNeeded(false);
    nextEqualizeDepthRef.current = 3.5;
    teddyPhotographedRef.current = false;
    padiExamUsedRef.current = false;
    turnaroundWarnedRef.current = false;
    ndlWarnedRef.current = false;
    reserveWarnedRef.current = false;
    setPadiExamDone(false);
    buddySignalUsedRef.current = new Set();
    safetyStopOutOfZoneSecRef.current = 0;
    photoSpeciesCountRef.current = {};
    maskFogRef.current = 0;
    maskFloodRef.current = 0;
    maskStageRef.current = 'none';
    maskFloodTriggeredRef.current = false;
    maskClearCooldownRef.current = 0;
    setMaskFogLevel(0);
    setMaskFloodLevel(0);
    setMaskClearStage('none');
    setCapturedPhotos([]);
    setHighlightReel([]);
    setRescueState(
      plan.gameMode === 'rescue'
        ? createInitialRescueState()
        : {
            stage: 'idle',
            elapsedSeconds: 0,
            safeAscentViolations: 0,
            breathsGiven: 0,
            victimPos: [5, -9, -12],
            distanceToVictimM: 10,
            rank: null,
          }
    );

    const freshChallenge = pickRandomCurrentChallenge();
    challengeRef.current = freshChallenge;
    setCurrentChallenge(freshChallenge);

    const freshSafety: SafetyStopState = {
      phase: 'idle',
      remainingSeconds: 180,
      maxDepthReachedM: 8.0,
      inZone: false,
      dsmbChoice: 'orange',
      dsmbDeployed: false,
    };
    safetyStopRef.current = freshSafety;
    setSafetyStop(freshSafety);

    setMode('diving');
    audioHaptics.playBcdHiss(false);
    const ex = getExtraUi(lang);
    if (boatStyle === 'giant-stride') {
      showToast(`${ex.strideDone} (${ex.visLabel} ${chosenVisM}m)`);
    } else if (boatStyle === 'back-roll') {
      showToast(`${ex.backRollDone} (${ex.visLabel} ${chosenVisM}m)`);
    } else {
      showToast(`${plan.entryMethod === 'boat' ? t.boatEntryToast : t.shoreEntryToast} (${ex.visLabel} ${chosenVisM}m)`);
    }
  };

  /** Triggers the 5m / 3-minute safety stop flow instead of exiting immediately */
  const handleRequestEndDive = () => {
    const next: SafetyStopState = {
      ...safetyStopRef.current,
      phase: 'guiding',
      remainingSeconds: 180,
    };
    safetyStopRef.current = next;
    setSafetyStop(next);
    showToast(getExtraUi(lang).prepSafetyStop);
  };

  const handleCancelSafetyStop = () => {
    const next: SafetyStopState = {
      ...safetyStopRef.current,
      phase: 'idle',
      remainingSeconds: 180,
    };
    safetyStopRef.current = next;
    setSafetyStop(next);
  };

  const handleSelectDsmb = (color: SafetyStopState['dsmbChoice']) => {
    const next: SafetyStopState = {
      ...safetyStopRef.current,
      dsmbChoice: color,
      dsmbDeployed: color === 'none' ? false : safetyStopRef.current.dsmbDeployed,
    };
    safetyStopRef.current = next;
    setSafetyStop(next);
  };

  const handleDeployDsmb = () => {
    if (safetyStopRef.current.dsmbDeployed || safetyStopRef.current.dsmbChoice === 'none') return;
    if (Math.abs(physicsRef.current.verticalVelocityMs) > 0.25) {
      showToast(getToastMsgs(lang).dsmbNeedNeutral);
      return;
    }
    const next: SafetyStopState = {
      ...safetyStopRef.current,
      dsmbDeployed: true,
    };
    safetyStopRef.current = next;
    setSafetyStop(next);
    scoreRef.current += 150;
    setScore(Math.round(scoreRef.current));
    showToast(getToastMsgs(lang).dsmbSuccess);
  };

  const handleExitDive = () => {
    setGlobalDiveCount((prev) => {
      const next = prev + 1;
      try {
        localStorage.setItem('polarbear_global_dives_v1', String(next));
      } catch {
        // ignore
      }
      return next;
    });
    const finalScore = Math.round(scoreRef.current);
    if (finalScore > 0 || rarestCatch.name !== '—') {
      const entry: LeaderboardEntry = {
        id: `${Date.now()}`,
        diverName: profile.name.trim() || 'Diver',
        totalScore: finalScore,
        rarestSpeciesName: rarestCatch.name,
        rarestTier: rarestCatch.tier,
        siteName: `${site.name} [${plan.gameMode === 'rescue' ? 'Rescue' : site.climate}]`,
        date: plan.diveDate,
      };
      const nextBoard = [...leaderboard, entry]
        .sort((a, b) => {
          const rDiff = RARITY_RANK[b.rarestTier] - RARITY_RANK[a.rarestTier];
          return rDiff !== 0 ? rDiff : b.totalScore - a.totalScore;
        })
        .slice(0, 10);
      setLeaderboard(nextBoard);
      try {
        localStorage.setItem(LEADERBOARD_KEY, JSON.stringify(nextBoard));
      } catch {
        // Ignore storage quota errors
      }
      if (gasUrl.trim()) {
        const queued = drainOfflineLeaderboardQueue();
        queued.forEach((q) => submitScoreToGas(gasUrl, q).catch(() => {}));
        submitScoreToGas(gasUrl, entry)
          .then((remote) => {
            if (remote && remote.length > 0) setLeaderboard(remote);
          })
          .catch(() => queueOfflineLeaderboardEntry(entry));
      } else {
        queueOfflineLeaderboardEntry(entry);
      }
    }
    const earnedCoins = Math.max(10, Math.round(finalScore / 10));
    const nextProg: PlayerProgression = {
      ...progression,
      diveCoins: progression.diveCoins + earnedCoins,
      bestDepthM: Math.max(progression.bestDepthM, safetyStopRef.current.maxDepthReachedM),
      bestScore: Math.max(progression.bestScore, finalScore),
    };
    setProgression(nextProg);
    saveProgression(nextProg);
    recordTelemetryEvent({
      totalDives: 1,
      totalMinutes: Math.round(physicsRef.current.elapsedSeconds / 60),
      safetyStopsCompleted: safetyStopRef.current.phase === 'completed' ? 1 : 0,
    });
    const finalNitrogenMin = physicsRef.current.nitrogenMinutes;
    const recSitMin = computeRecommendedSurfaceIntervalMin(
      finalNitrogenMin,
      safetyStopRef.current.maxDepthReachedM
    );
    setSessionNitrogen((prev) => {
      const nextNit: SessionNitrogenState = {
        diveCount: prev.diveCount + 1,
        residualNitrogenMin: finalNitrogenMin,
        lastDiveEndMs: Date.now(),
        recommendedSitMin: recSitMin,
        pressureGroup: computePressureGroup(finalNitrogenMin),
      };
      savePersistedNitrogen(nextNit);
      return nextNit;
    });
    showToast(
      lang === 'en'
        ? `${plan.entryMethod === 'boat' ? t.exitConfirmBoat : t.exitConfirmShore} · Recommended Surface Interval: ${recSitMin} min`
        : lang === 'fr'
          ? `${plan.entryMethod === 'boat' ? t.exitConfirmBoat : t.exitConfirmShore} · Intervalle de surface recommandé : ${recSitMin} min`
          : lang === 'ja'
            ? `${plan.entryMethod === 'boat' ? t.exitConfirmBoat : t.exitConfirmShore} · 推奨水面休息：${recSitMin} 分`
            : lang === 'zh-CN'
              ? `${plan.entryMethod === 'boat' ? t.exitConfirmBoat : t.exitConfirmShore} · 建议水面休息 ${recSitMin} 分钟`
              : `${plan.entryMethod === 'boat' ? t.exitConfirmBoat : t.exitConfirmShore} · 建議水面休息 ${recSitMin} 分鐘`
    );
    const consumedBar = Math.max(1, 200 - physicsRef.current.tankPressureBar);
    const cylLiters = gear.cylinderId === 'steel-hp100' ? 12.9 : 11.1;
    const durationMin = Math.max(0.25, physicsRef.current.elapsedSeconds / 60);
    const avgAta = Math.max(1.2, 1 + (safetyStopRef.current.maxDepthReachedM * 0.5) / 10);
    const avgSacLMin = (consumedBar * cylLiters) / (durationMin * avgAta);
    const startPressureBar = Math.round(physicsRef.current.tankPressureBar + consumedBar);
    const [hh, mm] = plan.diveTime.split(':').map((n) => Number(n) || 0);
    const totalOutMin = hh * 60 + mm + Math.max(1, Math.round(durationMin));
    const timeOutStr = `${String(Math.floor(totalOutMin / 60) % 24).padStart(2, '0')}:${String(totalOutMin % 60).padStart(2, '0')}`;
    const avgDepthM = Math.max(3, Math.round(safetyStopRef.current.maxDepthReachedM * 0.58 * 10) / 10);
    const suitLabel =
      gear.suitId === 'drysuit'
        ? t.ui.presetCold
        : gear.suitId === 'wetsuit-5mm'
          ? t.ui.presetDrift
          : t.ui.presetTropical;

    setLogbook(
      appendDiveLogEntry({
        date: plan.diveDate,
        timeIn: plan.diveTime,
        timeOut: timeOutStr,
        siteName: getLocalizedSiteInfo(site, lang).name,
        entryMethod: plan.entryMethod === 'shore' ? t.shoreDive : t.boatDive,
        maxDepthM: safetyStopRef.current.maxDepthReachedM,
        avgDepthM,
        durationSec: physicsRef.current.elapsedSeconds,
        avgSacLMin,
        startBar: startPressureBar,
        remainingBar: physicsRef.current.tankPressureBar,
        ballastKg: gear.ballastWeightKg,
        suitName: suitLabel,
        waterTempC: Math.round(physicsRef.current.waterTempC * 10) / 10,
        visibilityM: site.visibilityM,
        currentSpeedMs: site.baseCurrentSpeedMs,
        buddyName: plan.buddyCount > 0 ? `Buddy x${plan.buddyCount}` : 'Solo',
        notes:
          lang === 'en'
            ? `Spotted ${speciesList.filter((s) => s.discovered).length} species · ${capturedPhotos.length} photos`
            : lang === 'fr'
              ? `${speciesList.filter((s) => s.discovered).length} espèces observées · ${capturedPhotos.length} photos`
              : lang === 'ja'
                ? `発見生物 ${speciesList.filter((s) => s.discovered).length} 種 · 撮影 ${capturedPhotos.length} 枚`
                : lang === 'zh-CN'
                  ? `发现生物 ${speciesList.filter((s) => s.discovered).length} 种 · 拍摄 ${capturedPhotos.length} 张`
                  : `發現生物 ${speciesList.filter((s) => s.discovered).length} 種 · 拍攝 ${capturedPhotos.length} 張`,
        score: scoreRef.current,
        missionsCompleted: missions.filter((m) => m.completed).length,
        photoCount: capturedPhotos.length,
      })
    );
    audioHaptics.stopAmbientMusic();
    setMode('setup');
  };

  const effectiveMaxDepthM = Math.min(site.maxDepthM, CERT_MAX_DEPTH_M[profile.certification]);

  // Real-time physics, continuous neutral-buoyancy scoring, 60s current challenge & low-visibility event loop
  useEffect(() => {
    if (mode !== 'diving') return;

    let rafId = 0;
    let lastTime = performance.now();
    let lastUiSync = 0;
    let lastCollisionAt = 0;
    const onVisChange = () => {
      lastTime = performance.now();
    };
    document.addEventListener('visibilitychange', onVisChange);
    const currentSpeedMs = customMap.useCustomMap
      ? site.baseCurrentSpeedMs
      : computeCurrentSpeedMs(site, month);
    const reefObstacles = getReefObstacles(site, plan.entryMethod);
    let wasLowVis = false;

    const tick = (now: number) => {
      rafId = requestAnimationFrame(tick);
      const dt = Math.min(0.1, (now - lastTime) / 1000);
      lastTime = now;

      const prev = physicsRef.current;
      const elapsed = prev.elapsedSeconds;

      // Custom map directional/vertical current patterns & intermittent Japanese shark-site currents
      let effectiveCurrentDir = site.currentDirectionDeg;
      let effectiveCurrentSpeedMs = currentSpeedMs;
      let customVerticalSurge = 0;
      if (customMap.useCustomMap && currentSpeedMs > 0) {
        if (customMap.currentPattern === 'up-down') {
          customVerticalSurge = Math.sin(elapsed * 0.55) * currentSpeedMs * 1.1;
        } else if (customMap.currentPattern === 'washing-machine') {
          effectiveCurrentDir = (elapsed * 35) % 360;
          customVerticalSurge =
            (Math.sin(elapsed * 1.3) + 0.55 * Math.cos(elapsed * 2.1)) * currentSpeedMs * 1.15;
        }
      } else if (site.id === 'mikomoto-hammerheads') {
        const pulse = 0.5 + 0.5 * Math.sin(elapsed * 0.24 + Math.cos(elapsed * 0.11));
        effectiveCurrentSpeedMs = currentSpeedMs * (0.55 + pulse * 0.9);
        effectiveCurrentDir = (site.currentDirectionDeg + Math.sin(elapsed * 0.18) * 55 + 360) % 360;
        customVerticalSurge = Math.sin(elapsed * 0.42) * 0.35;
      } else if (site.id === 'tateyama-shark-scramble') {
        const pulse = 0.5 + 0.5 * Math.sin(elapsed * 0.2);
        effectiveCurrentSpeedMs = currentSpeedMs * (0.6 + pulse * 0.75);
        effectiveCurrentDir = (site.currentDirectionDeg + Math.sin(elapsed * 0.15) * 35 + 360) % 360;
        customVerticalSurge = Math.sin(elapsed * 0.33) * 0.22;
      }

      // Sudden low-visibility turbidity windows (35-55s and 105-125s)
      const lowVisibilityActive =
        (elapsed >= 35 && elapsed <= 55) || (elapsed >= 105 && elapsed <= 125);
      if (lowVisibilityActive && !wasLowVis) {
        showToast(getExtraUi(lang).lowVisAlert);
      }
      wasLowVis = lowVisibilityActive;

      const hasLightIfRequired =
        !lowVisibilityActive || controlsRef.current.flashlightMode !== 'off';

      // Continuous scoring while holding Neutral Buoyancy Zone (-0.55..+0.55 kg): +5 pts/sec
      if (prev.buoyancyState === 'Neutral' && hasLightIfRequired) {
        scoreRef.current += 5 * dt;
      }

      // 60-second ocean current challenge (hold Neutral buoyancy for 30s)
      const ch = challengeRef.current;
      let surgeVerticalMs = 0;
      if (ch.status === 'pending' && elapsed >= 60) {
        ch.status = 'active';
        showToast(
          ch.level === 'washing-machine'
            ? lang === 'en'
              ? '🌀 Washing-machine turbulence! Hold neutral buoyancy for 30s (+550 pts)'
              : lang === 'fr'
                ? '🌀 Turbulences violentes ! Maintenez la flottabilité neutre 30 s (+550 pts)'
                : lang === 'ja'
                  ? '🌀 洗濯機ダウンカレント発生！30秒間中性浮力を維持 (+550 pts)'
                  : lang === 'zh-CN'
                    ? '🌀 遭遇洗衣机乱流！请维持中性浮力 30 秒 (+550分)'
                    : '🌀 遭遇洗衣機亂流！請維持中性浮力 30 秒 (+550分)'
            : `${getExtraUi(lang).currentEncounterToast} (${ch.level}) (+${ch.rewardPoints})`
        );
      } else if (ch.status === 'active') {
        // Washing machine oscillates up and down; others push steadily up or down
        surgeVerticalMs =
          ch.level === 'washing-machine'
            ? Math.sin(elapsed * 2.1) * ch.verticalSurgeForce
            : Math.sin(elapsed * 0.5) >= 0
              ? ch.verticalSurgeForce
              : -ch.verticalSurgeForce;

        const hasLightIfRequired =
          !lowVisibilityActive || controlsRef.current.flashlightMode !== 'off';
        if (prev.buoyancyState === 'Neutral' && hasLightIfRequired) {
          ch.neutralSecondsHeld += dt;
          if (ch.neutralSecondsHeld >= ch.targetSeconds) {
            ch.status = 'completed';
            scoreRef.current += ch.rewardPoints;
            setScore(scoreRef.current);
            audioHaptics.playDiscoveryChime();
            showToast(getToastMsgs(lang).currentHeld(ch.rewardPoints));
          }
        }
      }

      const waterTempC = computeWaterTemperatureC(site, month, prev.depthM);
      const { ambientLight, isNightDive } = computeLightingState(
        site,
        prev.depthM,
        plan.diveTime,
        plan.weather
      );

      const stepControls = { ...controlsRef.current };
      let autoPrev = prev;
      if (plan.gameMode === 'zen') {
        // Zen Mode Auto-Cruise & Buoyancy Trim Autopilot for hands-free coaching showcase
        const hasManualInput =
          stepControls.moveForward ||
          stepControls.moveBackward ||
          stepControls.bcdInflate ||
          stepControls.bcdDeflate;
        if (!hasManualInput) {
          stepControls.moveForward = true;
          stepControls.kickStyle = 'frog';
          headingRef.current += dt * 0.08;
          const idealBcd = computeNeutralBcdLiters({
            profile,
            gear,
            depthM: prev.depthM,
            drysuitAirLiters: prev.drysuitAirLiters,
            tankPressureBar: prev.tankPressureBar,
          });
          autoPrev = {
            ...prev,
            bcdAirLiters: prev.bcdAirLiters + (idealBcd - prev.bcdAirLiters) * Math.min(1, dt * 1.6),
            effectiveBcdAirLiters:
              prev.effectiveBcdAirLiters + (idealBcd - prev.effectiveBcdAirLiters) * Math.min(1, dt * 1.6),
          };
        }
      }

      const gearBonuses = computeGearBonuses(progression);
      const rawNext = stepDivePhysics({
        state: autoPrev,
        profile,
        gear,
        controls: stepControls,
        dt,
        maxDepthM: effectiveMaxDepthM,
        headingRad: headingRef.current,
        pitchRad: pitchRef.current,
        currentSpeedMs: effectiveCurrentSpeedMs,
        currentDirectionDeg: effectiveCurrentDir,
        waterTempC,
        ambientLight,
        isNightDive,
        lowVisibilityActive,
        surgeVerticalMs: surgeVerticalMs + customVerticalSurge,
        altitudeM: site.altitudeM,
        isFreshwater: site.isFreshwater,
        adminOverrides: {
          ...adminPhysics,
          gearSpeedMult: gearBonuses.speedMult,
          gearSacMult: gearBonuses.sacMult,
          gearBatteryDrainMult: gearBonuses.batteryDrainMult,
          gearCurrentResistMult: gearBonuses.currentResistMult,
          gearNdlMult: gearBonuses.ndlMult,
          gearTrimStabilityMult: gearBonuses.trimStabilityMult,
          gearTurnRateMult: gearBonuses.turnRateMult,
        },
      });

      const col = resolveDiverCollisions(
        rawNext.posX,
        rawNext.posZ,
        rawNext.depthM,
        site,
        plan.entryMethod,
        reefObstacles
      );

      if (col.collided && now - lastCollisionAt > 1600) {
        lastCollisionAt = now;
        scoreRef.current = Math.max(0, scoreRef.current - 25);
        setScore(scoreRef.current);
        audioHaptics.triggerHaptic([40, 30, 40]);
        showToast(getToastMsgs(lang).reefCollision);
      }

      const next: PhysicsState = col.collided
        ? {
            ...rawNext,
            posX: col.posX,
            posZ: col.posZ,
            depthM: col.depthM,
            verticalVelocityMs: 0,
          }
        : rawNext;

      if (plan.gameMode === 'zen') {
        next.tankPressureBar = 200;
        next.lowAirWarning = 'none';
      }

      if (next.flashlightBattery <= 0 && controlsRef.current.flashlightMode !== 'off') {
        controlsRef.current = { ...controlsRef.current, flashlightMode: 'off' };
        setControls((c) => ({ ...c, flashlightMode: 'off' }));
        audioHaptics.triggerHaptic([35, 35]);
        showToast(getToastMsgs(lang).torchEmpty);
      }

      if (now - lastPhysAlertAtRef.current > 4500) {
        if (next.po2Critical) {
          lastPhysAlertAtRef.current = now;
          showToast(getToastMsgs(lang).cnsDanger);
          audioHaptics.triggerHaptic([60, 40, 60]);
        } else if (next.outOfAirEmergency) {
          lastPhysAlertAtRef.current = now;
          showToast(getToastMsgs(lang).airCritical);
          audioHaptics.triggerHaptic([80, 40, 80]);
        } else if (next.drysuitSqueeze) {
          lastPhysAlertAtRef.current = now;
          showToast(getToastMsgs(lang).drysuitSqueeze);
        } else if (next.forcedDecompHold) {
          lastPhysAlertAtRef.current = now;
          showToast(getToastMsgs(lang).ascentProtected);
        } else if (next.depthM > effectiveMaxDepthM + 0.5 && plan.gameMode !== 'zen') {
          lastPhysAlertAtRef.current = now;
          showToast(getToastMsgs(lang).maxCertDepthWarn(effectiveMaxDepthM));
        } else if (
          !turnaroundWarnedRef.current &&
          next.tankPressureBar <= 135 &&
          plan.gameMode !== 'zen'
        ) {
          turnaroundWarnedRef.current = true;
          lastPhysAlertAtRef.current = now;
          const turnaroundMsg: Record<LanguageCode, string> = {
            'zh-TW': '⛽ PADI 三分之一原則：氣壓已達 135 bar 折返點，請開始規劃回程與安全停留！',
            'zh-CN': '⛽ PADI 三分之一原则：气压已达 135 bar 折返点，请开始规划返程与安全停留！',
            ja: '⛽ PADI 1/3ルール：残圧 135 bar（折り返し圧）に到達しました。帰路と安全停止を計画してください！',
            en: '⛽ PADI Rule of Thirds: 135 bar turnaround pressure reached — begin heading back & plan your safety stop!',
            fr: '⛽ Règle des tiers PADI : 135 bar atteints (pression de demi-tour) — amorcez le retour et le palier !',
          };
          showToast(turnaroundMsg[lang] ?? turnaroundMsg.en);
          audioHaptics.triggerHaptic([30, 30]);
        } else if (
          !ndlWarnedRef.current &&
          next.ndlMinutes <= 5 &&
          plan.gameMode !== 'zen'
        ) {
          ndlWarnedRef.current = true;
          lastPhysAlertAtRef.current = now;
          const ndlMsg: Record<LanguageCode, string> = {
            'zh-TW': '⏱️ PADI 免減壓極限警告：NDL 僅剩 ≤ 5 分鐘，請緩慢上升至較淺水域！',
            'zh-CN': '⏱️ PADI 免减压极限警告：NDL 仅剩 ≤ 5 分钟，请缓慢上升至较浅水域！',
            ja: '⏱️ PADI NDL 警告：無減圧限界まで残り 5 分以下です。ゆっくり浅場へ浮上してください！',
            en: '⏱️ PADI NDL Alert: ≤ 5 min No-Decompression Limit remaining — ascend slowly to shallower water!',
            fr: '⏱️ Alerte LND PADI : ≤ 5 min avant décompression — remontez lentement vers une zone moins profonde !',
          };
          showToast(ndlMsg[lang] ?? ndlMsg.en);
          audioHaptics.triggerHaptic([40, 30, 40]);
        } else if (
          !reserveWarnedRef.current &&
          next.tankPressureBar <= 50 &&
          plan.gameMode !== 'zen'
        ) {
          reserveWarnedRef.current = true;
          lastPhysAlertAtRef.current = now;
          const reserveMsg: Record<LanguageCode, string> = {
            'zh-TW': '🔴 PADI 備用氣源警告：殘壓已降至 50 bar，請立即執行安全停留並結束潛水！',
            'zh-CN': '🔴 PADI 备用气源警告：残压已降至 50 bar，请立即执行安全停留并结束潜水！',
            ja: '🔴 PADI リザーブ残圧警告：残圧 50 bar 以下です。直ちに安全停止へ移行してください！',
            en: '🔴 PADI Reserve Air Alert: 50 bar reached — ascend to 5m safety stop & end dive now!',
            fr: '🔴 Alerte Réserve PADI : 50 bar atteints — amorcez le palier à 5m et terminez la plongée !',
          };
          showToast(reserveMsg[lang] ?? reserveMsg.en);
          audioHaptics.triggerHaptic([80, 40, 80]);
        }
      }

      if (next.dpvBattery <= 0 && controlsRef.current.dpvEnabled) {
        controlsRef.current = { ...controlsRef.current, dpvEnabled: false };
        setControls((c) => ({ ...c, dpvEnabled: false }));
        audioHaptics.triggerHaptic([35, 35]);
        showToast(getToastMsgs(lang).dpvEmpty);
      }

      physicsRef.current = next;
      setHeadingDeg(Math.round((((headingRef.current * 180) / Math.PI) % 360 + 360) % 360));
      multiplayerClientRef.current?.updateLocalState({
        name: profile.name || 'Diver',
        x: next.posX,
        y: -next.depthM,
        z: next.posZ,
        headingRad: headingRef.current,
        kickStyle: controlsRef.current.kickStyle,
        gpsChunks: gpsSnapshot.unlockedChunks,
      });

      // Sand-kick penalty: flutter-kicking near sandy seabed without neutral buoyancy stirs up sand (-15 pts)
      const seabedY = -site.maxDepthM + 2 + getSeabedHeight(next.posX, next.posZ, site, plan.entryMethod);
      const clearanceM = -next.depthM - seabedY;
      const isStirringSand =
        plan.gameMode !== 'zen' &&
        clearanceM < 2.3 &&
        controlsRef.current.kickStyle === 'flutter' &&
        (controlsRef.current.moveForward || next.forwardSpeedMs > 0.3) &&
        next.buoyancyState !== 'Neutral';
      sandKickActiveRef.current = isStirringSand;
      setSandKickWarning(isStirringSand);
      if (isStirringSand && now - lastCollisionAt > 2200) {
        lastCollisionAt = now;
        scoreRef.current = Math.max(0, scoreRef.current - 15);
        setScore(scoreRef.current);
        audioHaptics.triggerHaptic([35, 25, 35]);
        showToast(getToastMsgs(lang).sandKick);
      }

      // Standard mode Trim drift (slowed significantly by trim stability gear!)
      if (plan.gameMode === 'standard') {
        if (controlsRef.current.moveForward || controlsRef.current.moveBackward) {
          trimDriftSecRef.current += dt / gearBonuses.trimStabilityMult;
        }
        if (trimDriftSecRef.current >= 75) {
          setTrimLost(true);
        }
        if (EXPOSURE_SUITS[gear.suitId]?.isDrysuit) {
          drysuitLegGasRef.current = Math.min(1, drysuitLegGasRef.current + dt * 0.015);
          if (drysuitLegGasRef.current >= 0.68) {
            setDrysuitLegGasHigh(true);
          }
        }
        // Gradual mask fogging (4.25x rarer + 150s calm cooldown after clearing + instant defog button at 14% fog!)
        if (maskClearCooldownRef.current > 0) {
          maskClearCooldownRef.current = Math.max(0, maskClearCooldownRef.current - dt);
        } else if (maskStageRef.current === 'none') {
          const fogRate = 0.0020 * dt * gearBonuses.maskFogResistMult;
          maskFogRef.current = Math.min(0.78, maskFogRef.current + fogRate);
          if (maskFogRef.current >= 0.14) {
            maskStageRef.current = 'fog-crack';
            setMaskClearStage('fog-crack');
            audioHaptics.triggerHaptic([25, 25]);
          }
          // Periodic mask flooding event once around 210s (3.5 min)
          if (!maskFloodTriggeredRef.current && elapsed >= 210 && next.depthM > 2.5) {
            maskFloodTriggeredRef.current = true;
            maskFloodRef.current = 0.72;
            maskStageRef.current = 'flood-remove';
            setMaskFloodLevel(0.72);
            setMaskClearStage('flood-remove');
            audioHaptics.triggerHaptic([55, 30, 55]);
          }
        } else if (maskStageRef.current === 'fog-crack') {
          const fogRate = 0.0018 * dt * gearBonuses.maskFogResistMult;
          maskFogRef.current = Math.min(0.78, maskFogRef.current + fogRate);
        } else if (maskStageRef.current.startsWith('flood-')) {
          maskFloodRef.current = Math.min(0.84, maskFloodRef.current + dt * 0.02);
        }
      }

      // E1 + E3: Mandatory PADI Ear Equalization check + voice/ear-squeeze alert
      if (next.depthM >= nextEqualizeDepthRef.current && nextEqualizeDepthRef.current <= 10.5) {
        setEqualizeNeeded(true);
        if (equalizePendingDepthRef.current === null) {
          equalizePendingDepthRef.current = next.depthM;
        }
        nextEqualizeDepthRef.current += 3.0;
      }
      if (equalizePendingDepthRef.current !== null && next.depthM >= equalizePendingDepthRef.current + 2.0) {
        setEqualizeUrgent(true);
        next.depthM = Math.min(next.depthM, equalizePendingDepthRef.current + 2.2);
        if (now - lastCollisionAt > 2400) {
          lastCollisionAt = now;
          audioHaptics.playEarSqueezeAlert();
          const eqVoice: Record<LanguageCode, string> = {
            'zh-TW': '請立即做耳壓平衡',
            'zh-CN': '请立即做耳压平衡',
            ja: '今すぐ耳抜きをしてください',
            en: 'Equalize your ears now',
            fr: 'Équilibrez vos oreilles maintenant',
          };
          audioHaptics.speakDiveAlert(eqVoice[lang] ?? eqVoice.en, lang);
          showToast(getToastMsgs(lang).equalizeForced);
        }
      }

      // E3: Localized 5-language Voice Alert for critical PO2 / NDL / Ascent Rate
      if (plan.gameMode !== 'zen') {
        if (next.po2Warning) {
          const v: Record<LanguageCode, string> = {
            'zh-TW': '氧分壓過高，請上浮',
            'zh-CN': '氧分压过高，请上浮',
            ja: '酸素分圧が高すぎます、浮上してください',
            en: 'High oxygen partial pressure, ascend now',
            fr: 'Pression partielle d’oxygène élevée, remontez',
          };
          audioHaptics.speakDiveAlert(v[lang] ?? v.en, lang);
        } else if (next.ndlMinutes <= 3) {
          const v: Record<LanguageCode, string> = {
            'zh-TW': '免減壓極限將歸零',
            'zh-CN': '免减压极限将归零',
            ja: '無減圧限界が近づいています',
            en: 'No decompression limit approaching zero',
            fr: 'Limite de non-décompression presque atteinte',
          };
          audioHaptics.speakDiveAlert(v[lang] ?? v.en, lang);
        } else if (next.ascentRateAlert) {
          const v: Record<LanguageCode, string> = {
            'zh-TW': '上升速度過快',
            'zh-CN': '上升速度过快',
            ja: '浮上速度が速すぎます',
            en: 'Ascent rate too fast, slow down',
            fr: 'Vitesse de remontée trop rapide, ralentissez',
          };
          audioHaptics.speakDiveAlert(v[lang] ?? v.en, lang);
        }
      }

      // PADI Ascent Rate (> 18m/min) warning
      if (plan.gameMode !== 'zen' && next.ascentRateAlert && now - lastCollisionAt > 2600) {
        lastCollisionAt = now;
        scoreRef.current = Math.max(0, scoreRef.current - 10);
        setScore(scoreRef.current);
        audioHaptics.triggerHaptic([45, 25, 45]);
        showToast(getExtraUi(lang).fastAscentPenaltyToast);
      }

      // Advance Rescue Diver Training state machine (throttled to UI sync rate, victim stays stationary!)
      if (plan.gameMode === 'rescue' && now - lastUiSync > 65) {
        setRescueState((prevR) => {
          if (prevR.stage === 'idle' || prevR.stage === 'completed') return prevR;
          const nextElapsed = prevR.elapsedSeconds + Math.max(dt, 0.065);
          const distV = Math.hypot(
            prevR.victimPos[0] - next.posX,
            prevR.victimPos[1] + next.depthM,
            prevR.victimPos[2] - next.posZ
          );
          let nextStage: RescueStage = prevR.stage;
          let nextViolations = prevR.safeAscentViolations;
          let nextRank = prevR.rank;
          if (prevR.stage === 'stage2-ascend') {
            const trueAscentMs = next.totalVerticalVelocityMs ?? next.verticalVelocityMs;
            if (trueAscentMs < -0.15 && Math.floor(nextElapsed) > Math.floor(prevR.elapsedSeconds)) {
              nextViolations += 1;
            }
            if (next.depthM <= 0.35) {
              nextStage = 'stage3-tow';
              audioHaptics.playDiscoveryChime();
              showToast(getToastMsgs(lang).rescueAtSurface);
            }
          } else if (prevR.stage === 'stage3-tow') {
            if (prevR.breathsGiven >= 2 && Math.hypot(next.posX, next.posZ) < 12) {
              nextStage = 'completed';
              nextRank = computeRescueRank(nextElapsed, nextViolations, next.tankPressureBar);
              scoreRef.current += nextRank === 'S' ? 500 : nextRank === 'A' ? 350 : 200;
              setScore(scoreRef.current);
              audioHaptics.playDiscoveryChime();
            }
          }
          return {
            ...prevR,
            elapsedSeconds: nextElapsed,
            distanceToVictimM: distV,
            stage: nextStage,
            safeAscentViolations: nextViolations,
            rank: nextRank,
          };
        });
      }

      // Advance Neutral Buoyancy mission
      if (next.buoyancyState === 'Neutral') {
        setMissions((prevM) =>
          prevM.map((m) => {
            if (m.id !== 'mission-neutral' || m.completed) return m;
            const np = Math.min(m.target, m.progress + dt);
            const done = np >= m.target;
            if (done) {
              scoreRef.current += m.rewardPts;
              setScore(scoreRef.current);
              audioHaptics.playDiscoveryChime();
              showToast(getToastMsgs(lang).missionDone(m.title, m.rewardPts));
            }
            return { ...m, progress: np, completed: done };
          })
        );
      }

      // Track max depth & advance 5m / 3-minute Safety Stop state machine
      const ss = safetyStopRef.current;
      if (next.depthM > ss.maxDepthReachedM) {
        ss.maxDepthReachedM = next.depthM;
      }
      if (ss.phase === 'guiding' || ss.phase === 'counting') {
        const inZone = next.depthM >= 4.0 && next.depthM <= 6.0;
        ss.inZone = inZone;
        if (inZone) {
          safetyStopOutOfZoneSecRef.current = 0;
          ss.phase = 'counting';
          ss.remainingSeconds = Math.max(0, ss.remainingSeconds - dt);
          if (ss.remainingSeconds <= 0) {
            ss.phase = 'completed';
            audioHaptics.playDiscoveryChime();
            showToast(getToastMsgs(lang).safetyStopDone);
          }
        } else if (ss.phase === 'counting') {
          safetyStopOutOfZoneSecRef.current += dt;
          if (safetyStopOutOfZoneSecRef.current >= 1.5) {
            // Pause countdown only after 1.5s grace buffer outside 4.0-6.0m zone
            ss.phase = 'guiding';
          }
        }
      }

      if (now - lastUiSync > 65) {
        lastUiSync = now;
        audioHaptics.setDepthLowPass(next.depthM);
        setPhysics(next);
        setScore(Math.round(scoreRef.current));
        setCurrentChallenge({ ...ch });
        setSafetyStop({ ...ss });
        if (Math.abs(maskFogRef.current - maskFogLevel) > 0.015 || maskFogRef.current === 0) {
          setMaskFogLevel(maskFogRef.current);
        }
        if (Math.abs(maskFloodRef.current - maskFloodLevel) > 0.015 || maskFloodRef.current === 0) {
          setMaskFloodLevel(maskFloodRef.current);
        }
        if (next.elapsedSeconds - lastTrailSampleSecRef.current >= 1.5) {
          lastTrailSampleSecRef.current = next.elapsedSeconds;
          setDiveTrail((prevT) => {
            const pt: DiveTrailPoint = {
              x: next.posX,
              z: next.posZ,
              depthM: next.depthM,
              tSec: next.elapsedSeconds,
            };
            return prevT.length >= 240 ? [...prevT.slice(1), pt] : [...prevT, pt];
          });
        }
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      document.removeEventListener('visibilitychange', onVisChange);
      cancelAnimationFrame(rafId);
    };
  }, [mode, profile, gear, site, month, effectiveMaxDepthM, plan.entryMethod, plan.diveTime, plan.weather, showToast]);

  // Desktop keyboard fallback controls
  useEffect(() => {
    if (mode !== 'diving') return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;
      const k = e.key.toLowerCase();
      if (k === 'w' || k === 'arrowup') updateControls({ moveForward: true });
      if (k === 's' || k === 'arrowdown') updateControls({ moveBackward: true });
      if (k === 'q' || k === ' ') {
        audioHaptics.playBcdHiss(true);
        updateControls({ bcdInflate: true });
      }
      if (k === 'e' || k === 'shift') {
        audioHaptics.playBcdHiss(false);
        updateControls({ bcdDeflate: true });
      }
      if (k === 'f') {
        const order: ControlInputs['flashlightMode'][] = ['off', 'low', 'high'];
        const next =
          order[(order.indexOf(controlsRef.current.flashlightMode) + 1) % order.length];
        audioHaptics.playFlashlightClick();
        updateControls({ flashlightMode: next });
      }
      if (k === 'h') {
        setCleanPhotoMode((v) => !v);
      }
      if (k === 'm') {
        setChartOpen((v) => !v);
      }
      if (k === 'g') {
        setPhotoGalleryOpen((v) => !v);
      }
      if (k === 'p') {
        setThirdPerson((v) => !v);
      }
      if (k === 'u') {
        setUnitSystem((prevU) => {
          const nextU: UnitSystem = prevU === 'metric' ? 'imperial' : 'metric';
          saveUnitSystem(nextU);
          return nextU;
        });
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (k === 'w' || k === 'arrowup') updateControls({ moveForward: false });
      if (k === 's' || k === 'arrowdown') updateControls({ moveBackward: false });
      if (k === 'q' || k === ' ') updateControls({ bcdInflate: false });
      if (k === 'e' || k === 'shift') updateControls({ bcdDeflate: false });
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [mode, updateControls]);

  const handleSpeciesDiscovered = useCallback(
    (instance: SpawnedSpeciesInstance) => {
      setSpeciesList((prev) =>
        prev.map((item) =>
          item.instanceId === instance.instanceId ? { ...item, discovered: true } : item
        )
      );
      showToast(`${t.spottedToast}${formatSpeciesDisplayName(instance.species.commonName, lang)}`);
    },
    [lang, showToast, t.spottedToast]
  );

  // Tapping any creature in 3D space opens the Underwater Photo Mini-Game!
  const handleSelectSpecies = useCallback((instance: SpawnedSpeciesInstance) => {
    setSelectedSpecies(instance);
    setPhotoTarget(instance);
  }, []);

  const handleCaptureScore = useCallback(
    (points: number, instance: SpawnedSpeciesInstance) => {
      if (points > 0) {
        const scoreMult = computeGearBonuses(progression).scoreMult;
        scoreRef.current += Math.round(points * scoreMult);
        setScore(Math.round(scoreRef.current));
        setSpeciesList((prev) =>
          prev.map((item) =>
            item.instanceId === instance.instanceId ? { ...item, discovered: true } : item
          )
        );
        setRarestCatch((prev) =>
          RARITY_RANK[instance.species.rarity] >= RARITY_RANK[prev.tier]
            ? { name: instance.species.commonName, tier: instance.species.rarity }
            : prev
        );
        recordSpeciesCapture(instance.species);
      }
    },
    [progression]
  );

  const handleToggleGyro = async () => {
    const devOrient = DeviceOrientationEvent as unknown as {
      requestPermission?: () => Promise<'granted' | 'denied'>;
    };
    if (!gyroEnabled && typeof devOrient?.requestPermission === 'function') {
      try {
        const res = await devOrient.requestPermission();
        if (res !== 'granted') return;
      } catch {
        return;
      }
    }
    const nextGyro = !gyroEnabled;
    setGyroEnabled(nextGyro);
    const ex = getExtraUi(lang);
    showToast(nextGyro ? ex.gyroOnToast : ex.gyroOffToast);
  };

  if (mode === 'setup') {
    const capWin =
      typeof window !== 'undefined'
        ? (window as unknown as {
            Capacitor?: {
              isNativePlatform?: () => boolean;
              Plugins?: {
                AppUpdater?: {
                  addListener?: (
                    ev: string,
                    cb: (d: { percent: number; downloadedMb?: number; totalMb?: number }) => void
                  ) => Promise<{ remove: () => void }>;
                  downloadAndInstall?: (opts: {
                    url: string;
                  }) => Promise<{ started?: boolean; needsPermission?: boolean }>;
                };
              };
            };
          }).Capacitor
        : undefined;
    const isCapacitorNative =
      typeof window !== 'undefined' &&
      (Boolean(capWin?.isNativePlatform?.()) ||
        window.location.protocol === 'capacitor:' ||
        (window.location.hostname === 'localhost' && /Android/i.test(navigator.userAgent)));
    const exUi = getExtraUi(lang);
    const hasNewUpdate = Boolean(updateInfo && updateInfo.buildId !== APP_BUILD_ID);
    const handleOneClickUpdate = async () => {
      if (isCapacitorNative && /Android/i.test(navigator.userAgent) && updateInfo?.apkUrl) {
        try {
          const updater = capWin?.Plugins?.AppUpdater ?? NativeAppUpdater;
          if (updater?.downloadAndInstall) {
            setApkDownloadPct(0);
            setApkDownloadDetail(
              lang === 'en'
                ? 'Preparing APK download...'
                : lang === 'fr'
                  ? 'Préparation du téléchargement APK...'
                  : lang === 'ja'
                    ? 'APK ダウンロードを準備中...'
                    : lang === 'zh-CN'
                      ? '准备下载新版 APK...'
                      : '準備下載新版 APK...'
            );
            const listener = await updater.addListener?.('updateProgress', (d) => {
              setApkDownloadPct(d.percent);
              if (d.downloadedMb !== undefined && d.totalMb !== undefined) {
                setApkDownloadDetail(`${d.downloadedMb} MB / ${d.totalMb} MB`);
              }
            });
            const res = await updater.downloadAndInstall({ url: updateInfo.apkUrl });
            listener?.remove?.();
            setApkDownloadPct(null);
            setApkDownloadDetail('');
            if (res?.needsPermission) {
              showToast(
                lang === 'en'
                  ? '⚙️ Please enable "Install unknown apps", then tap Update again.'
                  : lang === 'fr'
                    ? '⚙️ Autorisez « Installer des applis inconnues », puis relancez la mise à jour.'
                    : lang === 'ja'
                      ? '⚙️ 「不明なアプリのインストール」を許可してから再度更新してください'
                      : lang === 'zh-CN'
                        ? '⚙️ 请先允许“安装未知应用”权限，授权后再点一次更新即可自动安装重启'
                        : '⚙️ 請先允許「安裝未知應用程式」權限，授權後再點一次更新即可自動安裝重啟'
              );
            } else {
              showToast(
                lang === 'en'
                  ? '📦 Download complete! Launching installer...'
                  : lang === 'fr'
                    ? '📦 Téléchargement terminé ! Lancement de l’installation...'
                    : lang === 'ja'
                      ? '📦 ダウンロード完了！インストーラーを起動中...'
                      : lang === 'zh-CN'
                        ? '📦 下载完成！正在启动应用内安装程序...'
                        : '📦 下載完成！正在啟動軟體內安裝程序...'
              );
            }
            return;
          }
          window.open(updateInfo.apkUrl, '_blank', 'noopener,noreferrer');
          return;
        } catch (err) {
          setApkDownloadPct(null);
          setApkDownloadDetail('');
          const errMsg = err instanceof Error ? err.message : 'Error';
          showToast(
            lang === 'en'
              ? `⚠️ In-app download failed (${errMsg}) — opening browser APK link`
              : lang === 'fr'
                ? `⚠️ Échec du téléchargement (${errMsg}) — ouverture dans le navigateur`
                : lang === 'ja'
                  ? `⚠️ アプリ内ダウンロード失敗（${errMsg}）— ブラウザで開きます`
                  : lang === 'zh-CN'
                    ? `⚠️ 应用内下载失败（${errMsg}），已改为打开浏览器直接下载 APK`
                    : `⚠️ 軟體內下載失敗（${errMsg}），已改為開啟瀏覽器直接下載 APK`
          );
          window.open(updateInfo.apkUrl, '_blank', 'noopener,noreferrer');
          return;
        }
      }
      try {
        if ('caches' in window) {
          const keys = await caches.keys();
          await Promise.all(keys.map((k) => caches.delete(k)));
        }
        if ('serviceWorker' in navigator) {
          const reg = await navigator.serviceWorker.getRegistration();
          await reg?.update();
        }
      } catch {
        // ignore cache clear errors
      }
      window.location.reload();
    };
    return (
      <>
        {updateInfo && hasNewUpdate && (
          <div
            style={{
              position: 'sticky',
              top: 0,
              zIndex: 40,
              background: 'linear-gradient(90deg, rgba(14,116,144,0.95), rgba(2,132,199,0.95))',
              color: '#f8fafc',
              padding: '8px 14px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 10,
              fontSize: '0.84rem',
              borderBottom: '1px solid rgba(186,230,253,0.45)',
            }}
          >
            <span>
              🔄 {exUi.updateAvailableTitle} ({updateInfo.version ? `v${updateInfo.version}` : updateInfo.buildId})
            </span>
            <div style={{ display: 'flex', gap: 8 }}>
              <button
                type="button"
                className="chip-btn active"
                style={{ padding: '4px 10px', fontSize: '0.78rem' }}
                onClick={() => setUpdateModalOpen(true)}
              >
                {exUi.changelogTitle}
              </button>
              <button
                type="button"
                className="chip-btn active"
                style={{ padding: '4px 10px', fontSize: '0.78rem' }}
                disabled={apkDownloadPct !== null}
                onClick={handleOneClickUpdate}
              >
                {apkDownloadPct !== null
                  ? `⬇️ ${apkDownloadPct}%`
                  : isCapacitorNative && /Android/i.test(navigator.userAgent)
                    ? exUi.oneClickUpdateApk
                    : exUi.oneClickUpdateWeb}
              </button>
              <button
                type="button"
                className="ghost-btn"
                style={{ padding: '4px 8px', fontSize: '0.75rem' }}
                onClick={() => setUpdateInfo(null)}
              >
                ✕
              </button>
            </div>
          </div>
        )}
        {updateModalOpen && (
          <div className="entry-modal-backdrop" onClick={() => setUpdateModalOpen(false)}>
            <div
              className="dive-computer-card"
              style={{ maxWidth: 440, width: '92vw' }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="dc-header">
                <span>{hasNewUpdate ? exUi.updateAvailableTitle : exUi.alreadyLatestTitle}</span>
                <button type="button" className="ghost-btn" onClick={() => setUpdateModalOpen(false)}>
                  {t.ui.closeBtn}
                </button>
              </div>
              <div style={{ fontSize: '0.84rem', color: '#cbd5e1', display: 'flex', flexDirection: 'column', gap: 6 }}>
                <div>
                  • {exUi.currentVerLabel}: <strong>v{APP_VERSION} ({APP_BUILD_ID})</strong>
                </div>
                {updateInfo && (
                  <div>
                    • {exUi.latestVerLabel}:{' '}
                    <strong style={{ color: '#7dd3fc' }}>
                      {updateInfo.version ? `v${updateInfo.version}` : ''} ({updateInfo.buildId})
                    </strong>
                  </div>
                )}
              </div>
              {(() => {
                const localizedChangelog =
                  updateInfo?.changelogByLang?.[lang] ||
                  updateInfo?.changelogByLang?.en ||
                  updateInfo?.changelog ||
                  [];
                return (
                  localizedChangelog.length > 0 && (
                    <div
                      style={{
                        marginTop: 8,
                        padding: '10px 12px',
                        borderRadius: 10,
                        background: 'rgba(15, 23, 42, 0.72)',
                        border: '1px solid rgba(56, 189, 248, 0.25)',
                      }}
                    >
                      <div style={{ fontWeight: 700, fontSize: '0.82rem', color: '#7dd3fc', marginBottom: 6 }}>
                        {exUi.changelogTitle}
                      </div>
                      <ul style={{ margin: 0, paddingLeft: 18, fontSize: '0.8rem', color: '#e2e8f0', lineHeight: 1.55 }}>
                        {localizedChangelog.map((line, idx) => (
                          <li key={idx}>{line}</li>
                        ))}
                      </ul>
                    </div>
                  )
                );
              })()}
              {apkDownloadPct !== null && (
                <div style={{ marginTop: 10, padding: '8px 10px', borderRadius: 10, background: 'rgba(15, 23, 42, 0.85)', border: '1px solid rgba(56,189,248,0.4)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', color: '#7dd3fc', marginBottom: 4 }}>
                    <span>⬇️ 軟體內更新下載中...</span>
                    <strong>{apkDownloadPct}% {apkDownloadDetail && `(${apkDownloadDetail})`}</strong>
                  </div>
                  <div style={{ width: '100%', height: 8, borderRadius: 999, background: '#020617', overflow: 'hidden' }}>
                    <div style={{ width: `${apkDownloadPct}%`, height: '100%', background: 'linear-gradient(90deg, #0284c7, #38bdf8, #34d399)', transition: 'width 0.15s ease' }} />
                  </div>
                </div>
              )}
              <div style={{ display: 'flex', gap: 8, marginTop: 10, justifyContent: 'flex-end', flexWrap: 'wrap' }}>
                <button type="button" className="ghost-btn" onClick={() => setUpdateModalOpen(false)}>
                  {exUi.laterBtn}
                </button>
                {hasNewUpdate && updateInfo?.apkUrl && (
                  <a
                    href={updateInfo.apkUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="chip-btn"
                    style={{ textDecoration: 'none', display: 'inline-flex', alignItems: 'center' }}
                  >
                    {lang === 'en'
                      ? '🌐 Direct APK Download'
                      : lang === 'fr'
                        ? '🌐 Télécharger APK'
                        : lang === 'ja'
                          ? '🌐 APK直接ダウンロード'
                          : lang === 'zh-CN'
                            ? '🌐 直接下载 APK'
                            : '🌐 直接下載 APK'}
                  </a>
                )}
                {hasNewUpdate && (
                  <button type="button" className="chip-btn active" disabled={apkDownloadPct !== null} onClick={handleOneClickUpdate}>
                    {apkDownloadPct !== null
                      ? `⬇️ ${apkDownloadPct}%`
                      : isCapacitorNative && /Android/i.test(navigator.userAgent)
                        ? exUi.oneClickUpdateApk
                        : exUi.oneClickUpdateWeb}
                  </button>
                )}
              </div>
            </div>
          </div>
        )}
        <PreDiveSetup
          lang={lang}
          t={t}
          profile={profile}
          gear={gear}
          site={site}
          plan={plan}
          leaderboard={leaderboard}
          gasUrl={gasUrl}
          gasSyncing={gasSyncing}
          uiFontMode={uiFontMode}
          unitSystem={unitSystem}
          onToggleUnitSystem={() => {
            const nextU: UnitSystem = unitSystem === 'metric' ? 'imperial' : 'metric';
            setUnitSystem(nextU);
            saveUnitSystem(nextU);
            const ex = getExtraUi(lang);
            showToast(nextU === 'imperial' ? ex.unitImperialToast : ex.unitMetricToast);
          }}
          customMap={customMap}
          isMuted={isMuted}
          enableEntryCutscene={enableEntryCutscene}
          sessionNitrogen={sessionNitrogen}
          multiplayer={multiplayer}
          firebaseConfig={firebaseConfig}
          onJoinRoom={handleJoinRoom}
          onLeaveRoom={handleLeaveRoom}
          onChangeLang={(nextLang) => {
            setLang(nextLang);
            setProfile((p) => ({ ...p, name: generateRandomFunnyName(nextLang) }));
          }}
          onChangeProfile={setProfile}
          onChangeGear={setGear}
          onChangeSite={setSite}
          onChangePlan={setPlan}
          onChangeGasUrl={(u) => {
            setGasUrl(u);
            saveGasUrl(u);
          }}
          onChangeUiFontMode={setUiFontMode}
          onChangeCustomMap={setCustomMap}
          onToggleMute={handleToggleMute}
          onChangeEnableEntryCutscene={setEnableEntryCutscene}
          logbook={logbook}
          onRefreshLeaderboard={() => handleRefreshLeaderboard()}
          onOpenTutorial={() => setTutorialOpen(true)}
          onStartDive={handleStartDive}
          progression={progression}
          onUpdateProgression={(nextP) => {
            setProgression(nextP);
            saveProgression(nextP);
          }}
          batterySaver={batterySaver}
          onToggleBatterySaver={() => setBatterySaver((b) => !b)}
          colorblindMode={colorblindMode}
          onToggleColorblindMode={() => setColorblindMode((c) => !c)}
          useJoystick={useJoystick}
          onToggleJoystick={() => setUseJoystick((j) => !j)}
          onCheckUpdate={() => runVersionCheck(true)}
          checkingUpdate={checkingUpdate}
          adminPhysics={adminPhysics}
          onChangeAdminPhysics={setAdminPhysics}
          extraSites={extraSites}
          globalDiveCount={globalDiveCount}
          onDeleteGeneratedSite={(siteId) => {
            setExtraSites((prev) => {
              const next = prev.filter((x) => x.id !== siteId);
              try {
                localStorage.setItem('polarbear_generated_sites_v1', JSON.stringify(next));
              } catch {
                // ignore
              }
              return next;
            });
          }}
          onAddGeneratedSite={(s) => {
            setExtraSites((prev) => {
              const next = [s, ...prev];
              try {
                localStorage.setItem('polarbear_generated_sites_v1', JSON.stringify(next));
              } catch {
                // ignore
              }
              return next;
            });
          }}
        />
        <GameTutorialModal open={tutorialOpen} lang={lang} onClose={() => setTutorialOpen(false)} />

      <DiveChartModal
        open={chartOpen}
        title={t.ui.chartTitle}
        closeLabel={t.ui.closeBtn}
        site={site}
        entryMethod={plan.entryMethod}
        physics={physics}
        headingDeg={headingDeg}
        remotePeers={multiplayer.peers}
        diveTrail={diveTrail}
        unitSystem={unitSystem}
        onClose={() => setChartOpen(false)}
      />
        {isInAppBrowser && (
          <div
            style={{
              position: 'fixed',
              top: 8,
              left: '50%',
              transform: 'translateX(-50%)',
              zIndex: 1100,
              width: 'min(520px, 94vw)',
              background: 'rgba(180, 83, 9, 0.96)',
              border: '1.5px solid #fde68a',
              borderRadius: 12,
              padding: '8px 12px',
              color: '#fffbeb',
              fontSize: '0.8rem',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 8,
              flexWrap: 'wrap',
              boxShadow: '0 8px 24px rgba(0,0,0,0.45)',
            }}
          >
            <span>
              {lang === 'ja'
                ? '⚠️ LINE / アプリ内ブラウザでは写真保存できない場合があります。Safari / Chrome で開いてください'
                : lang === 'fr'
                  ? '⚠️ Navigateur intégré détecté : ouvrez dans Safari / Chrome pour enregistrer vos photos'
                  : lang === 'en'
                    ? '⚠️ In-app browser detected (LINE/etc.) — open in Safari / Chrome to save photos!'
                    : lang === 'zh-CN'
                      ? '⚠️ 检测到 LINE / App 内置浏览器，可能无法保存照片！请改用 Safari / Chrome 打开'
                      : '⚠️ 偵測到 LINE / App 內建瀏覽器，可能無法儲存照片！請改用 Safari / Chrome 開啟'}
            </span>
            <div style={{ display: 'flex', gap: 6 }}>
              <button
                type="button"
                className="chip-btn active"
                style={{ padding: '4px 9px', fontSize: '0.76rem' }}
                onClick={() => {
                  const u = new URL(window.location.href);
                  u.searchParams.set('openExternalBrowser', '1');
                  window.location.href = u.toString();
                }}
              >
                🌐 {lang === 'ja' ? '外部ブラウザで開く' : lang === 'fr' ? 'Ouvrir dans le navigateur' : lang === 'en' ? 'Open External Browser' : lang === 'zh-CN' ? '外部浏览器打开' : '外部瀏覽器開啟'}
              </button>
              <button
                type="button"
                className="chip-btn"
                style={{ padding: '4px 9px', fontSize: '0.76rem' }}
                onClick={() => {
                  navigator.clipboard?.writeText(window.location.href).catch(() => {});
                  showToast(lang === 'en' || lang === 'fr' ? '📋 URL copied — paste in Safari / Chrome!' : '📋 已複製網址，請貼到 Safari / Chrome 開啟');
                }}
              >
                📋 {lang === 'ja' ? 'URLコピー' : lang === 'fr' ? 'Copier le lien' : lang === 'en' ? 'Copy URL' : lang === 'zh-CN' ? '复制网址' : '複製網址'}
              </button>
            </div>
          </div>
        )}
        {toast && <div className="discovery-toast">{toast}</div>}
        <EntryTransitionModal
          lang={lang}
          open={showEntryModal}
          entryMethod={plan.entryMethod}
          siteName={getLocalizedSiteInfo(site, lang).name}
          onCompleteEntry={handleCompleteEntry}
          onCancel={() => setShowEntryModal(false)}
        />
      </>
    );
  }

  const discoveredCount = speciesList.filter((s) => s.discovered).length;
  const isDrysuit = EXPOSURE_SUITS[gear.suitId].isDrysuit;

  const refVideos =
    site.panorama.referenceVideos && site.panorama.referenceVideos.length > 0
      ? site.panorama.referenceVideos
      : site.panorama.youtubeVideoId
        ? [
            {
              id: 'default-ref',
              label: site.panorama.youtubeVideoId,
              youtubeVideoId: site.panorama.youtubeVideoId,
              youtubeUrl: site.panorama.youtubeUrl || '',
            },
          ]
        : [];
  const currentVideo = refVideos[activeVideoIndex] || refVideos[0];

  const photoDistanceM = photoTarget
    ? Math.hypot(
        photoTarget.position[0] - physics.posX,
        photoTarget.position[1] + physics.depthM,
        photoTarget.position[2] - physics.posZ
      )
    : 5;

  return (
    <div className="dive-viewport">
      <Suspense
        fallback={
          <div
            style={{
              position: 'absolute',
              inset: 0,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              background: 'radial-gradient(circle at top, #0c4a6e, #020617)',
              color: '#e0f2fe',
              padding: 24,
              textAlign: 'center',
              gap: 12,
            }}
          >
            <div style={{ fontSize: '1.25rem', fontWeight: 800 }}>{getExtraUi(lang).loading360Title}</div>
            <div style={{ fontSize: '0.88rem', color: '#7dd3fc', maxWidth: 380 }}>
              {getExtraUi(lang).bwrafBanner}
            </div>
            <div style={{ fontSize: '0.8rem', color: '#94a3b8', maxWidth: 380 }}>
              📍 {getLocalizedSiteInfo(site, lang).name} · {t.ui.maxDepthLabel} {site.maxDepthM}m · {getLocalizedSiteInfo(site, lang).description}
            </div>
          </div>
        }
      >
        <DiveSceneCanvas
          site={site}
          entryMethod={plan.entryMethod}
          buddyCount={plan.buddyCount}
          diverRole={plan.diverRole}
          qualityMode={qualityMode}
          physicsRef={physicsRef}
          controlsRef={controlsRef}
          headingRef={headingRef}
          pitchRef={pitchRef}
          gpsTurnDeltaRef={gpsTurnDeltaRef}
          gpsChunkCount={gpsSnapshot.unlockedChunks}
          capturePhotoRequestRef={capturePhotoRequestRef}
          sandKickActiveRef={sandKickActiveRef}
          dsmbColor={safetyStop.dsmbDeployed ? safetyStop.dsmbChoice : 'none'}
          photoFilter={photoFilter}
          rescueVictimPos={plan.gameMode === 'rescue' && rescueState.stage !== 'completed' ? rescueState.victimPos : null}
          remotePeersRef={remotePeersRef}
          speciesList={speciesList}
          weather={plan.weather}
          gyroEnabled={gyroEnabled}
          batterySaver={batterySaver}
          thirdPerson={thirdPerson}
          diverGender={profile.gender}
          wetsuitColorHex={progression.wetsuitColorHex}
          wetsuitPattern={progression.wetsuitPattern || 'pro-panel'}
          finColorHex={progression.finColorHex}
          equippedGear={progression.equippedGear || progression.unlockedGear || []}
          trimTiltRatio={drysuitLegGasHigh ? 1.0 : trimLost ? 0.65 : 0}
          onBuddyDistanceUpdate={setBuddyDistanceM}
          onTurtleTouch={handleTurtleTouch}
          onTrashCollected={() => {
            const gBonuses = computeGearBonuses(progression);
            const trashPts = Math.round(60 * gBonuses.trashBonusMult * gBonuses.scoreMult);
            const trashCoins = Math.round(25 * gBonuses.trashBonusMult);
            scoreRef.current += trashPts;
            setScore(Math.round(scoreRef.current));
            const nextP = {
              ...progression,
              diveCoins: progression.diveCoins + trashCoins,
              trashCollectedTotal: progression.trashCollectedTotal + 1,
            };
            setProgression(nextP);
            saveProgression(nextP);
            audioHaptics.playDiscoveryChime();
            showToast(`${getToastMsgs(lang).trashCleaned(nextP.trashCollectedTotal)} (+${trashPts}pt / +${trashCoins}🪙)`);
          }}
          onRelicCollected={(relicName) => {
            scoreRef.current += 120;
            setScore(Math.round(scoreRef.current));
            const nextP = { ...progression, diveCoins: progression.diveCoins + 35 };
            setProgression(nextP);
            saveProgression(nextP);
            audioHaptics.triggerLegendaryHaptic();
            showToast(getToastMsgs(lang).relicFound(relicName));
          }}
          onSpeciesDiscovered={handleSpeciesDiscovered}
          onSelectSpecies={handleSelectSpecies}
          onAutoHighlightCapture={(frame) =>
            setHighlightReel((prev) => (prev.length >= 6 ? prev : [...prev, frame]))
          }
          activeSignalRef={activeSignalRef}
          suitId={gear.suitId}
          lastEqualizeAtMsRef={lastEqualizeAtMsRef}
        />
      </Suspense>

      <DiveHUD
        t={t}
        site={{ ...site, ...getLocalizedSiteInfo(site, lang) }}
        entryMethod={plan.entryMethod}
        maxAllowedDepthM={effectiveMaxDepthM}
        physics={physics}
        headingDeg={headingDeg}
        score={score}
        currentChallenge={currentChallenge}
        discoveredCount={discoveredCount}
        totalSpeciesCount={speciesList.length}
        photoCount={capturedPhotos.length}
        onOpenPhotoGallery={() => setPhotoGalleryOpen(true)}
        gyroEnabled={gyroEnabled}
        showYouTubeRef={showYouTubeRef}
        qualityMode={qualityMode}
        cleanPhotoMode={cleanPhotoMode}
        unitSystem={unitSystem}
        onToggleUnitSystem={() => {
          const nextU: UnitSystem = unitSystem === 'metric' ? 'imperial' : 'metric';
          setUnitSystem(nextU);
          saveUnitSystem(nextU);
          const ex = getExtraUi(lang);
          showToast(nextU === 'imperial' ? ex.unitImperialToast : ex.unitMetricToast);
        }}
        gameMode={plan.gameMode}
        photoFilter={photoFilter}
        buddyDistanceM={buddyDistanceM}
        equalizeNeeded={equalizeNeeded}
        equalizeUrgent={equalizeUrgent}
        thermalWarning={computeThermalWarning(
          gear.suitId,
          physics.waterTempC + computeGearBonuses(progression).coldResistC
        )}
        trimLost={trimLost}
        drysuitLegGasHigh={drysuitLegGasHigh}
        sandKickWarning={sandKickWarning}
        onRestoreTrim={() => {
          trimDriftSecRef.current = 0;
          drysuitLegGasRef.current = 0;
          setTrimLost(false);
          setDrysuitLegGasHigh(false);
          scoreRef.current += 15;
          setScore(Math.round(scoreRef.current));
          audioHaptics.playDiscoveryChime();
          showToast(getToastMsgs(lang).trimRestored);
        }}
        onBuddySignal={(sig: HandSignalId) => {
          activeSignalRef.current = { id: sig, atMs: performance.now() };
          audioHaptics.playDiscoveryChime();
          const alreadyUsed = buddySignalUsedRef.current.has(sig);
          buddySignalUsedRef.current.add(sig);
          const def = HAND_SIGNALS.find((s) => s.id === sig);
          const baseLabel = def ? def.copy[lang].label : sig;
          const label = def?.isAirSignal
            ? `${baseLabel} (${Math.round(physics.tankPressureBar)} bar)`
            : baseLabel;
          if (alreadyUsed) {
            showToast(getToastMsgs(lang).sigAlready(label));
            return;
          }
          const pts = sig === 'ok' || sig === 'look' || sig === 'air-check' ? 20 : 15;
          scoreRef.current += pts;
          setScore(Math.round(scoreRef.current));
          showToast(getToastMsgs(lang).sigAwarded(label, pts));
        }}
        onPadiSkillExam={() => {
          const ex = getExtraUi(lang);
          if (padiExamUsedRef.current) {
            showToast(ex.padiExamAlreadyDone);
            return;
          }
          setPadiModalOpen(true);
        }}
        lunarPhaseLabel={
          Number(plan.diveDate.split('-')[2] || 15) % 29 >= 12 && Number(plan.diveDate.split('-')[2] || 15) % 29 <= 17
            ? getExtraUi(lang).lunarSpring
            : getExtraUi(lang).lunarNeap
        }
        bountyTargetName={
          speciesList[0]?.species.commonName
            ? formatSpeciesDisplayName(speciesList[0].species.commonName, lang)
            : undefined
        }
        colorblindMode={colorblindMode}
        missions={missions}
        padiExamDone={padiExamDone}
        equippedGear={progression.equippedGear || progression.unlockedGear || []}
        multiplayer={multiplayer}
        onLeaveRoom={handleLeaveRoom}
        onToggleGyro={handleToggleGyro}
        onToggleYouTubeRef={() => setShowYouTubeRef((v) => !v)}
        onToggleQuality={() => setQualityMode((q) => (q === 'high' ? 'eco' : 'high'))}
        onToggleCleanPhoto={() => setCleanPhotoMode((v) => !v)}
        onCyclePhotoFilter={() => {
          const order: PhotoFilterMode[] = ['natural', 'red-filter', 'vivid'];
          setPhotoFilter((f) => order[(order.indexOf(f) + 1) % order.length]);
        }}
        onToggleFullscreen={() => {
          if (!document.fullscreenElement) {
            document.documentElement.requestFullscreen?.().catch(() => {});
            const ori = screen.orientation as unknown as { lock?: (m: string) => Promise<void> };
            ori?.lock?.('landscape').catch(() => {});
          } else {
            document.exitFullscreen?.().catch(() => {});
          }
        }}
        onInstructorDepthChange={(d) => {
          physicsRef.current = { ...physicsRef.current, depthM: d, pressureATA: 1 + d / 10 };
          setPhysics(physicsRef.current);
        }}
        onInstructorNeutralHover={() => {
          const cur = physicsRef.current;
          const idealBcd = computeNeutralBcdLiters({
            profile,
            gear,
            depthM: cur.depthM,
            drysuitAirLiters: cur.drysuitAirLiters,
            tankPressureBar: cur.tankPressureBar,
          });
          physicsRef.current = {
            ...cur,
            bcdAirLiters: idealBcd,
            effectiveBcdAirLiters: idealBcd,
            verticalVelocityMs: 0,
            netBuoyancyKg: 0,
            buoyancyState: 'Neutral',
          };
          setPhysics(physicsRef.current);
          audioHaptics.playDiscoveryChime();
          showToast(getToastMsgs(lang).instructorHover);
        }}
        onEqualize={() => {
          lastEqualizeAtMsRef.current = performance.now();
          setEqualizeNeeded(false);
          setEqualizeUrgent(false);
          equalizePendingDepthRef.current = null;
          scoreRef.current += 20;
          setScore(scoreRef.current);
          audioHaptics.playDiscoveryChime();
          showToast(getToastMsgs(lang).equalizeDone);
        }}
        onBuddyOk={() => {
          scoreRef.current += 30;
          setScore(scoreRef.current);
          audioHaptics.playDiscoveryChime();
          showToast(getToastMsgs(lang).buddyOk);
        }}
        onOpenLog={() => setLogOpen(true)}
        onTriggerMaskDrill={(kind) => {
          if (kind === 'fog') {
            maskFogRef.current = 0.74;
            maskFloodRef.current = 0;
            maskStageRef.current = 'fog-crack';
            setMaskFogLevel(0.74);
            setMaskFloodLevel(0);
            setMaskClearStage('fog-crack');
          } else {
            maskFloodRef.current = 0.78;
            maskStageRef.current = 'flood-remove';
            setMaskFloodLevel(0.78);
            setMaskClearStage('flood-remove');
          }
          audioHaptics.triggerHaptic([35, 25]);
        }}
        onToggleChart={() => setChartOpen((v) => !v)}
        onOpenTutorial={() => setTutorialOpen(true)}
        onExitDive={handleRequestEndDive}
      />

      <MaskClearingOverlay
        lang={lang}
        fogLevel={maskFogLevel}
        floodLevel={maskFloodLevel}
        stage={maskClearStage}
        onAdvanceStage={() => {
          const st = maskStageRef.current;
          audioHaptics.playExhaleBubbles();
          audioHaptics.triggerHaptic([30, 20]);
          if (st === 'fog-crack') {
            const bonuses = computeGearBonuses(progression);
            if (bonuses.instantDefog) {
              const pts = Math.round(100 * bonuses.scoreMult);
              maskFogRef.current = 0;
              maskFloodRef.current = 0;
              maskStageRef.current = 'none';
              maskClearCooldownRef.current = 180;
              setMaskFogLevel(0);
              setMaskFloodLevel(0);
              setMaskClearStage('none');
              scoreRef.current += pts;
              setScore(Math.round(scoreRef.current));
              audioHaptics.playDiscoveryChime();
              showToast(
                lang === 'en'
                  ? `✨ Instant anti-fog clear complete! (+${pts} pts)`
                  : lang === 'fr'
                    ? `✨ Désembuage instantané terminé ! (+${pts} pts)`
                    : lang === 'ja'
                      ? `✨ 防曇ギアで一瞬クリア完了！(+${pts} pts)`
                      : lang === 'zh-CN'
                        ? `✨ 已使用防雾装备一键快速除雾！(+${pts} 分)`
                        : `✨ 已使用防霧裝備一鍵快速除霧！(+${pts} 分)`
              );
            } else {
              maskFogRef.current = 0.42;
              maskFloodRef.current = 0.28;
              maskStageRef.current = 'fog-exhale';
              setMaskFogLevel(0.42);
              setMaskFloodLevel(0.28);
              setMaskClearStage('fog-exhale');
            }
          } else if (st === 'fog-exhale') {
            const pts = Math.round(100 * computeGearBonuses(progression).scoreMult);
            maskFogRef.current = 0;
            maskFloodRef.current = 0;
            maskStageRef.current = 'none';
            maskClearCooldownRef.current = 150;
            setMaskFogLevel(0);
            setMaskFloodLevel(0);
            setMaskClearStage('none');
            scoreRef.current += pts;
            setScore(Math.round(scoreRef.current));
            audioHaptics.playDiscoveryChime();
            showToast(
              lang === 'en'
                ? `✨ Mask defogged & cleared! (+${pts} pts)`
                : lang === 'fr'
                  ? `✨ Buée éliminée avec succès ! (+${pts} pts)`
                  : lang === 'ja'
                    ? `✨ マスクの曇り取り完了！(+${pts} pts)`
                    : `✨ 面鏡除霧排水完成！視野清晰 (+${pts} 分)`
            );
          } else if (st === 'flood-remove') {
            maskFloodRef.current = 0.82;
            maskStageRef.current = 'flood-replace';
            setMaskFloodLevel(0.82);
            setMaskClearStage('flood-replace');
          } else if (st === 'flood-replace') {
            maskFloodRef.current = 0.52;
            maskStageRef.current = 'flood-exhale';
            setMaskFloodLevel(0.52);
            setMaskClearStage('flood-exhale');
          } else if (st === 'flood-exhale') {
            const pts = Math.round(100 * computeGearBonuses(progression).scoreMult);
            maskFogRef.current = 0;
            maskFloodRef.current = 0;
            maskStageRef.current = 'none';
            maskClearCooldownRef.current = 150;
            setMaskFogLevel(0);
            setMaskFloodLevel(0);
            setMaskClearStage('none');
            scoreRef.current += pts;
            setScore(Math.round(scoreRef.current));
            audioHaptics.playDiscoveryChime();
            showToast(
              lang === 'en'
                ? `✨ Mask R&R clearing completed! (+${pts} pts)`
                : lang === 'fr'
                  ? `✨ Vidage de masque terminé ! (+${pts} pts)`
                  : lang === 'ja'
                    ? `✨ マスク脱着・クリア完了！(+${pts} pts)`
                    : `✨ 面鏡脫著與鼻吐氣排水完成！(+${pts} 分)`
            );
          }
        }}
      />

      <SafetyStopComputer
        t={t}
        safetyStop={safetyStop}
        physics={physics}
        unitSystem={unitSystem}
        score={score}
        capturedPhotos={capturedPhotos}
        highlightReel={highlightReel}
        siteName={getLocalizedSiteInfo(site, lang).name}
        onClearPhotos={() => setCapturedPhotos([])}
        onSelectDsmb={handleSelectDsmb}
        onDeployDsmb={handleDeployDsmb}
        onFinishExit={handleExitDive}
        onCancelSafetyStop={handleCancelSafetyStop}
      />

      {plan.gameMode === 'rescue' && (
        <RescueTrainingPanel
          t={t}
          rescue={rescueState}
          physics={physics}
          onCalmPanickedDiver={() => {
            audioHaptics.playDiscoveryChime();
            const curP = physicsRef.current;
            const angle = Math.random() * Math.PI * 2;
            const dist = 12 + Math.random() * 8;
            const rawVx = curP.posX + Math.cos(angle) * dist;
            const rawVz = curP.posZ + Math.sin(angle) * dist;
            const rLen = Math.hypot(rawVx, rawVz);
            const vx = Math.round((rLen > 70 ? (rawVx / rLen) * 70 : rawVx) * 10) / 10;
            const vz = Math.round((rLen > 70 ? (rawVz / rLen) * 70 : rawVz) * 10) / 10;
            showToast(getToastMsgs(lang).rescueCalmed(vx, vz));
            const victimFloorY =
              -site.maxDepthM + 2 + getSeabedHeight(vx, vz, site, plan.entryMethod) + 1.2;
            setRescueState((r) => ({
              ...r,
              stage: 'stage2-search',
              victimPos: [vx, victimFloorY, vz],
            }));
          }}
          onInflateVictimBcd={() => {
            audioHaptics.playBcdHiss(true);
            showToast(getToastMsgs(lang).rescueAscend);
            setRescueState((r) => ({ ...r, stage: 'stage2-ascend' }));
          }}
          onGiveRescueBreath={() => {
            audioHaptics.playExhaleBubbles();
            setRescueState((r) => ({ ...r, breathsGiven: r.breathsGiven + 1 }));
          }}
          onFinishRescue={handleExitDive}
        />
      )}

      {showYouTubeRef && currentVideo && (
        <div className="yt-ref-panel">
          <div className="yt-ref-header">
            <span>{currentVideo.label}</span>
            <button type="button" onClick={() => setShowYouTubeRef(false)}>
              {t.hide}
            </button>
          </div>
          {refVideos.length > 1 && (
            <div className="yt-ref-tabs">
              {refVideos.map((v, idx) => (
                <button
                  key={v.id}
                  type="button"
                  className={idx === activeVideoIndex ? 'active' : ''}
                  onClick={() => setActiveVideoIndex(idx)}
                >
                  #{idx + 1} {v.youtubeVideoId}
                </button>
              ))}
            </div>
          )}
          <iframe
            src={buildYouTube360EmbedUrl(currentVideo.youtubeVideoId)}
            title="YouTube Underwater Reference"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
          />
        </div>
      )}

      {toast && <div className="discovery-toast">{toast}</div>}

      {cleanPhotoMode ? (
        <button
          type="button"
          className="hud-pill active compact-pill"
          style={{
            position: 'fixed',
            bottom: 18,
            right: 18,
            zIndex: 35,
            padding: '10px 14px',
            borderRadius: 999,
            background: 'rgba(2, 16, 28, 0.72)',
            backdropFilter: 'blur(6px)',
            fontSize: '0.88rem',
            fontWeight: 700,
          }}
          onClick={() => {
            capturePhotoRequestRef.current = (res: LivePhotoResult) => {
              setCapturedPhotos((prev) => [...prev.slice(-11), res.dataUrl]);
              scoreRef.current += res.photoScore;
              setScore(Math.round(scoreRef.current));
              if (res.spottedSpecies) {
                recordSpeciesCapture(res.spottedSpecies.species);
                handleSpeciesDiscovered(res.spottedSpecies);
              }
              showToast(`📸 ${res.framingNote}`);
            };
          }}
        >
          📸 {t.ui.photoBtn} ({capturedPhotos.length})
        </button>
      ) : (
      <TouchControls
        t={t}
        controls={controls}
        isDrysuit={isDrysuit}
        bcdFillRatio={physics.bcdAirLiters / physics.bcdMaxLiters}
        gpsModeEnabled={plan.gpsModeEnabled}
        gpsSnapshot={gpsSnapshot}
        onToggleGpsMode={handleToggleGpsMode}
        onGpsSimulateStep={(dir) => gpsControllerRef.current?.simulateStep(dir)}
        onGpsSimulateTurn={(deg) => gpsControllerRef.current?.simulateTurn(deg)}
        onGpsSimulateAdvance={(m) => gpsControllerRef.current?.simulateGpsAdvance(m)}
        onGpsSetDirection={(dir) => gpsControllerRef.current?.setForwardDirection(dir)}
        photoCount={capturedPhotos.length}
        flashlightBattery={physics.flashlightBattery}
        dpvBattery={physics.dpvBattery}
        useJoystick={useJoystick}
        thirdPerson={thirdPerson}
        onToggleThirdPerson={() => setThirdPerson((tp) => !tp)}
        trimLost={trimLost}
        drysuitLegGasHigh={drysuitLegGasHigh}
        onRestoreTrim={() => {
          trimDriftSecRef.current = 0;
          drysuitLegGasRef.current = 0;
          setTrimLost(false);
          setDrysuitLegGasHigh(false);
          scoreRef.current += 15;
          setScore(Math.round(scoreRef.current));
          audioHaptics.playDiscoveryChime();
          showToast(getToastMsgs(lang).trimRestored);
        }}
        onTakePhoto={() => {
          capturePhotoRequestRef.current = (res: LivePhotoResult) => {
            setCapturedPhotos((prev) => [...prev.slice(-11), res.dataUrl]);
            let earned = res.photoScore;
            let note = res.framingNote;
            if (res.hitTeddyBear) {
              if (teddyPhotographedRef.current) {
                earned = 0;
                note =
                  lang === 'ja'
                    ? '🧸 テディベアは撮影済みです（1ダイブ1回 +200点）'
                    : lang === 'fr'
                      ? '🧸 Ours en peluche déjà photographié ! (1× par plongée)'
                      : lang === 'en'
                        ? '🧸 Teddy Bear already photographed! (Once per dive)'
                        : lang === 'zh-CN'
                          ? '🧸 泰迪熊已经拍过啰！（每趟潜水限领一次 200 分）'
                          : '🧸 泰迪熊已經拍過囉！（每趟潛水限領一次 200 分）';
              } else {
                teddyPhotographedRef.current = true;
                earned = 200;
                if (lang === 'en' || lang === 'fr' || lang === 'ja') {
                  note =
                    lang === 'ja'
                      ? '🧸 巨大テディベア撮影成功！(+200 pts)'
                      : lang === 'fr'
                        ? '🧸 Ours en peluche géant capturé ! (+200 pts)'
                        : '🧸 Giant Teddy Bear photographed! (+200 pts)';
                }
              }
            } else if (res.spottedSpecies) {
              const sid = res.spottedSpecies.species.id;
              const cnt = photoSpeciesCountRef.current[sid] ?? 0;
              photoSpeciesCountRef.current[sid] = cnt + 1;
              const mult = cnt === 0 ? 1.0 : cnt === 1 ? 0.4 : 0.1;
              earned = Math.max(1, Math.round(earned * mult));
              const dispName = formatSpeciesDisplayName(res.spottedSpecies.species.commonName, lang);
              if (lang === 'en' || lang === 'fr' || lang === 'ja') {
                const repeatSuffix = cnt > 0 ? ` (${Math.round(mult * 100)}%)` : '';
                note =
                  lang === 'ja'
                    ? `${dispName} を撮影！(+${earned} pts)${repeatSuffix}`
                    : lang === 'fr'
                      ? `${dispName} capturé ! (+${earned} pts)${repeatSuffix}`
                      : `Captured ${dispName}! (+${earned} pts)${repeatSuffix}`;
              } else if (cnt > 0) {
                note = `${note} (${lang === 'zh-CN' ? '重复拍摄' : '重複拍攝'} ${Math.round(mult * 100)}%)`;
              }
            } else if (lang === 'en' || lang === 'fr' || lang === 'ja') {
              note =
                lang === 'ja'
                  ? `水中写真撮影！(+${earned} pts)`
                  : lang === 'fr'
                    ? `Photo sous-marine prise ! (+${earned} pts)`
                    : `Underwater photo snapped! (+${earned} pts)`;
            }
            earned = Math.max(1, Math.round(earned * computeGearBonuses(progression).scoreMult));
            scoreRef.current += earned;
            setScore(Math.round(scoreRef.current));
            if (res.spottedSpecies) {
              recordSpeciesCapture(res.spottedSpecies.species);
              handleSpeciesDiscovered(res.spottedSpecies);
            }
            setMissions((prevM) =>
              prevM.map((m) => {
                if (m.completed) return m;
                let inc = 0;
                if (m.id === 'mission-photos') inc = 1;
                if (m.id === 'mission-teddy' && res.hitTeddyBear) inc = 1;
                if (m.id === 'mission-landmark' && res.hitChristStatue) inc = 1;
                if (inc === 0) return m;
                const np = Math.min(m.target, m.progress + inc);
                const done = np >= m.target;
                if (done) {
                  scoreRef.current += m.rewardPts;
                  setScore(scoreRef.current);
                  audioHaptics.playDiscoveryChime();
                }
                return { ...m, progress: np, completed: done };
              })
            );
            showToast(`📸 ${note}`);
          };
        }}
        onUpdateControls={updateControls}
      />
      )}

      {!cleanPhotoMode && <div className="desktop-hint">{t.desktopHint}</div>}

      {logOpen && (
        <SpeciesLogModal
          t={t}
          speciesList={speciesList}
          selected={selectedSpecies}
          onClose={() => setLogOpen(false)}
          onSelect={(inst) => {
            setSelectedSpecies(inst);
            setLogOpen(false);
            setPhotoTarget(inst);
          }}
        />
      )}

      <GameTutorialModal open={tutorialOpen} lang={lang} onClose={() => setTutorialOpen(false)} />

      <DiveChartModal
        open={chartOpen}
        title={t.ui.chartTitle}
        closeLabel={t.ui.closeBtn}
        site={site}
        entryMethod={plan.entryMethod}
        physics={physics}
        headingDeg={headingDeg}
        remotePeers={multiplayer.peers}
        diveTrail={diveTrail}
        unitSystem={unitSystem}
        onClose={() => setChartOpen(false)}
      />

      {padiModalOpen && (
        <PadiSkillModal
          t={t}
          onClose={() => setPadiModalOpen(false)}
          onComplete={(passed, tag) => {
            setPadiModalOpen(false);
            padiExamUsedRef.current = true;
            setPadiExamDone(true);
            const pts = passed ? 80 : 20;
            const coins = passed ? 40 : 10;
            scoreRef.current += pts;
            setScore(Math.round(scoreRef.current));
            const nextP = {
              ...progression,
              diveCoins: progression.diveCoins + coins,
              examsPassed: passed
                ? Array.from(new Set([...progression.examsPassed, tag]))
                : progression.examsPassed,
            };
            setProgression(nextP);
            saveProgression(nextP);
            audioHaptics.playSafetyStopCompleteChord();
            showToast(`${getExtraUi(lang).padiExamPass} (${tag})`);
          }}
        />
      )}

      {photoGalleryOpen && (
        <div className="entry-modal-backdrop" onClick={() => setPhotoGalleryOpen(false)}>
          <div
            className="dive-computer-card"
            style={{ maxWidth: 520, width: '92vw', maxHeight: '84vh', overflowY: 'auto' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="dc-header">
              <span>{getExtraUi(lang).photoGalleryTitle} ({capturedPhotos.length})</span>
              <button type="button" className="ghost-btn" onClick={() => setPhotoGalleryOpen(false)}>
                {t.ui.closeBtn}
              </button>
            </div>
            {capturedPhotos.length === 0 ? (
              <p style={{ fontSize: '0.84rem', color: '#94a3b8', textAlign: 'center', padding: '16px 8px' }}>
                {getExtraUi(lang).photoGalleryEmpty}
              </p>
            ) : (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 10 }}>
                {capturedPhotos.map((src, idx) => (
                  <div
                    key={`${idx}-${src.slice(-16)}`}
                    style={{
                      borderRadius: 10,
                      overflow: 'hidden',
                      background: 'rgba(2, 16, 28, 0.85)',
                      border: '1px solid rgba(56, 189, 248, 0.3)',
                      display: 'flex',
                      flexDirection: 'column',
                    }}
                  >
                    <img
                      src={src}
                      alt={`Dive shot #${idx + 1}`}
                      style={{ width: '100%', height: 140, objectFit: 'cover', display: 'block' }}
                    />
                    <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 8px', gap: 6 }}>
                      <a
                        href={src}
                        download={`PolarBearDiving_${site.id}_${idx + 1}.jpg`}
                        className="chip-btn active"
                        style={{ padding: '3px 8px', fontSize: '0.72rem', textDecoration: 'none' }}
                      >
                        {getExtraUi(lang).photoDownloadBtn}
                      </a>
                      <button
                        type="button"
                        className="chip-btn"
                        style={{ padding: '3px 8px', fontSize: '0.72rem', borderColor: '#f87171', color: '#fca5a5' }}
                        onClick={() =>
                          setCapturedPhotos((prev) => prev.filter((_, pIdx) => pIdx !== idx))
                        }
                      >
                        {getExtraUi(lang).photoDeleteBtn}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {photoTarget && (
        <PhotoMiniGameModal
          t={t}
          instance={photoTarget}
          distanceM={photoDistanceM}
          ambientLight={physics.ambientLight}
          flashlightMode={controls.flashlightMode}
          lowVisibilityActive={physics.lowVisibilityActive}
          onCaptureScore={handleCaptureScore}
          onClose={() => setPhotoTarget(null)}
        />
      )}
    </div>
  );
};

export default App;
