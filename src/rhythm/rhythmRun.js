/**
 * Sesión de un setlist rítmico.
 *
 * Administra la canción actual, la reproducción de audio, el paso a la
 * siguiente pista y la relación entre el tiempo del audio y la partida.
 */
import { buildRhythmPlan, getRhythmDifficulty } from './wavePlan.js';

export class RhythmRun {
  constructor(tracks, difficultyId, audio, hybrid = false) {
    this.tracks = tracks;
    this.difficulty = getRhythmDifficulty(difficultyId);
    this.audio = audio;
    this.hybrid = Boolean(hybrid);
    this.index = 0;
    this.buffer = null;
    this.duration = tracks[0]?.duration ?? 0;
    this.ended = false;
    this.started = false;
    this.paused = false;
  }

  get currentTrack() {
    return this.tracks[this.index] ?? null;
  }

  get currentAnalysis() {
    return this.currentTrack?.analysis ?? null;
  }

  get currentPlan() {
    return this.currentTrack?.plan ?? null;
  }

  get trackNumber() {
    return this.index + 1;
  }

  get trackCount() {
    return this.tracks.length;
  }

  get isFinal() {
    return this.index >= this.tracks.length - 1;
  }

  get title() {
    return this.currentTrack?.title || this.currentTrack?.file?.name || 'Pista sin título';
  }

  get artist() {
    return this.currentTrack?.artist || '';
  }

  get bpm() {
    return this.currentTrack?.bpm || this.currentAnalysis?.bpm || 120;
  }

  async prepareCurrent() {
    const track = this.currentTrack;
    if (!track) throw new Error('No hay pistas en el setlist.');
    if (!track.file) throw new Error(`La pista "${track.title || 'sin nombre'}" no tiene audio.`);
    this.buffer = await this.audio.decodeAudioFile(track.file);
    this.duration = this.buffer.duration;
    track.duration = this.buffer.duration;
    if (!track.analysis) {
      // El plan debe existir antes de iniciar; la preparación principal lo
      // genera. Este fallback protege contra datos incompletos.
      track.analysis = {
        duration: this.duration,
        bpm: 120,
        bars: [],
        sections: [],
        peaks: [],
      };
    }
    if (!track.plan) {
      track.plan = buildRhythmPlan(track.analysis, {
        difficulty: this.difficulty.multiplier,
        trackIndex: this.index,
        isFinal: this.isFinal,
      });
    }
    this.ended = false;
  }

  async playCurrent() {
    if (!this.buffer) await this.prepareCurrent();
    this.audio.setSongEndedHandler(() => {
      this.ended = true;
    });
    await this.audio.playSong(this.buffer, 0);
    this.started = true;
    this.paused = false;
    this.ended = false;
  }

  get time() {
    return this.audio.getSongTime();
  }

  get durationSeconds() {
    return this.duration || this.currentTrack?.duration || 0;
  }

  get progress() {
    return this.durationSeconds > 0 ? this.time / this.durationSeconds : 0;
  }

  isEnded() {
    return this.ended || (this.durationSeconds > 0 && this.time >= this.durationSeconds - 0.03);
  }

  pause() {
    if (this.audio.songPlaying) {
      this.audio.pauseSong();
      this.paused = true;
    }
  }

  async resume() {
    if (!this.paused) return;
    await this.audio.resumeSong();
    this.paused = false;
  }

  async next() {
    if (this.isFinal) return false;
    this.index += 1;
    this.audio.stopSong();
    await this.prepareCurrent();
    await this.playCurrent();
    return true;
  }

  stop() {
    this.audio.setSongEndedHandler(null);
    this.audio.stopSong();
    this.audio.clearSong();
    this.buffer = null;
    this.started = false;
    this.paused = false;
  }
}
