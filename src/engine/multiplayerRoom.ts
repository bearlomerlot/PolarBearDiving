import { KickStyle } from '../types/dive';

/**
 * Default Firebase Realtime Database configuration for PolarBearDiving.
 * Users can override databaseURL / apiKey in the Multiplayer Room panel if needed.
 */
export const DEFAULT_FIREBASE_CONFIG = {
  projectId: 'polarbeardiving-dca94',
  databaseURL: 'https://polarbeardiving-dca94-default-rtdb.firebaseio.com',
  apiKey: '',
};

const FIREBASE_CFG_STORAGE_KEY = 'polarbeardiving_firebase_cfg_v1';

export interface FirebaseRoomConfig {
  projectId: string;
  databaseURL: string;
  apiKey: string;
}

export interface RemoteDiverState {
  id: string;
  name: string;
  x: number;
  y: number;
  z: number;
  headingRad: number;
  kickStyle: KickStyle;
  gpsChunks: number;
  updatedAt: number;
}

export type MultiplayerStatus = 'solo' | 'connecting' | 'connected' | 'error';

export interface MultiplayerSnapshot {
  status: MultiplayerStatus;
  roomCode: string;
  playerId: string;
  peers: RemoteDiverState[];
  errorMessage: string | null;
}

/** Low-frequency sync interval (250ms = 4 Hz) to save battery, bandwidth & free-tier quota */
export const MULTIPLAYER_SYNC_INTERVAL_MS = 250;
const STALE_PEER_TIMEOUT_MS = 9000;

export function loadSavedFirebaseConfig(): FirebaseRoomConfig {
  try {
    const raw = localStorage.getItem(FIREBASE_CFG_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<FirebaseRoomConfig>;
      return {
        projectId: parsed.projectId || DEFAULT_FIREBASE_CONFIG.projectId,
        databaseURL: (parsed.databaseURL || DEFAULT_FIREBASE_CONFIG.databaseURL).replace(/\/+$/, ''),
        apiKey: parsed.apiKey || '',
      };
    }
  } catch {
    // ignore storage errors
  }
  return { ...DEFAULT_FIREBASE_CONFIG };
}

export function saveFirebaseConfig(cfg: FirebaseRoomConfig): void {
  try {
    localStorage.setItem(
      FIREBASE_CFG_STORAGE_KEY,
      JSON.stringify({
        ...cfg,
        databaseURL: cfg.databaseURL.replace(/\/+$/, ''),
      })
    );
  } catch {
    // ignore
  }
}

export function generateRoomCode(): string {
  const num = Math.floor(1000 + Math.random() * 9000);
  return `BEAR-${num}`;
}

function makePlayerId(): string {
  return `diver_${Math.random().toString(36).slice(2, 8)}_${Date.now().toString(36).slice(-4)}`;
}

export class MultiplayerRoomClient {
  private playerId: string = makePlayerId();
  private roomCode = '';
  private config: FirebaseRoomConfig = loadSavedFirebaseConfig();
  private timerId: number | null = null;
  private consecutiveErrors = 0;
  private latestLocalState: Omit<RemoteDiverState, 'id' | 'updatedAt'> | null = null;
  private onSnapshot: (snap: MultiplayerSnapshot) => void;
  private status: MultiplayerStatus = 'solo';
  private peers: RemoteDiverState[] = [];
  private errorMessage: string | null = null;

  constructor(onSnapshot: (snap: MultiplayerSnapshot) => void) {
    this.onSnapshot = onSnapshot;
  }

  public getSnapshot(): MultiplayerSnapshot {
    return {
      status: this.status,
      roomCode: this.roomCode,
      playerId: this.playerId,
      peers: this.peers,
      errorMessage: this.errorMessage,
    };
  }

  public updateLocalState(state: Omit<RemoteDiverState, 'id' | 'updatedAt'>): void {
    this.latestLocalState = state;
  }

  private emit(): void {
    this.onSnapshot(this.getSnapshot());
  }

  private buildPlayerUrl(roomCode: string, playerId: string): string {
    const base = this.config.databaseURL.replace(/\/+$/, '');
    const auth = this.config.apiKey ? `?auth=${encodeURIComponent(this.config.apiKey)}` : '';
    return `${base}/rooms/${encodeURIComponent(roomCode)}/players/${encodeURIComponent(playerId)}.json${auth}`;
  }

  private buildRoomPlayersUrl(roomCode: string): string {
    const base = this.config.databaseURL.replace(/\/+$/, '');
    const auth = this.config.apiKey ? `?auth=${encodeURIComponent(this.config.apiKey)}` : '';
    return `${base}/rooms/${encodeURIComponent(roomCode)}/players.json${auth}`;
  }

  public async joinRoom(
    roomCode: string,
    initialLocal: Omit<RemoteDiverState, 'id' | 'updatedAt'>,
    cfg?: FirebaseRoomConfig
  ): Promise<boolean> {
    this.leaveRoom();
    const cleanCode = roomCode.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '');
    if (!cleanCode) {
      this.status = 'error';
      this.errorMessage = '請輸入有效的房間代碼（例如 BEAR-1234）';
      this.emit();
      return false;
    }

    if (cfg) {
      this.config = { ...cfg, databaseURL: cfg.databaseURL.replace(/\/+$/, '') };
      saveFirebaseConfig(this.config);
    }

    if (!this.config.databaseURL.startsWith('https://')) {
      this.status = 'error';
      this.errorMessage = 'Firebase Database URL 格式不正確，已退回單人模式';
      this.emit();
      return false;
    }

    this.roomCode = cleanCode;
    this.latestLocalState = initialLocal;
    this.consecutiveErrors = 0;
    this.status = 'connecting';
    this.errorMessage = null;
    this.emit();

    const ok = await this.syncOnce();
    if (!ok) {
      this.leaveRoom(
        this.errorMessage || '無法連線至 Firebase Realtime Database（請確認已建立 RTDB 與公開讀寫規則），已退回單人模式'
      );
      return false;
    }

    this.status = 'connected';
    this.emit();
    this.timerId = window.setInterval(() => {
      void this.syncOnce();
    }, MULTIPLAYER_SYNC_INTERVAL_MS);
    return true;
  }

  private async syncOnce(): Promise<boolean> {
    if (!this.roomCode || !this.latestLocalState) return false;
    const now = Date.now();
    const payload: RemoteDiverState = {
      ...this.latestLocalState,
      id: this.playerId,
      updatedAt: now,
    };

    try {
      const controller = new AbortController();
      const timeout = window.setTimeout(() => controller.abort(), 4500);

      const putRes = await fetch(this.buildPlayerUrl(this.roomCode, this.playerId), {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        signal: controller.signal,
      });

      if (!putRes.ok) {
        window.clearTimeout(timeout);
        this.handleSyncFailure(`Firebase 回應錯誤 (${putRes.status})`);
        return false;
      }

      const getRes = await fetch(this.buildRoomPlayersUrl(this.roomCode), {
        method: 'GET',
        signal: controller.signal,
      });
      window.clearTimeout(timeout);

      if (!getRes.ok) {
        this.handleSyncFailure(`讀取房間狀態失敗 (${getRes.status})`);
        return false;
      }

      const raw = (await getRes.json()) as Record<string, RemoteDiverState> | null;
      const list: RemoteDiverState[] = [];
      if (raw && typeof raw === 'object') {
        for (const [pid, st] of Object.entries(raw)) {
          if (pid === this.playerId || !st) continue;
          if (now - (st.updatedAt || 0) <= STALE_PEER_TIMEOUT_MS) {
            list.push(st);
          }
        }
      }
      this.consecutiveErrors = 0;
      this.status = 'connected';
      this.peers = list;
      this.errorMessage = null;
      this.emit();
      return true;
    } catch {
      this.handleSyncFailure('網路逾時或 Firebase 連線中斷');
      return false;
    }
  }

  private handleSyncFailure(reason: string): void {
    this.consecutiveErrors += 1;
    this.errorMessage = reason;
    if (this.consecutiveErrors >= 3) {
      this.leaveRoom(`${reason}，已安全退回單人模式`);
    }
  }

  public leaveRoom(fallbackError: string | null = null): void {
    if (this.timerId !== null) {
      window.clearInterval(this.timerId);
      this.timerId = null;
    }
    if (this.roomCode && this.config.databaseURL.startsWith('https://')) {
      try {
        fetch(this.buildPlayerUrl(this.roomCode, this.playerId), {
          method: 'DELETE',
          keepalive: true,
        }).catch(() => {});
      } catch {
        // ignore
      }
    }
    this.roomCode = '';
    this.peers = [];
    this.status = fallbackError ? 'error' : 'solo';
    this.errorMessage = fallbackError;
    this.emit();
  }
}
