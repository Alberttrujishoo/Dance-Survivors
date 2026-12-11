/**
 * Punto de entrada: inicializa sistemas, conecta UI y ejecuta el game loop.
 */
import { CHARACTERS } from './config/characters.js';
import { ENEMY_TYPES } from './config/enemies.js';
import { POWERUP_BY_ID, getPowerupCost } from './config/powerups.js';
import { AssetStore } from './engine/assets.js';
import { AudioEngine } from './engine/audio.js';
import { Input } from './engine/input.js';
import { Renderer } from './engine/renderer.js';
import { loadMeta, saveMeta } from './engine/storage.js';
import { Game } from './game/Game.js';
import { UI } from './ui/UI.js';
import { AudioAnalyzer } from './rhythm/audioAnalyzer.js';
import { buildRhythmPlan, getRhythmDifficulty } from './rhythm/wavePlan.js';
import { RhythmRun } from './rhythm/rhythmRun.js';
import { VisualizerFX } from './rhythm/VisualizerFX.js';

const canvas = document.getElementById('gameCanvas');
const fxCanvas = document.getElementById('fxCanvas');
const assets = new AssetStore();
const meta = loadMeta();
const audio = new AudioEngine(meta.muted);
const input = new Input(canvas);
const renderer = new Renderer(canvas, assets, input);
const visualFx = new VisualizerFX(fxCanvas);

let state = 'menu';
let currentCharacter = null;
let currentDuration = meta.duration || 15;
let runBanked = false;
let lastFrame = performance.now();
let lastRunMode = 'survival';
let levelupContext = 'survival';
let pendingEvolutionVisual = false;

let rhythmRun = null;
let currentRhythmSetup = null;
let activeAnalyzer = null;
let preparationToken = 0;
let stageTimer = null;
let transitionTimer = null;
let rhythmCurrentIsFinal = false;

const game = new Game(assets, audio, input, {
  onToast: (text, danger) => {
    if (state === 'playing' || state === 'rhythmStage' || state === 'rhythmTransition') {
      ui.toast(text, danger);
    }
  },
  onCombo: ({ combo }) => {
    if (state !== 'playing') return;
    visualFx.triggerCombo(combo, getCurrentBpm(), getCurrentBeat());
    ui.toast(`Combo ×${combo} · Resonancia +25% daño`, false);
  },
});

const ui = new UI(assets, audio, {
  onPlay: () => showCharacters(),
  onOpenRhythm: () => showRhythmSetup(false),
  onOpenRhythmHybrid: () => showRhythmSetup(true),
  onPowerups: () => showPowerups(),
  onBackToMain: () => showMain(),
  onStartRun: (character, duration) => startRun(character, duration),
  onStartRhythm: (payload) => startRhythmPreparation(payload),
  onCancelPreparation: () => cancelPreparation(),
  onDurationChange: (duration) => {
    currentDuration = duration;
    meta.duration = duration;
    saveMeta(meta);
  },
  onPause: () => pauseGame(),
  onResume: () => resumeGame(),
  onToggleMute: () => toggleMute(),
  onAbandon: () => abandonRun(),
  onChooseLevel: (option) => chooseLevel(option),
  onCloseChest: () => closeChest(),
  onRetry: () => retryRun(),
  onBuyPowerup: (id) => buyPowerup(id),
});

ui.setMeta(meta);
ui.showMain(meta);
renderer.renderMenu(performance.now() / 1000);

// --------------------------------------------------------------------------
// Utilidades de modo
// --------------------------------------------------------------------------

function getCurrentBpm() {
  if (rhythmRun?.bpm) return rhythmRun.bpm;
  return 120;
}

function getCurrentBeat() {
  return game.rhythmMode ? game.rhythmBeat : 0;
}

function getAffixSuffix() {
  if (!game.rhythmAffixes?.length) return '';
  return ` · ${game.rhythmAffixes.map((affix) => `${affix.glyph} ${affix.name}`).join(' · ')}`;
}

function scheduleTouchHint() {
  if (!window.matchMedia?.('(pointer: coarse)').matches) return;
  setTimeout(() => {
    if (state === 'playing') {
      ui.toast('Bordes: moverte · Centro: joystick', false);
    }
  }, 2600);
}

function clearRhythmTimers() {
  if (stageTimer) {
    clearTimeout(stageTimer);
    stageTimer = null;
  }
  if (transitionTimer) {
    clearTimeout(transitionTimer);
    transitionTimer = null;
  }
}

function stopRhythmSession() {
  clearRhythmTimers();
  if (rhythmRun) {
    rhythmRun.stop();
    rhythmRun = null;
  }
  audio.setSongEndedHandler(null);
  audio.stopSong();
  audio.clearSong();
  visualFx.clear();
}

function setState(next) {
  state = next;
  input.setEnabled(next === 'playing');
}

// --------------------------------------------------------------------------
// Flujo de pantallas
// --------------------------------------------------------------------------

function showMain() {
  if (state === 'preparing') {
    preparationToken += 1;
    activeAnalyzer?.cancel();
    activeAnalyzer = null;
  }
  if (game.runActive && !runBanked) bankRun();
  game.runActive = false;
  stopRhythmSession();
  audio.stopMusic();
  audio.setDucked(false);
  setState('menu');
  ui.showMain(meta);
  renderer.renderMenu(performance.now() / 1000);
}

function showCharacters() {
  audio.stopMusic();
  setState('characters');
  ui.showCharacters(meta);
}

function showPowerups() {
  audio.stopMusic();
  setState('powerups');
  ui.showPowerups(meta);
}

function showRhythmSetup(hybrid = false) {
  stopRhythmSession();
  audio.stopMusic();
  setState('rhythm');
  ui.showRhythm(meta, { hybrid });
}

function startRun(character, duration) {
  stopRhythmSession();
  visualFx.clear();
  lastRunMode = 'survival';
  currentCharacter = character;
  currentDuration = duration === 30 ? 30 : 15;
  meta.duration = currentDuration;
  saveMeta(meta);
  runBanked = false;

  audio.init();
  audio.startMusic();
  audio.setMuted(meta.muted);
  audio.setDucked(false);

  game.setViewport(renderer.width, renderer.height);
  game.start(character, currentDuration * 60, meta);
  ui.hideAllScreens();
  ui.showHud();
  ui.resetHudCache();
  ui.setHero(character);
  ui.updateHud(game);
  setState('playing');
  const touchDevice = window.matchMedia?.('(pointer: coarse)').matches;
  ui.toast(
    touchDevice
      ? 'Bordes: moverte · Centro: joystick · ataque automático'
      : 'WASD / Flechas para moverte · ataque automático',
    false,
  );
  lastFrame = performance.now();
}

async function startRhythmPreparation(payload) {
  if (!payload?.tracks?.length) return;
  const prepStartedAt = performance.now();
  const token = ++preparationToken;
  clearRhythmTimers();
  stopRhythmSession();
  visualFx.clear();
  audio.stopMusic();

  lastRunMode = 'rhythm';
  currentCharacter = payload.character;
  currentDuration = 0;
  currentRhythmSetup = payload;
  runBanked = false;
  rhythmCurrentIsFinal = false;
  levelupContext = 'survival';
  audio.init();
  audio.setMuted(meta.muted);
  setState('preparing');

  const total = payload.tracks.length;
  const difficulty = getRhythmDifficulty(payload.difficulty);

  try {
    for (let index = 0; index < total; index += 1) {
      if (token !== preparationToken) return;
      const track = payload.tracks[index];
      ui.showPreparing(track.title, index, total, index / total);

      if (!track.analysis) {
        const analyzer = new AudioAnalyzer();
        activeAnalyzer = analyzer;
        const progressCallback = (progress, stage) => {
          if (token !== preparationToken) return;
          ui.updatePreparing({
            progress: (index + Math.min(0.96, progress)) / total,
            stage,
            detail: `Pista ${index + 1} de ${total}: ${track.title}`,
          });
        };
        track.analysis = await analyzer.analyzeFile(
          track.file,
          audio.ctx,
          progressCallback,
          { bpmHint: track.bpmHint || 0 },
        );
        activeAnalyzer = null;
      }

      if (token !== preparationToken) return;

      track.duration = track.analysis.duration;
      track.bpm = track.analysis.bpm;
      track.plan = buildRhythmPlan(track.analysis, {
        difficulty: difficulty.multiplier,
        trackIndex: index,
        isFinal: index === total - 1,
      });

      ui.updatePreparing({
        progress: (index + 1) / total,
        stage: 'Pista lista',
        detail: `${track.title} · ${Math.round(track.analysis.bpm)} BPM · ${track.plan.waves.length} oleadas`,
        percent: ((index + 1) / total) * 100,
      });
    }

    if (token !== preparationToken) return;
    ui.updatePreparing({
      progress: 1,
      stage: 'Iniciando ritual',
      detail: `${total} pista${total === 1 ? '' : 's'} preparada${total === 1 ? '' : 's'}. La música ya conoce tu destino.`,
      percent: 100,
    });
    await new Promise((resolve) => setTimeout(resolve, 160));
    const minimumWait = Math.max(0, 900 - (performance.now() - prepStartedAt));
    if (minimumWait > 0) {
      await new Promise((resolve) => setTimeout(resolve, minimumWait));
    }
    if (token !== preparationToken) return;
    await startRhythmSession(payload, token);
  } catch (error) {
    activeAnalyzer = null;
    if (error?.name === 'AbortError' || token !== preparationToken) return;
    ui.updatePreparing({
      stage: 'No se pudo analizar el audio',
      detail: `${error?.message || 'Error desconocido'} · Cancela y prueba con otro archivo.`,
    });
  }
}

async function startRhythmSession(payload, token = preparationToken) {
  stopRhythmSession();
  const run = new RhythmRun(payload.tracks, payload.difficulty, audio, Boolean(payload.hybrid));
  rhythmRun = run;
  currentRhythmSetup = payload;

  try {
    await run.prepareCurrent();
    if (token !== preparationToken) return;
    game.setViewport(renderer.width, renderer.height);
    game.start(payload.character, 0, meta, run);
    rhythmCurrentIsFinal = run.isFinal;
    audio.stopMusic();
    audio.setMuted(meta.muted);
    audio.setDucked(false);
    audio.setSongVolume(0.84);
    await run.playCurrent();
    if (token !== preparationToken) {
      game.runActive = false;
      if (rhythmRun === run) stopRhythmSession();
      return;
    }

    ui.hideAllScreens();
    ui.showHud();
    ui.resetHudCache();
    ui.setHero(payload.character);
    ui.updateHud(game);
    setState('playing');
    ui.toast(`Pista 1/${run.trackCount} · ${run.title}${getAffixSuffix()}`, false);
    scheduleTouchHint();
    lastFrame = performance.now();
  } catch (error) {
    game.runActive = false;
    stopRhythmSession();
    setState('rhythm');
    ui.showRhythm(meta, { hybrid: Boolean(payload.hybrid) });
    ui.showRhythmSummaryMessage(
      `No se pudo iniciar la reproducción: ${error?.message || 'archivo no válido'}`,
      true,
    );
    if (token === preparationToken) {
      // El usuario permanece en el setlist para corregir el archivo.
    }
  }
}

function cancelPreparation() {
  preparationToken += 1;
  activeAnalyzer?.cancel();
  activeAnalyzer = null;
  game.runActive = false;
  clearRhythmTimers();
  stopRhythmSession();
  audio.stopMusic();
  setState('rhythm');
  ui.showRhythm(meta, { hybrid: Boolean(currentRhythmSetup?.hybrid) });
}

function pauseGame() {
  if (state !== 'playing') return;
  setState('paused');
  if (game.rhythmMode && rhythmRun) rhythmRun.pause();
  audio.setDucked(true);
  ui.showPause(game);
}

async function resumeGame() {
  if (state !== 'paused') return;
  if (game.rhythmMode && rhythmRun?.paused) {
    await rhythmRun.resume();
  }
  setState('playing');
  ui.showOnly(null);
  audio.setDucked(false);
  lastFrame = performance.now();
}

function abandonRun() {
  if (!game.player) {
    showMain();
    return;
  }
  bankRun();
  game.runActive = false;
  stopRhythmSession();
  setState('menu');
  audio.stopMusic();
  audio.setDucked(false);
  ui.showMain(meta);
}

function openLevelUp(context = 'survival') {
  if (context === 'rhythm') {
    if (state !== 'rhythmStage' && state !== 'playing') return;
  } else if (state !== 'playing') {
    return;
  }
  levelupContext = context;
  setState('levelup');
  audio.setDucked(true);
  const options = game.buildLevelUpOptions(4);
  ui.showLevelUp(options, game.level, game.pendingLevelUps);
}

function chooseLevel(option) {
  if (state !== 'levelup') return;
  game.applyLevelUpChoice(option);

  if (game.pendingLevelUps > 0) {
    const options = game.buildLevelUpOptions(4);
    ui.showLevelUp(options, game.level, game.pendingLevelUps);
    return;
  }

  if (levelupContext === 'rhythm') {
    ui.showOnly(null);
    ui.showHud();
    if (rhythmCurrentIsFinal || rhythmRun?.isFinal) {
      endRun(true);
    } else {
      beginRhythmTransition();
    }
    return;
  }

  setState('playing');
  ui.showOnly(null);
  audio.setDucked(false);
  ui.showHud();
  lastFrame = performance.now();
}

function openChest() {
  if (state !== 'playing') return;
  setState('chest');
  audio.setDucked(true);
  game.pendingChest = false;
  const reward = game.claimChest();
  pendingEvolutionVisual = reward.type === 'evolution';
  ui.showChest(reward);
}

function closeChest() {
  if (state !== 'chest') return;
  ui.closeChest();
  setState('playing');
  audio.setDucked(false);
  if (pendingEvolutionVisual) {
    pendingEvolutionVisual = false;
    visualFx.triggerEvolution(getCurrentBpm(), getCurrentBeat());
  }
  lastFrame = performance.now();
}

function finishRhythmStage() {
  if (state !== 'playing' || !rhythmRun) return;
  setState('rhythmStage');
  clearRhythmTimers();
  rhythmRun.stop();
  game.finishRhythmTrack();

  const reward = game.claimChest();
  const chestMultiplier = Math.max(1, game.rhythmChestMultiplier || 1);
  if (chestMultiplier > 1) {
    const extraCoins = Math.round(reward.coins * (chestMultiplier - 1));
    game.coins += extraCoins;
    reward.coins += extraCoins;
  }
  rhythmCurrentIsFinal = rhythmRun.isFinal;
  const bpm = rhythmRun.bpm;
  const beat = game.rhythmBeat;
  if (reward.type === 'evolution') {
    visualFx.triggerEvolution(bpm, beat);
    ui.toast(`¡Evolución! ${reward.name} · +${reward.coins} monedas${chestMultiplier > 1 ? ' · cofre doble' : ''}`, false);
  } else {
    visualFx.triggerStageClear(bpm, beat);
    ui.toast(`Pista completada · cofre: ${reward.name} · +${reward.coins} monedas${chestMultiplier > 1 ? ' · cofre doble' : ''}`, false);
  }
  ui.updateHud(game);

  stageTimer = setTimeout(() => {
    stageTimer = null;
    if (state !== 'rhythmStage') return;
    if (rhythmCurrentIsFinal) {
      endRun(true);
    } else {
      beginRhythmTransition();
    }
  }, 1600);
}

function beginRhythmTransition() {
  if (!rhythmRun) {
    endRun(true);
    return;
  }
  if (rhythmRun.isFinal) {
    endRun(true);
    return;
  }
  clearRhythmTimers();
  setState('rhythmTransition');
  ui.showOnly(null);
  ui.showHud();
  ui.updateHud(game);
  const next = rhythmRun.tracks[rhythmRun.index + 1];
  ui.toast(`Siguiente pista: ${next?.title || '...'}`, false);
  transitionTimer = setTimeout(() => {
    transitionTimer = null;
    startNextRhythmTrack();
  }, 1500);
}

async function startNextRhythmTrack() {
  if (!rhythmRun || state !== 'rhythmTransition') return;
  try {
    await rhythmRun.next();
    game.beginRhythmTrack(rhythmRun);
    rhythmCurrentIsFinal = rhythmRun.isFinal;
    audio.setDucked(false);
    ui.showOnly(null);
    ui.showHud();
    ui.resetHudCache();
    ui.setHero(currentCharacter);
    ui.updateHud(game);
    setState('playing');
    ui.toast(`Pista ${rhythmRun.trackNumber}/${rhythmRun.trackCount} · ${rhythmRun.title}${getAffixSuffix()}`, false);
    lastFrame = performance.now();
  } catch (error) {
    game.runActive = false;
    stopRhythmSession();
    setState('rhythm');
    ui.showRhythm(meta, { hybrid: Boolean(currentRhythmSetup?.hybrid) });
    ui.showRhythmSummaryMessage(
      `No se pudo cargar la siguiente pista: ${error?.message || 'archivo no válido'}`,
      true,
    );
  }
}

function retryRun() {
  if (lastRunMode === 'rhythm' && currentRhythmSetup) {
    startRhythmPreparation(currentRhythmSetup);
    return;
  }
  if (!currentCharacter) {
    showCharacters();
    return;
  }
  startRun(currentCharacter, currentDuration);
}

function endRun(victory) {
  if (state === 'end') return;
  const summary = game.getSummary(victory);
  lastRunMode = summary.mode;
  const totalCoins = bankRun();
  clearRhythmTimers();

  if (summary.mode === 'rhythm') {
    stopRhythmSession();
  } else {
    audio.stopMusic();
  }
  game.runActive = false;
  audio.setDucked(false);
  visualFx.clear();
  setState('end');
  ui.showEnd(summary, totalCoins);
}

function bankRun() {
  if (runBanked || !game.player) return meta.coins;
  meta.coins += game.coins;
  meta.runs += 1;
  meta.bestTime = Math.max(meta.bestTime, Math.floor(game.elapsed));
  saveMeta(meta);
  runBanked = true;
  return meta.coins;
}

function toggleMute() {
  meta.muted = !meta.muted;
  audio.init();
  audio.setMuted(meta.muted);
  saveMeta(meta);
  ui.setMutedState(meta.muted);
  if (!meta.muted) audio.play('select');
}

function buyPowerup(id) {
  const config = POWERUP_BY_ID[id];
  if (!config) return;
  const level = meta.upgrades[id] ?? 0;
  if (level >= config.maxLevel) return;
  const cost = getPowerupCost(config, level);
  if (meta.coins < cost) {
    audio.play('error');
    return;
  }

  meta.coins -= cost;
  meta.upgrades[id] = level + 1;
  saveMeta(meta);
  audio.play('coin');
  ui.updateMetaLabels();
  ui.refreshPowerups(meta);

  const status = document.getElementById('powerupStatus');
  if (status) {
    status.textContent = `${config.name} mejorada a nivel ${level + 1}. ${config.format(level + 1)}.`;
  }
}

// --------------------------------------------------------------------------
// Eventos globales
// --------------------------------------------------------------------------

window.addEventListener('resize', () => {
  renderer.resize();
  visualFx.resize();
  game.setViewport(renderer.width, renderer.height);
});

window.addEventListener('beforeunload', () => {
  if (
    game.player &&
    !runBanked &&
    ['playing', 'paused', 'levelup', 'chest', 'rhythmStage', 'rhythmTransition'].includes(state)
  ) {
    meta.coins += game.coins;
    saveMeta(meta);
  }
});

window.addEventListener('orientationchange', () => {
  setTimeout(() => {
    renderer.resize();
    visualFx.resize();
    game.setViewport(renderer.width, renderer.height);
  }, 180);
});

window.addEventListener('keydown', (event) => {
  if (event.code === 'KeyM' && !event.repeat) {
    toggleMute();
    return;
  }

  if (event.code === 'Escape' || event.code === 'KeyP') {
    if (event.repeat) return;
    if (state === 'playing') {
      event.preventDefault();
      pauseGame();
    } else if (state === 'paused') {
      event.preventDefault();
      resumeGame();
    }
  }
});

document.addEventListener('visibilitychange', () => {
  if (document.hidden && state === 'playing') pauseGame();
});

// El primer gesto activa Web Audio (política de autoplay).
document.addEventListener('pointerdown', () => {
  audio.init();
}, { once: true });

// Carga opcional de PNGs. Los sprites procedurales ya están listos.
const externalSprites = [
  ...CHARACTERS.map((character) => ({
    key: `char_${character.id}`,
    path: character.spritePath,
    worldHeight: 64,
  })),
  ...Object.values(ENEMY_TYPES).map((enemy) => ({
    key: `enemy_${enemy.id}`,
    path: enemy.spritePath,
    worldHeight: enemy.spriteHeight,
  })),
];

assets.loadConfiguredSprites(externalSprites).then(() => {
  if (state === 'menu' || state === 'characters') {
    ui.buildCharacterCards();
    ui.buildRhythmCharacterPicker();
  }
});

// --------------------------------------------------------------------------
// Game loop
// --------------------------------------------------------------------------

function frame(now) {
  const rawDelta = (now - lastFrame) / 1000;
  lastFrame = now;
  const dt = Math.min(rawDelta, 1 / 30);

  const menuStates = ['menu', 'characters', 'powerups', 'rhythm', 'preparing'];
  if (menuStates.includes(state)) {
    renderer.renderMenu(now / 1000);
  } else if (game.player) {
    if (state === 'playing') {
      input.update();
      game.update(dt);
      ui.updateHud(game);

      if (game.player.dead) {
        endRun(false);
      } else if (game.rhythmMode && rhythmRun?.isEnded()) {
        finishRhythmStage();
      } else if (!game.rhythmMode && game.pendingLevelUps > 0) {
        openLevelUp('survival');
      } else if (!game.rhythmMode && game.pendingChest) {
        openChest();
      }
    } else if (state === 'paused') {
      ui.updateHud(game);
    }

    renderer.renderGame(game);

    if (state === 'end') {
      ui.hideHud();
    }

    const visualStates = [
      'playing',
      'paused',
      'rhythmStage',
      'rhythmTransition',
      'levelup',
      'chest',
    ];
    if (visualStates.includes(state)) {
      audio.updateSongAnalysis();
      visualFx.update(
        dt,
        audio.getSongFeatures(),
        getCurrentBpm(),
        audio.getSongSpectrum(),
        audio.getSongWaveform(),
      );
      visualFx.render();
    }
  } else {
    renderer.renderMenu(now / 1000);
  }

  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);

// Utilidad de depuración accesible desde la consola (sin efectos colaterales).
window.danceSurvivors = {
  game,
  ui,
  renderer,
  audio,
  visualFx,
  get state() { return state; },
  get rhythmRun() { return rhythmRun; },
  startRun,
  startRhythmPreparation,
  showMain,
};
// Alias de compatibilidad con versiones anteriores.
window.rhythmSurvivors = window.danceSurvivors;
window.yomvi = window.danceSurvivors;
