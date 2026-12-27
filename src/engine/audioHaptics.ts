/**
 * Lightweight Web Audio API + Vibration API feedback for mobile/tablet touch immersion.
 * Generates procedural underwater bubble hisses, BCD valve clicks, and flashlight clicks
 * with zero external audio asset dependencies.
 */
class UnderwaterAudioHaptics {
  private ctx: AudioContext | null = null;
  private lastBubbleTime = 0;
  private muted = false;
  private musicMaster: GainNode | null = null;
  private musicFilter: BiquadFilterNode | null = null;
  private musicOscs: OscillatorNode[] = [];
  private musicTimer: number | null = null;
  private uwMaster: GainNode | null = null;
  private uwFlowFilter: BiquadFilterNode | null = null;
  private uwFlowSource: AudioBufferSourceNode | null = null;
  private uwFlowLfo: OscillatorNode | null = null;
  private uwBubbleTimer: number | null = null;
  private lastWhooshMs = 0;
  private lastWhaleMs = 0;

  public isMuted(): boolean {
    return this.muted;
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.musicMaster && this.ctx) {
      this.musicMaster.gain.setTargetAtTime(muted ? 0 : 0.24, this.ctx.currentTime, 0.15);
    }
    if (this.uwMaster && this.ctx) {
      this.uwMaster.gain.setTargetAtTime(muted ? 0 : 0.22, this.ctx.currentTime, 0.15);
    }
  }

  /**
   * Starts continuous procedural underwater ocean current flow + gentle background bubble ambience.
   */
  public startUnderwaterAmbience(): void {
    const ctx = this.ensureContext();
    if (!ctx || this.uwMaster) return;

    const master = ctx.createGain();
    master.gain.value = this.muted ? 0 : 0.22;
    master.connect(ctx.destination);
    this.uwMaster = master;

    // 3-second seamless brown/pink underwater current noise loop
    const len = ctx.sampleRate * 3;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const ch = buf.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      lastOut = (lastOut + 0.03 * white) / 1.03;
      ch[i] = lastOut * 3.2;
    }

    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;

    const lpf = ctx.createBiquadFilter();
    lpf.type = 'lowpass';
    lpf.frequency.value = 260;
    lpf.Q.value = 0.85;

    const flowGain = ctx.createGain();
    flowGain.gain.value = 0.42;

    src.connect(lpf);
    lpf.connect(flowGain);
    flowGain.connect(master);
    src.start();
    this.uwFlowSource = src;
    this.uwFlowFilter = lpf;

    // Slow ocean surge LFO modulating current filter cutoff
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.frequency.value = 0.18;
    lfoGain.gain.value = 75;
    lfo.connect(lfoGain);
    lfoGain.connect(lpf.frequency);
    lfo.start();
    this.uwFlowLfo = lfo;

    // Soft ambient background bubbles + authentic coral reef snapping-shrimp crackle
    this.uwBubbleTimer = window.setInterval(() => {
      if (!this.ctx || !this.uwMaster || this.muted || this.ctx.state !== 'running') return;
      const now = this.ctx.currentTime;
      const count = Math.random() < 0.45 ? 2 : 1;
      for (let b = 0; b < count; b++) {
        const delay = b * (0.08 + Math.random() * 0.12);
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        const startF = 380 + Math.random() * 480;
        osc.type = 'sine';
        osc.frequency.setValueAtTime(startF, now + delay);
        osc.frequency.exponentialRampToValueAtTime(startF * 1.95, now + delay + 0.09);
        g.gain.setValueAtTime(0.001, now + delay);
        g.gain.linearRampToValueAtTime(0.055 + Math.random() * 0.04, now + delay + 0.02);
        g.gain.exponentialRampToValueAtTime(0.001, now + delay + 0.11);
        osc.connect(g);
        g.connect(this.uwMaster);
        osc.start(now + delay);
        osc.stop(now + delay + 0.12);
      }
      // Authentic coral reef snapping-shrimp micro-crackles
      if (Math.random() < 0.65) {
        const pops = 1 + Math.floor(Math.random() * 3);
        for (let p = 0; p < pops; p++) {
          const pDelay = Math.random() * 0.75;
          const pOsc = this.ctx.createOscillator();
          const pGain = this.ctx.createGain();
          pOsc.type = 'triangle';
          pOsc.frequency.setValueAtTime(2400 + Math.random() * 2100, now + pDelay);
          pOsc.frequency.exponentialRampToValueAtTime(900, now + pDelay + 0.012);
          pGain.gain.setValueAtTime(0.014, now + pDelay);
          pGain.gain.exponentialRampToValueAtTime(0.0005, now + pDelay + 0.014);
          pOsc.connect(pGain);
          pGain.connect(this.uwMaster);
          pOsc.start(now + pDelay);
          pOsc.stop(now + pDelay + 0.016);
        }
      }
    }, 950);
  }

  public updateUnderwaterAmbience(currentSpeedMs: number): void {
    if (!this.uwFlowFilter || !this.ctx) return;
    const targetFreq = Math.min(520, 180 + Math.abs(currentSpeedMs) * 260);
    this.uwFlowFilter.frequency.setTargetAtTime(targetFreq, this.ctx.currentTime, 0.4);
  }

  public stopUnderwaterAmbience(): void {
    if (this.uwBubbleTimer !== null) {
      clearInterval(this.uwBubbleTimer);
      this.uwBubbleTimer = null;
    }
    try {
      this.uwFlowSource?.stop();
    } catch {
      // ignore
    }
    try {
      this.uwFlowLfo?.stop();
    } catch {
      // ignore
    }
    this.uwFlowSource = null;
    this.uwFlowLfo = null;
    this.uwFlowFilter = null;
    if (this.uwMaster) {
      this.uwMaster.disconnect();
      this.uwMaster = null;
    }
  }

  public startAmbientMusic(): void {
    const ctx = this.ensureContext();
    if (!ctx || this.musicMaster) return;

    const master = ctx.createGain();
    master.gain.value = this.muted ? 0 : 0.24;

    const lpf = ctx.createBiquadFilter();
    lpf.type = 'lowpass';
    lpf.frequency.value = 185;
    lpf.Q.value = 0.9;

    master.connect(lpf);
    lpf.connect(ctx.destination);
    this.musicMaster = master;
    this.musicFilter = lpf;

    // Warm sub-bass ocean drone (A1 55Hz + E2 82.4Hz)
    const freqs = [55, 82.41];
    freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = idx === 0 ? 'sine' : 'triangle';
      osc.frequency.value = f;
      g.gain.value = idx === 0 ? 0.36 : 0.14;
      osc.connect(g);
      g.connect(master);
      osc.start();
      this.musicOscs.push(osc);
    });

    // Slow breathing LFO on drone filter
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.frequency.value = 0.12;
    lfoGain.gain.value = 55;
    lfo.connect(lfoGain);
    lfoGain.connect(lpf.frequency);
    lfo.start();
    this.musicOscs.push(lfo);

    // Melodic deep-bass pentatonic pulse every 2.8s
    const bassNotes = [55, 65.41, 73.42, 82.41, 98.0];
    let step = 0;
    this.musicTimer = window.setInterval(() => {
      if (!this.ctx || !this.musicMaster || this.muted) return;
      const now = this.ctx.currentTime;
      const noteFreq = bassNotes[(step * 2 + (step % 3)) % bassNotes.length];
      step++;
      const osc = this.ctx.createOscillator();
      const noteGain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(noteFreq, now);
      noteGain.gain.setValueAtTime(0.001, now);
      noteGain.gain.linearRampToValueAtTime(0.26, now + 0.35);
      noteGain.gain.exponentialRampToValueAtTime(0.001, now + 2.4);
      osc.connect(noteGain);
      noteGain.connect(this.musicMaster);
      osc.start(now);
      osc.stop(now + 2.5);
    }, 2800);
  }

  public stopAmbientMusic(): void {
    if (this.musicTimer !== null) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
    this.musicOscs.forEach((o) => {
      try {
        o.stop();
      } catch {
        // ignore
      }
    });
    this.musicOscs = [];
    if (this.musicMaster) {
      this.musicMaster.disconnect();
      this.musicMaster = null;
    }
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public triggerHaptic(pattern: number | number[]): void {
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      try {
        navigator.vibrate(pattern);
      } catch {
        // Ignore unsupported environments
      }
    }
  }

  public playBcdHiss(isInflate: boolean): void {
    if (this.muted) return;
    const now = performance.now();
    if (now - this.lastBubbleTime < 140) return;
    this.lastBubbleTime = now;

    this.triggerHaptic(isInflate ? 14 : 10);

    const ctx = this.ensureContext();
    if (!ctx) return;

    const duration = 0.14;
    const bufferSize = Math.floor(ctx.sampleRate * duration);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.6));
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = isInflate ? 950 : 480;
    filter.Q.value = isInflate ? 2.2 : 1.4;

    const gain = ctx.createGain();
    gain.gain.value = isInflate ? 0.11 : 0.14;

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start();
  }

  public playFlashlightClick(): void {
    if (this.muted) return;
    this.triggerHaptic(18);
    const ctx = this.ensureContext();
    if (!ctx) return;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(1200, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(280, ctx.currentTime + 0.04);

    gain.gain.setValueAtTime(0.12, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.045);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.05);
  }

  public playDiscoveryChime(): void {
    if (this.muted) return;
    this.triggerHaptic([15, 40, 25]);
    const ctx = this.ensureContext();
    if (!ctx) return;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(523.25, ctx.currentTime);
    osc.frequency.setValueAtTime(659.25, ctx.currentTime + 0.09);
    osc.frequency.setValueAtTime(783.99, ctx.currentTime + 0.18);

    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.36);
  }

  /**
   * Depth-adaptive procedural scuba regulator exhale bubble burst sound.
   */
  public playExhaleBubbles(depthM = 8): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const depthRatio = Math.max(0, Math.min(1, depthM / 35));
    const duration = 0.65 + depthRatio * 0.14;
    const bufferSize = Math.floor(ctx.sampleRate * duration);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      const t = i / bufferSize;
      // Modulated low-frequency bubble rumble
      const envelope = Math.sin(t * Math.PI) * (0.65 + 0.35 * Math.sin(t * 48));
      data[i] = (Math.random() * 2 - 1) * envelope;
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    const startFreq = 370 - depthRatio * 130;
    const endFreq = 660 - depthRatio * 190;
    filter.frequency.setValueAtTime(startFreq, ctx.currentTime);
    filter.frequency.exponentialRampToValueAtTime(endFreq, ctx.currentTime + duration);
    filter.Q.value = 1.55 + depthRatio * 0.35;

    const gain = ctx.createGain();
    gain.gain.value = 0.09;

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start();
  }

  /**
   * Hydrodynamic low-frequency whoosh when a Manta, Shark, or Sea Turtle glides close.
   */
  public playPelagicWhoosh(pan = 0): void {
    if (this.muted) return;
    const nowMs = performance.now();
    if (nowMs - this.lastWhooshMs < 9500) return;
    this.lastWhooshMs = nowMs;
    this.triggerHaptic([12, 35, 18]);

    const ctx = this.ensureContext();
    if (!ctx) return;
    const duration = 1.05;
    const bufferSize = Math.floor(ctx.sampleRate * duration);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      const t = i / bufferSize;
      data[i] = (Math.random() * 2 - 1) * Math.sin(t * Math.PI);
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    const lpf = ctx.createBiquadFilter();
    lpf.type = 'lowpass';
    lpf.frequency.setValueAtTime(85, ctx.currentTime);
    lpf.frequency.exponentialRampToValueAtTime(210, ctx.currentTime + 0.45);
    lpf.frequency.exponentialRampToValueAtTime(70, ctx.currentTime + duration);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, ctx.currentTime);
    gain.gain.linearRampToValueAtTime(0.14, ctx.currentTime + 0.4);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);

    const panner = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
    noise.connect(lpf);
    lpf.connect(gain);
    if (panner) {
      panner.pan.setValueAtTime(Math.max(-1, Math.min(1, pan)), ctx.currentTime);
      gain.connect(panner);
      panner.connect(ctx.destination);
    } else {
      gain.connect(ctx.destination);
    }
    noise.start();
  }

  /**
   * Ethereal distant whale hydrophone song for deep/pelagic immersion.
   */
  public playDistantWhaleCall(pan = 0): void {
    if (this.muted) return;
    const nowMs = performance.now();
    if (nowMs - this.lastWhaleMs < 32000) return;
    this.lastWhaleMs = nowMs;

    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const lpf = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(175, now);
    osc.frequency.exponentialRampToValueAtTime(295, now + 0.9);
    osc.frequency.exponentialRampToValueAtTime(132, now + 2.5);

    lpf.type = 'lowpass';
    lpf.frequency.value = 340;

    gain.gain.setValueAtTime(0.0008, now);
    gain.gain.linearRampToValueAtTime(0.032, now + 0.75);
    gain.gain.exponentialRampToValueAtTime(0.0005, now + 2.6);

    const panner = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
    osc.connect(lpf);
    lpf.connect(gain);
    if (panner) {
      panner.pan.setValueAtTime(Math.max(-1, Math.min(1, pan)), now);
      gain.connect(panner);
      panner.connect(ctx.destination);
    } else {
      gain.connect(ctx.destination);
    }
    osc.start(now);
    osc.stop(now + 2.65);
  }

  public setDepthLowPass(depthM: number): void {
    if (!this.ctx || !this.musicFilter) return;
    const cutoff = Math.max(95, 290 - depthM * 5.2);
    this.musicFilter.frequency.setTargetAtTime(cutoff, this.ctx.currentTime, 0.25);
  }

  public playSpatialPing(pan: number, freq = 420): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const panner = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    gain.gain.setValueAtTime(0.05, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35);
    if (panner) {
      panner.pan.setValueAtTime(Math.max(-1, Math.min(1, pan)), ctx.currentTime);
      osc.connect(gain);
      gain.connect(panner);
      panner.connect(ctx.destination);
    } else {
      osc.connect(gain);
      gain.connect(ctx.destination);
    }
    osc.start();
    osc.stop(ctx.currentTime + 0.36);
  }

  public playAscentAlarm(): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    [880, 1046].forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'square';
      const t0 = ctx.currentTime + idx * 0.11;
      osc.frequency.setValueAtTime(f, t0);
      gain.gain.setValueAtTime(0.035, t0);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.09);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t0);
      osc.stop(t0 + 0.1);
    });
  }

  public playSafetyStopCompleteChord(): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const t0 = ctx.currentTime + idx * 0.07;
      osc.frequency.setValueAtTime(f, t0);
      gain.gain.setValueAtTime(0.06, t0);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.55);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t0);
      osc.stop(t0 + 0.58);
    });
  }

  public triggerCollisionHaptic(): void {
    this.triggerHaptic([45, 35, 60]);
  }

  public triggerLegendaryHaptic(): void {
    this.triggerHaptic([18, 30, 18, 30, 28]);
  }

  public triggerHeartbeatHaptic(): void {
    this.triggerHaptic([22, 90, 22]);
  }

  private lastVoiceAlertMs = 0;

  /** E1: Ear-squeeze / pressure warning tone & haptic pulse */
  public playEarSqueezeAlert(): void {
    this.triggerHaptic([35, 30, 50]);
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(520, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(340, ctx.currentTime + 0.18);
    gain.gain.setValueAtTime(0.09, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.2);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.22);
  }

  /** E3: Debounced Dive Computer Voice Alert via Web Speech API */
  public speakDiveAlert(text: string, langCode = 'zh-TW'): void {
    if (this.muted || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const now = performance.now();
    if (now - this.lastVoiceAlertMs < 9000) return;
    this.lastVoiceAlertMs = now;
    try {
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = langCode === 'ja' ? 'ja-JP' : langCode === 'en' ? 'en-US' : langCode === 'fr' ? 'fr-FR' : 'zh-TW';
      utter.rate = 1.05;
      utter.volume = 0.8;
      window.speechSynthesis.speak(utter);
    } catch {
      // ignore unsupported speechSynthesis
    }
  }
}

export const audioHaptics = new UnderwaterAudioHaptics();
