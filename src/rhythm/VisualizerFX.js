/**
 * Capa de visualizaciones especiales basada en las 16 escenas de VisualEX
 * Player. Se activa en hitos de combo, evoluciones, cambios de pista y
 * otros momentos puntuales. No bloquea la entrada.
 */
export class VisualizerFX {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.dpr = 1;
    this.offCanvas = document.createElement('canvas');
    this.offCtx = this.offCanvas.getContext('2d');
    this.active = false;
    this.duration = 0;
    this.remaining = 0;
    this.strength = 1;
    this.palette = null;
    this.fakeSpectrum = new Uint8Array(1024);
    this.fakeWaveform = new Uint8Array(2048);
    this.state = {
      w: this.width,
      h: this.height,
      cx: this.width / 2,
      cy: this.height / 2,
      dpr: this.dpr,
      time: 0,
      dt: 0,
      ambientTime: 0,
      beat: 0,
      beatInt: 0,
      beatFrac: 0,
      bpm: 120,
      pulse: 0,
      quality: 0.62,
      bass: 0,
      lowMid: 0,
      mid: 0,
      high: 0,
      air: 0,
      energy: 0,
      brightness: 0,
      kick: false,
      kickStrength: 0,
      spectrum: this.fakeSpectrum,
      waveform: this.fakeWaveform,
      palette: null,
      phase: 'ACTIVE',
      reactive: 1,
      sceneIndex: 0,
      sceneAlpha: 1,
    };
    const coarsePointer = window.matchMedia?.('(pointer: coarse)').matches ?? false;
    this.lowQuality = coarsePointer || (navigator.hardwareConcurrency || 8) <= 4;
    this.state.quality = this.lowQuality ? 0.4 : 0.62;

    this.VisualEX = window.VisualEX;
    this.director = this.VisualEX?.SceneDirector ? new this.VisualEX.SceneDirector() : null;
    if (this.director) {
      this.palette = this.VisualEX.makePalette(196);
      this.director.hue = 196;
      this.director.palette = this.palette;
      this.state.palette = this.palette;
    }
    this.resize();
  }

  resize() {
    this.width = Math.max(320, window.innerWidth);
    this.height = Math.max(240, window.innerHeight);
    this.dpr = 1;
    this.canvas.width = Math.floor(this.width * this.dpr);
    this.canvas.height = Math.floor(this.height * this.dpr);
    this.offCanvas.width = this.canvas.width;
    this.offCanvas.height = this.canvas.height;
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    this.offCtx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    this.ctx.imageSmoothingEnabled = true;
    this.offCtx.imageSmoothingEnabled = true;
    this.state.w = this.width;
    this.state.h = this.height;
    this.state.cx = this.width / 2;
    this.state.cy = this.height / 2;
    this.state.dpr = this.dpr;
    this.state.quality = window.matchMedia?.('(pointer: coarse)').matches ? 0.48 : 0.62;
    if (!this.active) this.ctx.clearRect(0, 0, this.width, this.height);
  }

  _selectScene(scene) {
    const scenes = this.VisualEX?.SCENES;
    if (!scenes?.length) return false;
    let index = Math.floor(Math.random() * scenes.length);
    if (typeof scene === 'number') {
      index = ((scene % scenes.length) + scenes.length) % scenes.length;
    } else if (typeof scene === 'string') {
      const found = scenes.findIndex((item) => item.name === scene || item.id === Number(scene));
      if (found >= 0) index = found;
    }
    this.director.currentIndex = index;
    this.director.currentScene = scenes[index];
    this.director.hue = (this.director.hue + 137.508 + Math.random() * 26) % 360;
    this.director.palette = this.VisualEX.makePalette(this.director.hue);
    this.director.fade = 1;
    this.director.flash = 0;
    this.palette = this.director.palette;
    this.state.palette = this.palette;
    this.state.sceneIndex = index;
    this.state.sceneAlpha = 1;
    if (typeof this.director.currentScene?.enter === 'function') {
      this.director.currentScene.enter(this.state);
    }
    return true;
  }

  trigger(options = {}) {
    if (!this.director) return false;
    const duration = Math.max(0.7, options.duration ?? 2.2);
    const scene = options.scene;
    if (!this._selectScene(scene)) return false;
    this.active = true;
    this.duration = duration;
    this.remaining = duration;
    this.strength = options.strength ?? 1;
    this.state.time = 0;
    this.state.ambientTime = 0;
    this.state.beat = Number.isFinite(options.beat) ? options.beat : 0;
    this.state.beatInt = Math.floor(this.state.beat);
    this.state.beatFrac = this.state.beat - this.state.beatInt;
    this.state.pulse = 0.9;
    this.state.bpm = options.bpm ?? 120;
    this.state.phase = 'ACTIVE';
    this.state.reactive = 1;
    this.state.sceneAlpha = 1;
    this.canvas.style.opacity = '1';
    return true;
  }

  triggerCombo(combo, bpm = 120, beat = 0) {
    const scenes = [0, 3, 5, 9, 11, 12, 14];
    const scene = scenes[Math.floor(Math.random() * scenes.length)];
    return this.trigger({
      scene,
      bpm,
      beat,
      duration: 1.8,
      strength: combo >= 100 ? 1.25 : 0.9,
    });
  }

  triggerEvolution(bpm = 120, beat = 0) {
    const scenes = [12, 7, 3, 13, 15];
    return this.trigger({
      scene: scenes[Math.floor(Math.random() * scenes.length)],
      bpm,
      beat,
      duration: 3.2,
      strength: 1.35,
    });
  }

  triggerStageClear(bpm = 120, beat = 0) {
    return this.trigger({
      scene: 12,
      bpm,
      beat,
      duration: 2.8,
      strength: 1.2,
    });
  }

  triggerBoss(bpm = 120, beat = 0) {
    return this.trigger({
      scene: Math.random() < 0.5 ? 0 : 10,
      bpm,
      beat,
      duration: 2.6,
      strength: 1.25,
    });
  }

  clear() {
    this.active = false;
    this.remaining = 0;
    this.ctx.clearRect(0, 0, this.width, this.height);
  }

  update(dt, features = null, bpm = 120, spectrum = null, waveform = null) {
    if (!this.active) return;
    this.remaining -= dt;
    if (this.remaining <= 0) {
      this.active = false;
      this.ctx.clearRect(0, 0, this.width, this.height);
      return;
    }

    const elapsed = this.duration - this.remaining;
    const fadeIn = Math.min(1, elapsed / 0.22);
    const fadeOut = Math.min(1, this.remaining / 0.5);
    this.state.sceneAlpha = Math.max(0, Math.min(1, fadeIn * fadeOut));
    this.state.time += dt;
    this.state.ambientTime += dt;
    this.state.dt = Math.min(dt, 1 / 30);
    this.state.bpm = bpm > 0 ? bpm : 120;

    const beatSeconds = 60 / this.state.bpm;
    this.state.beat += dt / beatSeconds;
    const beatInt = Math.floor(this.state.beat);
    if (beatInt !== this.state.beatInt) {
      this.state.beatInt = beatInt;
      this.state.pulse = Math.max(this.state.pulse, 0.62);
    }
    this.state.beatFrac = this.state.beat - beatInt;
    this.state.pulse = Math.max(0, this.state.pulse - dt * 4.2);

    const energy = features?.energy || 0;
    const useLive = energy > 0.018;
    if (useLive) {
      this.state.bass = features.bass;
      this.state.lowMid = features.lowMid;
      this.state.mid = features.mid;
      this.state.high = features.high;
      this.state.air = features.air;
      this.state.energy = features.energy;
      this.state.brightness = features.brightness;
      this.state.kick = features.kick;
      this.state.kickStrength = features.kickStrength;
    } else {
      const t = this.state.time;
      this.state.bass = 0.3 + Math.abs(Math.sin(t * 2.3)) * 0.28;
      this.state.lowMid = 0.24 + Math.abs(Math.sin(t * 1.6 + 1)) * 0.22;
      this.state.mid = 0.2 + Math.abs(Math.sin(t * 2.8 + 2)) * 0.2;
      this.state.high = 0.16 + Math.abs(Math.sin(t * 3.7 + 3)) * 0.16;
      this.state.air = 0.1 + Math.abs(Math.sin(t * 4.3)) * 0.1;
      this.state.energy = 0.3 + Math.abs(Math.sin(t * 2.1)) * 0.2;
      this.state.brightness = 0.4;
      this.state.kick = false;
      this.state.kickStrength = 0;
    }

    if (useLive && spectrum?.length) {
      this.state.spectrum = spectrum;
      this.state.waveform = waveform?.length ? waveform : this.fakeWaveform;
    } else {
      this.fillFakeSpectrum();
      this.state.spectrum = this.fakeSpectrum;
      this.state.waveform = this.fakeWaveform;
    }

    this.director.update(dt);
  }

  fillFakeSpectrum() {
    const t = this.state.time;
    for (let i = 0; i < this.fakeSpectrum.length; i += 1) {
      const p = i / this.fakeSpectrum.length;
      const envelope = Math.pow(1 - p, 1.6);
      const wave =
        Math.sin(i * 0.19 + t * 8.2) * 0.5 +
        Math.sin(i * 0.047 - t * 4.4) * 0.5;
      this.fakeSpectrum[i] = Math.max(0, Math.min(255, (0.2 + Math.abs(wave) * 0.6) * envelope * 255));
    }
    for (let i = 0; i < this.fakeWaveform.length; i += 1) {
      this.fakeWaveform[i] = 128 + Math.sin(i * 0.12 + t * 12) * 22;
    }
  }

  render() {
    if (!this.active || !this.director) {
      return;
    }
    const off = this.offCtx;
    off.clearRect(0, 0, this.width, this.height);
    this.director.draw(off, this.state, 1);

    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.width, this.height);
    ctx.save();
    ctx.globalAlpha = this.state.sceneAlpha * (0.68 + this.strength * 0.16);
    ctx.drawImage(this.offCanvas, 0, 0, this.width, this.height);
    ctx.restore();
  }
}
