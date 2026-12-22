export type GpsPedometerStatus =
  | 'idle'
  | 'active'
  | 'denied'
  | 'unavailable'
  | 'iframe-blocked';

export interface GpsPedometerSnapshot {
  status: GpsPedometerStatus;
  steps: number;
  distanceM: number;
  forwardDirection: 1 | -1;
  lastHeadingDeg: number | null;
  unlockedChunks: number;
  errorReason: string | null;
  hasLiveGps: boolean;
  hasLiveMotion: boolean;
}

/** Tunable step-to-distance conversion (meters per step) */
export const STEP_LENGTH_M = 0.72;
/** Tunable distance interval (meters) before generating a new underwater map chunk */
export const CHUNK_INTERVAL_M = 25;

function haversineMeters(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371000;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export interface GpsPedometerCallbacks {
  onMoveStep: (deltaMeters: number, headingDeltaRad: number, unlockedChunks: number) => void;
  onStatusChange: (snapshot: GpsPedometerSnapshot) => void;
}

/**
 * Combines browser Geolocation (GPS position + course heading) and DeviceMotion
 * accelerometer step-peak detection (with graceful GAS-iframe/desktop fallback & simulator).
 */
export class GpsPedometerController {
  private callbacks: GpsPedometerCallbacks;
  private watchId: number | null = null;
  private lastCoords: { lat: number; lon: number } | null = null;
  private lastStepTimeMs = 0;
  private lastCompassDeg: number | null = null;
  private motionListener: ((e: DeviceMotionEvent) => void) | null = null;
  private orientListener: ((e: DeviceOrientationEvent) => void) | null = null;

  private snapshot: GpsPedometerSnapshot = {
    status: 'idle',
    steps: 0,
    distanceM: 0,
    forwardDirection: 1,
    lastHeadingDeg: null,
    unlockedChunks: 0,
    errorReason: null,
    hasLiveGps: false,
    hasLiveMotion: false,
  };

  constructor(callbacks: GpsPedometerCallbacks) {
    this.callbacks = callbacks;
  }

  public getSnapshot(): GpsPedometerSnapshot {
    return { ...this.snapshot };
  }

  public setForwardDirection(dir: 1 | -1): void {
    this.snapshot.forwardDirection = dir;
    this.emitStatus();
  }

  public start(): void {
    this.stop();
    this.snapshot.status = 'active';
    this.snapshot.errorReason = null;

    // 1. Geolocation watch (with iframe & permission error protection)
    if (typeof navigator !== 'undefined' && 'geolocation' in navigator) {
      try {
        this.watchId = navigator.geolocation.watchPosition(
          (pos) => {
            this.snapshot.hasLiveGps = true;
            this.snapshot.status = 'active';
            this.snapshot.errorReason = null;

            const { latitude, longitude, heading } = pos.coords;
            let gpsMoveM = 0;
            if (this.lastCoords) {
              const d = haversineMeters(
                this.lastCoords.lat,
                this.lastCoords.lon,
                latitude,
                longitude
              );
              // Filter GPS jitter (< 1.2m) and huge teleport spikes (> 40m)
              if (d >= 1.2 && d <= 40) {
                gpsMoveM = d;
              }
            }
            this.lastCoords = { lat: latitude, lon: longitude };

            let headingDeltaRad = 0;
            if (typeof heading === 'number' && Number.isFinite(heading)) {
              if (this.snapshot.lastHeadingDeg !== null) {
                let diffDeg = heading - this.snapshot.lastHeadingDeg;
                while (diffDeg > 180) diffDeg -= 360;
                while (diffDeg < -180) diffDeg += 360;
                headingDeltaRad = (diffDeg * Math.PI) / 180;
              }
              this.snapshot.lastHeadingDeg = heading;
            }

            if (gpsMoveM > 0 || Math.abs(headingDeltaRad) > 0.01) {
              this.applyDisplacement(gpsMoveM * this.snapshot.forwardDirection, headingDeltaRad, false);
            } else {
              this.emitStatus();
            }
          },
          (err) => {
            if (err.code === err.PERMISSION_DENIED) {
              const msg = err.message || '';
              this.snapshot.status = msg.toLowerCase().includes('permissions policy')
                ? 'iframe-blocked'
                : 'denied';
              this.snapshot.errorReason =
                this.snapshot.status === 'iframe-blocked'
                  ? 'Apps Script / iframe 環境阻擋定位，請改用計步模擬或按鈕模式'
                  : 'GPS 定位權限被拒，可使用模擬計步測試或切回按鈕模式';
            } else {
              this.snapshot.status = 'unavailable';
              this.snapshot.errorReason = '目前無法取得 GPS 訊號（可使用下方模擬計步）';
            }
            this.emitStatus();
          },
          { enableHighAccuracy: true, maximumAge: 3000, timeout: 8000 }
        );
      } catch {
        this.snapshot.status = 'unavailable';
        this.snapshot.errorReason = '裝置或瀏覽器不支援 GPS';
      }
    } else {
      this.snapshot.status = 'unavailable';
      this.snapshot.errorReason = '瀏覽器不支援 Geolocation（可使用計步模擬）';
    }

    // 2. DeviceMotion accelerometer pedometer
    if (typeof window !== 'undefined' && 'DeviceMotionEvent' in window) {
      const dm = DeviceMotionEvent as unknown as {
        requestPermission?: () => Promise<'granted' | 'denied'>;
      };
      if (typeof dm.requestPermission === 'function') {
        dm.requestPermission()
          .then((res) => {
            if (res === 'granted') this.attachMotionListeners();
          })
          .catch(() => {});
      } else {
        this.attachMotionListeners();
      }
    }

    this.emitStatus();
  }

  private attachMotionListeners(): void {
    this.motionListener = (e: DeviceMotionEvent) => {
      const acc = e.accelerationIncludingGravity || e.acceleration;
      if (!acc) return;
      const mag = Math.hypot(acc.x || 0, acc.y || 0, acc.z || 0);
      const now = performance.now();
      // Peak threshold for walking cadence with 320ms debounce
      if (mag > 11.4 && now - this.lastStepTimeMs > 320) {
        this.lastStepTimeMs = now;
        this.snapshot.hasLiveMotion = true;
        this.applyDisplacement(STEP_LENGTH_M * this.snapshot.forwardDirection, 0, true);
      }
    };
    window.addEventListener('devicemotion', this.motionListener);

    this.orientListener = (e: DeviceOrientationEvent) => {
      if (typeof e.alpha !== 'number') return;
      if (this.lastCompassDeg !== null) {
        let diff = e.alpha - this.lastCompassDeg;
        while (diff > 180) diff -= 360;
        while (diff < -180) diff += 360;
        if (Math.abs(diff) > 1.2 && Math.abs(diff) < 45) {
          this.callbacks.onMoveStep(0, (diff * Math.PI) / 180, this.snapshot.unlockedChunks);
        }
      }
      this.lastCompassDeg = e.alpha;
    };
    window.addEventListener('deviceorientation', this.orientListener);
  }

  public simulateStep(dir: 1 | -1): void {
    this.applyDisplacement(STEP_LENGTH_M * dir, 0, true);
  }

  public simulateTurn(deltaDeg: number): void {
    const rad = (deltaDeg * Math.PI) / 180;
    this.snapshot.lastHeadingDeg = ((this.snapshot.lastHeadingDeg ?? 0) + deltaDeg + 360) % 360;
    this.callbacks.onMoveStep(0, rad, this.snapshot.unlockedChunks);
    this.emitStatus();
  }

  public simulateGpsAdvance(meters: number): void {
    const stepsApprox = Math.max(1, Math.round(Math.abs(meters) / STEP_LENGTH_M));
    this.snapshot.steps += stepsApprox;
    this.applyDisplacement(meters, 0, false);
  }

  private applyDisplacement(deltaMeters: number, headingDeltaRad: number, countStep: boolean): void {
    if (countStep) {
      this.snapshot.steps += 1;
    }
    this.snapshot.distanceM += Math.abs(deltaMeters);
    const nextChunks = Math.floor(this.snapshot.distanceM / CHUNK_INTERVAL_M);
    if (nextChunks > this.snapshot.unlockedChunks) {
      this.snapshot.unlockedChunks = nextChunks;
    }
    this.callbacks.onMoveStep(deltaMeters, headingDeltaRad, this.snapshot.unlockedChunks);
    this.emitStatus();
  }

  private emitStatus(): void {
    this.callbacks.onStatusChange(this.getSnapshot());
  }

  public stop(): void {
    if (this.watchId !== null && typeof navigator !== 'undefined' && 'geolocation' in navigator) {
      navigator.geolocation.clearWatch(this.watchId);
      this.watchId = null;
    }
    if (this.motionListener) {
      window.removeEventListener('devicemotion', this.motionListener);
      this.motionListener = null;
    }
    if (this.orientListener) {
      window.removeEventListener('deviceorientation', this.orientListener);
      this.orientListener = null;
    }
    this.lastCoords = null;
    this.lastCompassDeg = null;
  }
}
