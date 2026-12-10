/**
 * Sintetizador retro basado en Web Audio API.
 * No usa archivos de audio: todos los efectos y la música chiptune se
 * generan con osciladores, ruido y envolventes.
 */
export class AudioEngine {
  constructor(muted = false) {
    this.ctx = null;
    this.master = null;
    this.sfxGain = null;
    this.musicGain = null;
    this.noiseBuffer = null;
    this.muted = muted;
    this.volume = 0.42;
    this.musicVolume = 0.14;
    this.musicTimer = null;
    this.musicStep = 0;
    this.nextMusicTime = 0;
    this.musicRunning = false;
    this.ducked = false;
    this.lastSfxAt = Object.create(null);

    // Reproductor de canciones del modo ritmo. Es independiente del
    // sintetizador chiptune, pero pasa por el mismo master (y por tanto por
    // el botón de mute).
    this.songSource = null;
    this.songBuffer = null;
    this.songGain = null;
    this.songAnalyser = null;
    this.songFrequencyData = null;
    this.songWaveformData = null;
    this.songPlaying = false;
    this.songStartedAt = 0;
    this.songOffset = 0;
    this.songDuration = 0;
    this.songToken = 0;
    this.songEndedHandler = null;
    this.silentAudio = null;
    this.silentAudioUrl = null;
    this.songFeatures = {
      bass: 0,
      lowMid: 0,
      mid: 0,
      high: 0,
      air: 0,
      energy: 0,
      brightness: 0,
      kick: false,
      kickStrength: 0,
    };
    this._songPreviousBass = 0;

    this._onVisibility = this._handleVisibility.bind(this);
    document.addEventListener('visibilitychange', this._onVisibility);
  }

  _isIOS() {
    return /iPad|iPhone|iPod/.test(navigator.userAgent) ||
      (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  }

  /**
   * Safari/iOS usa por defecto una sesión "ambient", que respeta el
   * interruptor de silencio. "playback" permite reproducir audio de juego
   * aunque el teléfono esté en modo silencio.
   */
  _configureAudioSession() {
    if (!navigator.audioSession) return false;
    try {
      navigator.audioSession.type = 'playback';
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Fallback para iOS anteriores a Safari 16.4. Un audio HTML silencioso
   * mantiene activa una sesión de reproducción mientras Web Audio genera
   * el sonido real.
   */
  _ensureSilentAudio() {
    if (this.silentAudio || !this._isIOS()) return;
    const sampleRate = 8000;
    const sampleCount = Math.floor(sampleRate * 0.25);
    const buffer = new ArrayBuffer(44 + sampleCount * 2);
    const view = new DataView(buffer);
    const writeString = (offset, text) => {
      for (let i = 0; i < text.length; i += 1) {
        view.setUint8(offset + i, text.charCodeAt(i));
      }
    };
    writeString(0, 'RIFF');
    view.setUint32(4, 36 + sampleCount * 2, true);
    writeString(8, 'WAVE');
    writeString(12, 'fmt ');
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true);
    view.setUint16(22, 1, true);
    view.setUint32(24, sampleRate, true);
    view.setUint32(28, sampleRate * 2, true);
    view.setUint16(32, 2, true);
    view.setUint16(34, 16, true);
    writeString(36, 'data');
    view.setUint32(40, sampleCount * 2, true);

    const url = URL.createObjectURL(new Blob([buffer], { type: 'audio/wav' }));
    const audio = document.createElement('audio');
    audio.src = url;
    audio.loop = true;
    audio.preload = 'auto';
    audio.playsInline = true;
    audio.setAttribute('playsinline', '');
    audio.volume = 0.01;
    audio.style.display = 'none';
    document.body.appendChild(audio);
    this.silentAudio = audio;
    this.silentAudioUrl = url;
  }

  _unlockIOSAudio() {
    this._configureAudioSession();
    if (!this._isIOS()) return;
    this._ensureSilentAudio();
    this.silentAudio?.play().catch(() => {});
  }

  /** Debe llamarse desde un gesto del usuario. */
  init() {
    this._unlockIOSAudio();
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
      return true;
    }

    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return false;

    try {
      this.ctx = new AudioContextClass();
      this.master = this.ctx.createGain();
      this.sfxGain = this.ctx.createGain();
      this.musicGain = this.ctx.createGain();
      this.songGain = this.ctx.createGain();
      this.songAnalyser = this.ctx.createAnalyser();

      this.master.gain.value = this.muted ? 0 : this.volume;
      this.sfxGain.gain.value = 1;
      this.musicGain.gain.value = this.ducked ? 0.045 : this.musicVolume;
      this.songGain.gain.value = 0.82;

      this.songAnalyser.fftSize = 2048;
      this.songAnalyser.smoothingTimeConstant = 0.74;
      this.songAnalyser.minDecibels = -92;
      this.songAnalyser.maxDecibels = -18;
      this.songFrequencyData = new Uint8Array(this.songAnalyser.frequencyBinCount);
      this.songWaveformData = new Uint8Array(this.songAnalyser.fftSize);

      this.sfxGain.connect(this.master);
      this.musicGain.connect(this.master);
      this.songAnalyser.connect(this.songGain);
      this.songGain.connect(this.master);
      this.master.connect(this.ctx.destination);

      this._createNoiseBuffer();
      return true;
    } catch {
      this.ctx = null;
      return false;
    }
  }

  _createNoiseBuffer() {
    const duration = 0.7;
    const sampleRate = this.ctx.sampleRate;
    const length = Math.floor(sampleRate * duration);
    const buffer = this.ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < length; i += 1) {
      const white = Math.random() * 2 - 1;
      last = last * 0.72 + white * 0.28;
      data[i] = last;
    }
    this.noiseBuffer = buffer;
  }

  _handleVisibility() {
    if (!this.ctx) return;
    if (document.hidden) {
      this.ctx.suspend().catch(() => {});
    } else if (!this.muted) {
      this._unlockIOSAudio();
      this.ctx.resume().catch(() => {});
    }
  }

  setMuted(muted) {
    this.muted = Boolean(muted);
    if (!this.master || !this.ctx) return;
    const now = this.ctx.currentTime;
    this.master.gain.cancelScheduledValues(now);
    this.master.gain.setTargetAtTime(this.muted ? 0 : this.volume, now, 0.025);
    if (!this.muted) {
      this._unlockIOSAudio();
      this.ctx.resume().catch(() => {});
    }
  }

  setDucked(ducked) {
    this.ducked = Boolean(ducked);
    if (!this.musicGain || !this.ctx) return;
    const now = this.ctx.currentTime;
    this.musicGain.gain.cancelScheduledValues(now);
    this.musicGain.gain.setTargetAtTime(this.ducked ? 0.045 : this.musicVolume, now, 0.08);
  }

  _tone(frequency, duration, type = 'square', volume = 0.08, slideTo = 0, delay = 0) {
    if (!this.ctx || this.muted) return;
    const ctx = this.ctx;
    const start = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(20, frequency), start);
    if (slideTo > 0) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), start + duration);
    }
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, volume), start + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(start);
    osc.stop(start + duration + 0.02);
  }

  _noise(duration = 0.08, volume = 0.06, filterFrequency = 1600, delay = 0) {
    if (!this.ctx || !this.noiseBuffer || this.muted) return;
    const ctx = this.ctx;
    const start = ctx.currentTime + delay;
    const source = ctx.createBufferSource();
    const gain = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    source.buffer = this.noiseBuffer;
    filter.type = 'bandpass';
    filter.frequency.value = filterFrequency;
    filter.Q.value = 0.9;
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    source.start(start);
    source.stop(start + duration + 0.02);
  }

  /** Reproduce un SFX con límite de frecuencia para no saturar hordas. */
  play(name) {
    if (!this.ctx || this.muted) return;
    const now = performance.now();
    const throttleValue = AudioEngine.THROTTLES[name] ?? 0;
    if (throttleValue > 0) {
      const last = this.lastSfxAt[name] ?? -9999;
      if (now - last < throttleValue) return;
      this.lastSfxAt[name] = now;
    }

    switch (name) {
      case 'hit':
        this._noise(0.045, 0.035, 1750);
        this._tone(120, 0.05, 'square', 0.025, 70);
        break;
      case 'gem':
        this._tone(880, 0.07, 'sine', 0.05, 1320);
        break;
      case 'coin':
        this._tone(1080, 0.06, 'square', 0.035, 1560);
        this._tone(1560, 0.05, 'sine', 0.025, 0, 0.045);
        break;
      case 'levelup':
        [523, 659, 784, 1046].forEach((freq, i) => {
          this._tone(freq, 0.17, 'triangle', 0.07, 0, i * 0.075);
        });
        break;
      case 'chest':
        [392, 523, 659, 784, 1046, 1318].forEach((freq, i) => {
          this._tone(freq, 0.22, i % 2 ? 'triangle' : 'square', 0.055, 0, i * 0.085);
        });
        this._noise(0.22, 0.03, 2300);
        break;
      case 'evolve':
        [261, 329, 392, 523, 659, 784, 1046].forEach((freq, i) => {
          this._tone(freq, 0.34, 'triangle', 0.075, 0, i * 0.11);
        });
        this._noise(0.5, 0.03, 2800);
        break;
      case 'hurt':
        this._tone(190, 0.2, 'sawtooth', 0.12, 68);
        this._noise(0.12, 0.06, 700);
        break;
      case 'heal':
        this._tone(392, 0.16, 'sine', 0.05, 523);
        this._tone(523, 0.2, 'triangle', 0.04, 784, 0.08);
        break;
      case 'magnet':
        this._tone(220, 0.42, 'sine', 0.055, 980);
        break;
      case 'rosary':
        this._tone(523, 0.65, 'triangle', 0.05, 261);
        this._tone(784, 0.5, 'sine', 0.045, 392, 0.05);
        this._noise(0.6, 0.035, 2100);
        break;
      case 'freeze':
        this._tone(1320, 0.55, 'sine', 0.055, 240);
        this._tone(880, 0.45, 'triangle', 0.03, 180, 0.05);
        break;
      case 'break':
        this._noise(0.12, 0.055, 900);
        this._tone(90, 0.1, 'square', 0.03, 50);
        break;
      case 'boss':
        this._tone(74, 0.85, 'sawtooth', 0.11, 42);
        this._tone(110, 0.7, 'square', 0.04, 55, 0.08);
        this._noise(0.4, 0.035, 420);
        break;
      case 'reaper':
        this._tone(55, 1.4, 'sawtooth', 0.13, 32);
        this._tone(82, 1.1, 'square', 0.055, 41, 0.1);
        this._noise(0.9, 0.06, 260);
        break;
      case 'select':
        this._tone(660, 0.08, 'square', 0.035, 880);
        break;
      case 'click':
        this._tone(440, 0.045, 'square', 0.025, 560);
        break;
      case 'error':
        this._tone(140, 0.15, 'square', 0.04, 110);
        break;
      case 'victory':
        [392, 523, 659, 784, 1046, 1318, 1568].forEach((freq, i) => {
          this._tone(freq, 0.6, 'triangle', 0.08, 0, i * 0.12);
        });
        break;
      case 'gameover':
        [392, 349, 311, 261, 196].forEach((freq, i) => {
          this._tone(freq, 0.5, 'sawtooth', 0.05, freq * 0.82, i * 0.16);
        });
        break;
      default:
        break;
    }
  }

  _scheduleMusicStep(step, time) {
    if (!this.ctx) return;
    const ctx = this.ctx;
    const melody = AudioEngine.MELODY;
    const bass = AudioEngine.BASS;
    const note = melody[step % melody.length];
    const bassNote = bass[step % bass.length];
    const stepDuration = 0.155;

    if (note > 0) {
      const lead = ctx.createOscillator();
      const leadGain = ctx.createGain();
      lead.type = 'square';
      lead.frequency.setValueAtTime(note, time);
      leadGain.gain.setValueAtTime(0.0001, time);
      leadGain.gain.exponentialRampToValueAtTime(0.026, time + 0.012);
      leadGain.gain.exponentialRampToValueAtTime(0.0001, time + stepDuration * 0.9);
      lead.connect(leadGain);
      leadGain.connect(this.musicGain);
      lead.start(time);
      lead.stop(time + stepDuration);
    }

    if (bassNote > 0) {
      const bassOsc = ctx.createOscillator();
      const bassGain = ctx.createGain();
      bassOsc.type = 'triangle';
      bassOsc.frequency.setValueAtTime(bassNote, time);
      bassGain.gain.setValueAtTime(0.0001, time);
      bassGain.gain.exponentialRampToValueAtTime(0.035, time + 0.02);
      bassGain.gain.exponentialRampToValueAtTime(0.0001, time + stepDuration * 1.5);
      bassOsc.connect(bassGain);
      bassGain.connect(this.musicGain);
      bassOsc.start(time);
      bassOsc.stop(time + stepDuration * 1.6);
    }

    if (step % 4 === 2) {
      const hat = ctx.createBufferSource();
      const hatGain = ctx.createGain();
      const filter = ctx.createBiquadFilter();
      hat.buffer = this.noiseBuffer;
      filter.type = 'highpass';
      filter.frequency.value = 6000;
      hatGain.gain.setValueAtTime(0.012, time);
      hatGain.gain.exponentialRampToValueAtTime(0.0001, time + 0.035);
      hat.connect(filter);
      filter.connect(hatGain);
      hatGain.connect(this.musicGain);
      hat.start(time);
      hat.stop(time + 0.04);
    }
  }

  startMusic() {
    if (!this.ctx || this.musicRunning) return;
    this.musicRunning = true;
    this.musicStep = 0;
    this.nextMusicTime = this.ctx.currentTime + 0.12;
    this.musicTimer = setInterval(() => {
      if (!this.ctx || !this.musicRunning) return;
      const horizon = this.ctx.currentTime + 0.42;
      let safety = 0;
      while (this.nextMusicTime < horizon && safety < 12) {
        this._scheduleMusicStep(this.musicStep, this.nextMusicTime);
        this.nextMusicTime += 0.155;
        this.musicStep = (this.musicStep + 1) % AudioEngine.MELODY.length;
        safety += 1;
      }
    }, 160);
  }

  stopMusic() {
    this.musicRunning = false;
    if (this.musicTimer !== null) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }

  // ======================================================================
  // Reproductor de canciones para el modo ritmo
  // ======================================================================

  async decodeAudioFile(file) {
    const ready = this.init();
    if (!ready || !this.ctx) throw new Error('Web Audio no está disponible.');
    await this.ctx.resume().catch(() => {});
    const arrayBuffer = await file.arrayBuffer();
    return new Promise((resolve, reject) => {
      const promise = this.ctx.decodeAudioData(
        arrayBuffer.slice(0),
        resolve,
        reject,
      );
      if (promise && typeof promise.then === 'function') {
        promise.then(resolve).catch(reject);
      }
    });
  }

  _stopSongSource() {
    if (!this.songSource) return;
    this.songSource.onended = null;
    try {
      this.songSource.stop();
    } catch {
      // La fuente puede no haber empezado todavía.
    }
    try {
      this.songSource.disconnect();
    } catch {
      // Ya estaba desconectada.
    }
    this.songSource = null;
  }

  async playSong(buffer, offset = 0) {
    if (!buffer) throw new Error('No hay canción cargada.');
    const ready = this.init();
    if (!ready || !this.ctx) throw new Error('Web Audio no está disponible.');
    if (this.ctx.state === 'suspended') await this.ctx.resume().catch(() => {});
    if (this.ctx.state !== 'running') {
      throw new Error('El navegador bloqueó el audio. Pulsa de nuevo para iniciar.');
    }

    this._stopSongSource();
    this.songBuffer = buffer;
    this.songDuration = buffer.duration;
    this.songOffset = Math.max(0, Math.min(buffer.duration - 0.01, Number(offset) || 0));
    this.songPlaying = true;
    this.songStartedAt = this.ctx.currentTime - this.songOffset;

    const source = this.ctx.createBufferSource();
    source.buffer = buffer;
    source.connect(this.songAnalyser);
    this.songSource = source;
    this.songToken += 1;
    const token = this.songToken;

    source.onended = () => {
      if (token !== this.songToken || this.songSource !== source) return;
      this.songPlaying = false;
      this.songSource = null;
      this.songOffset = this.songDuration;
      if (typeof this.songEndedHandler === 'function') this.songEndedHandler();
    };

    source.start(0, this.songOffset);
    return true;
  }

  pauseSong() {
    if (!this.songPlaying) return;
    this.songOffset = this.getSongTime();
    this.songPlaying = false;
    this.songToken += 1;
    this._stopSongSource();
  }

  async resumeSong() {
    if (!this.songBuffer || this.songPlaying) return false;
    return this.playSong(this.songBuffer, this.songOffset);
  }

  stopSong() {
    this.songPlaying = false;
    this.songToken += 1;
    this.songOffset = 0;
    this._stopSongSource();
    this.songFeatures.bass = 0;
    this.songFeatures.energy = 0;
    this.songFeatures.kick = false;
    this.songFeatures.kickStrength = 0;
  }

  clearSong() {
    this.stopSong();
    this.songBuffer = null;
    this.songDuration = 0;
    this.songOffset = 0;
    this.songEndedHandler = null;
  }

  setSongEndedHandler(handler) {
    this.songEndedHandler = typeof handler === 'function' ? handler : null;
  }

  setSongVolume(value) {
    if (!this.songGain || !this.ctx) return;
    const target = Math.max(0, Math.min(1, value));
    this.songGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.03);
  }

  getSongTime() {
    if (!this.songBuffer) return 0;
    if (!this.songPlaying) return Math.max(0, Math.min(this.songDuration, this.songOffset));
    return Math.max(
      0,
      Math.min(
        this.songDuration,
        this.songOffset + Math.max(0, this.ctx.currentTime - this.songStartedAt),
      ),
    );
  }

  getSongProgress() {
    return this.songDuration > 0 ? this.getSongTime() / this.songDuration : 0;
  }

  _averageSongBand(data, lowHz, highHz) {
    if (!this.ctx || !this.songAnalyser) return 0;
    const binHz = this.ctx.sampleRate / this.songAnalyser.fftSize;
    const start = Math.max(0, Math.floor(lowHz / binHz));
    const end = Math.min(data.length - 1, Math.ceil(highHz / binHz));
    if (end < start) return 0;
    let sum = 0;
    for (let i = start; i <= end; i += 1) sum += data[i];
    return sum / (end - start + 1) / 255;
  }

  updateSongAnalysis() {
    const f = this.songFeatures;
    if (!this.songAnalyser || !this.songFrequencyData || !this.songWaveformData || !this.songPlaying) {
      f.bass *= 0.9;
      f.lowMid *= 0.9;
      f.mid *= 0.9;
      f.high *= 0.9;
      f.air *= 0.9;
      f.energy *= 0.9;
      f.brightness *= 0.9;
      f.kick = false;
      f.kickStrength *= 0.8;
      return f;
    }

    this.songAnalyser.getByteFrequencyData(this.songFrequencyData);
    this.songAnalyser.getByteTimeDomainData(this.songWaveformData);
    const rawBass = this._averageSongBand(this.songFrequencyData, 24, 150);
    const rawLowMid = this._averageSongBand(this.songFrequencyData, 150, 420);
    const rawMid = this._averageSongBand(this.songFrequencyData, 420, 2200);
    const rawHigh = this._averageSongBand(this.songFrequencyData, 2200, 7200);
    const rawAir = this._averageSongBand(this.songFrequencyData, 7200, 15000);

    f.bass += (Math.pow(rawBass, 0.95) - f.bass) * 0.42;
    f.lowMid += (rawLowMid - f.lowMid) * 0.3;
    f.mid += (rawMid - f.mid) * 0.34;
    f.high += (rawHigh - f.high) * 0.36;
    f.air += (rawAir - f.air) * 0.32;
    f.energy += (
      Math.min(1, rawBass * 0.5 + rawLowMid * 0.24 + rawMid * 0.18 + rawHigh * 0.08) - f.energy
    ) * 0.28;
    f.brightness = Math.max(0, Math.min(1, f.high * 1.8 + f.air * 1.1));

    const flux = rawBass - this._songPreviousBass;
    const threshold = Math.max(0.055, f.bass * 0.24);
    const isKick = rawBass > 0.1 && flux > threshold;
    f.kick = isKick;
    f.kickStrength = isKick ? Math.max(0, Math.min(1, flux * 3.6 + rawBass * 0.55)) : f.kickStrength * 0.72;
    this._songPreviousBass = rawBass;
    return f;
  }

  getSongSpectrum() {
    return this.songFrequencyData;
  }

  getSongWaveform() {
    return this.songWaveformData;
  }

  getSongFeatures() {
    return this.songFeatures;
  }

  destroy() {
    this.stopMusic();
    this.clearSong();
    document.removeEventListener('visibilitychange', this._onVisibility);
    if (this.ctx) this.ctx.close().catch(() => {});
    this.ctx = null;
  }
}

/** Melodía de 32 pasos en La menor (0 = silencio). */
AudioEngine.MELODY = [
  523, 0, 659, 0, 784, 0, 659, 0,
  587, 0, 698, 0, 880, 0, 698, 0,
  523, 0, 659, 0, 784, 0, 1046, 0,
  932, 0, 784, 0, 659, 0, 587, 0,
];

/** Bajo lento, una nota cada 4 pasos para dar cuerpo gótico. */
AudioEngine.BASS = [
  131, 0, 0, 0, 131, 0, 0, 0,
  146, 0, 0, 0, 146, 0, 0, 0,
  131, 0, 0, 0, 164, 0, 0, 0,
  147, 0, 0, 0, 110, 0, 0, 0,
];

AudioEngine.THROTTLES = {
  hit: 42,
  gem: 55,
  coin: 45,
  hurt: 170,
  break: 80,
};
