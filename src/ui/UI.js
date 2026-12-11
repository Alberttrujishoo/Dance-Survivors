/**
 * Controlador de DOM: menús, HUD, cartas de subida de nivel, cofres y
 * powerups permanentes. El render del mundo se queda en Canvas.
 */
import { CHARACTERS } from '../config/characters.js';
import { POWERUPS, getPowerupCost } from '../config/powerups.js';
import { RHYTHM_DIFFICULTIES } from '../rhythm/wavePlan.js';
import {
  PASSIVE_BY_ID,
  WEAPON_BY_ID,
  getPassiveIcon,
  getWeaponIcon,
  getWeaponName,
} from '../config/weapons.js';

function formatTime(seconds) {
  const total = Math.max(0, Math.floor(seconds));
  const minutes = Math.floor(total / 60);
  const secs = total % 60;
  return `${String(minutes).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function setText(element, value) {
  if (element && element.textContent !== value) element.textContent = value;
}

export class UI {
  constructor(assets, audio, callbacks = {}) {
    this.assets = assets;
    this.audio = audio;
    this.callbacks = callbacks;
    this.selectedCharacterId = CHARACTERS[0].id;
    this.selectedDuration = 15;
    this.selectedRhythmDifficulty = 'normal';
    this.rhythmTracks = [];
    this.rhythmTrackId = 0;
    this.rhythmHybrid = false;
    this.demoTrackAdded = false;
    this.currentMeta = null;
    this.screenElements = {
      main: document.getElementById('screenMain'),
      characters: document.getElementById('screenCharacters'),
      powerups: document.getElementById('screenPowerups'),
      rhythm: document.getElementById('screenRhythm'),
      preparing: document.getElementById('screenPreparing'),
      pause: document.getElementById('screenPause'),
      levelup: document.getElementById('screenLevelup'),
      chest: document.getElementById('screenChest'),
      end: document.getElementById('screenEnd'),
    };
    this.hud = document.getElementById('gameHud');
    this.xpFill = document.getElementById('xpFill');
    this.levelLabel = document.getElementById('levelLabel');
    this.xpText = document.getElementById('xpText');
    this.killLabel = document.getElementById('killLabel');
    this.coinLabel = document.getElementById('coinLabel');
    this.timerBox = document.getElementById('timerBox');
    this.timerLabel = document.getElementById('timerLabel');
    this.objectiveLabel = document.getElementById('objectiveLabel');
    this.hpText = document.getElementById('hpText');
    this.healthFill = document.getElementById('healthFill');
    this.heroName = document.getElementById('heroName');
    this.heroInitial = document.getElementById('heroInitial');
    this.weaponSlots = document.getElementById('weaponSlots');
    this.passiveSlots = document.getElementById('passiveSlots');
    this.bossBar = document.getElementById('bossBar');
    this.bossName = document.getElementById('bossName');
    this.bossFill = document.getElementById('bossFill');
    this.bossHpText = document.getElementById('bossHpText');
    this.toastElement = document.getElementById('toast');
    this.comboBadge = document.getElementById('comboBadge');
    this.comboValue = document.getElementById('comboValue');
    this.rhythmTrackList = document.getElementById('rhythmTrackList');
    this.rhythmTrackCount = document.getElementById('rhythmTrackCount');
    this.rhythmSummary = document.getElementById('rhythmSummary');
    this.rhythmAudioInput = document.getElementById('rhythmAudioInput');
    this.rhythmDemoSelect = document.getElementById('rhythmDemoSelect');
    this.rhythmDemoButton = document.getElementById('btnRhythmDemo');
    this.rhythmCharacterPicker = document.getElementById('rhythmCharacterPicker');
    this.rhythmDifficultyPicker = document.getElementById('rhythmDifficultyPicker');
    this.rhythmStartButton = document.getElementById('btnStartRhythm');
    this.rhythmTitle = document.getElementById('rhythmTitle');
    this.rhythmIntro = document.getElementById('rhythmIntro');
    this.rhythmEyebrow = document.querySelector('#screenRhythm .header-copy .eyebrow');
    this.prepTrackName = document.getElementById('prepTrackName');
    this.prepProgress = document.getElementById('prepProgress');
    this.prepPercent = document.getElementById('prepPercent');
    this.prepStage = document.getElementById('prepStage');
    this.prepDetail = document.getElementById('prepDetail');
    this.muteButton = document.getElementById('muteBtn');
    this.muteIcon = document.getElementById('muteIcon');
    this.choiceGrid = document.getElementById('levelChoices');
    this.levelupSubtitle = document.getElementById('levelupSubtitle');
    this.chestStage = document.querySelector('.chest-stage');
    this.chestArt = document.getElementById('chestArt');
    this.chestResult = document.getElementById('chestResult');
    this.chestRewardTag = document.getElementById('chestRewardTag');
    this.chestRewardIcon = document.getElementById('chestRewardIcon');
    this.chestRewardName = document.getElementById('chestRewardName');
    this.chestRewardText = document.getElementById('chestRewardText');
    this.chestCoins = document.getElementById('chestCoins');
    this.closeChestButton = document.getElementById('btnCloseChest');
    this.reels = [
      document.getElementById('reel0'),
      document.getElementById('reel1'),
      document.getElementById('reel2'),
    ];

    this.hudCache = {
      level: -1,
      xp: -1,
      xpNext: -1,
      kills: -1,
      coins: -1,
      invVersion: -1,
      hp: -1,
      maxHp: -1,
      seconds: -1,
      boss: null,
      bossPct: -1,
      bossBanish: '',
      endgame: false,
      objective: '',
      rhythmKey: '',
      combo: -1,
    };
    this.toastTimer = null;
    this.chestTimer = null;
    this.chestSpinTimer = null;
    this.chestReady = false;
    this.levelChoosing = false;
    this.levelUpCount = 0;
    this.levelUpOptions = [];
    this.inventoryBuilt = false;

    this.buildCharacterCards();
    this.buildRhythmCharacterPicker();
    this.buildDifficultyPicker();
    this.populateDemoOptions();
    this.bindEvents();
    this.renderRhythmTracks();
  }

  setMeta(meta) {
    this.currentMeta = meta;
    this.selectedDuration = meta.duration === 30 ? 30 : 15;
    this.updateMetaLabels();
  }

  updateMetaLabels() {
    if (!this.currentMeta) return;
    setText(document.getElementById('menuCoins'), String(this.currentMeta.coins));
    setText(document.getElementById('charCoins'), String(this.currentMeta.coins));
    setText(document.getElementById('powerupCoins'), String(this.currentMeta.coins));
    const total = Object.values(this.currentMeta.upgrades).reduce((sum, value) => sum + value, 0);
    const maxLevels = POWERUPS.reduce((sum, powerup) => sum + powerup.maxLevel, 0);
    setText(document.getElementById('metaProgress'), `Reliquias ${total} / ${maxLevels}`);
    this.setMutedState(this.currentMeta.muted);
  }

  // ------------------------------------------------------------------------
  // Construcción inicial
  // ------------------------------------------------------------------------

  buildCharacterCards() {
    const grid = document.getElementById('characterGrid');
    grid.innerHTML = '';

    for (const character of CHARACTERS) {
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'character-card';
      card.dataset.id = character.id;
      card.style.setProperty('--char-glow', character.portraitTint || 'rgba(100,70,120,0.35)');
      card.setAttribute('aria-label', `${character.name}, ${character.title}`);

      const portraitWrap = document.createElement('div');
      portraitWrap.className = 'character-portrait-wrap';
      const canvas = document.createElement('canvas');
      canvas.className = 'character-portrait';
      canvas.width = 96;
      canvas.height = 132;
      this.paintCharacterPortrait(canvas, character.id);
      portraitWrap.appendChild(canvas);

      const mark = document.createElement('span');
      mark.className = 'char-select-mark';
      mark.textContent = 'Elegido';
      portraitWrap.appendChild(mark);

      const body = document.createElement('div');
      body.className = 'character-body';

      const kicker = document.createElement('div');
      kicker.className = 'character-kicker';
      kicker.textContent = character.title;
      const name = document.createElement('h3');
      name.className = 'character-name';
      name.textContent = character.name;
      const description = document.createElement('p');
      description.className = 'character-description';
      description.textContent = character.description;

      const weapon = WEAPON_BY_ID[character.startingWeapon];
      const weaponRow = document.createElement('div');
      weaponRow.className = 'character-weapon';
      const weaponImg = document.createElement('img');
      weaponImg.alt = '';
      weaponImg.src = this.assets.iconDataURL(weapon.icon);
      const weaponCopy = document.createElement('div');
      const weaponLabel = document.createElement('span');
      weaponLabel.textContent = 'Arma inicial';
      const weaponName = document.createElement('strong');
      weaponName.textContent = weapon.name;
      weaponCopy.append(weaponLabel, weaponName);
      weaponRow.append(weaponImg, weaponCopy);

      const stats = document.createElement('div');
      stats.className = 'char-stats';
      for (const [label, value] of Object.entries(character.statBars)) {
        const row = document.createElement('div');
        row.className = 'char-stat';
        const statLabel = document.createElement('span');
        statLabel.textContent = label;
        const track = document.createElement('span');
        track.className = 'char-stat-track';
        const fill = document.createElement('span');
        fill.className = 'char-stat-fill';
        fill.style.width = `${Math.round(value * 100)}%`;
        track.appendChild(fill);
        const number = document.createElement('b');
        number.textContent = String(Math.round(value * 10));
        row.append(statLabel, track, number);
        stats.appendChild(row);
      }

      body.append(kicker, name, description, weaponRow, stats);
      card.append(portraitWrap, body);
      card.addEventListener('click', () => {
        this.audio.play('click');
        this.selectedCharacterId = character.id;
        this.refreshCharacterSelection();
      });
      grid.appendChild(card);
    }

    this.refreshCharacterSelection();
  }

  paintCharacterPortrait(canvas, characterId) {
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    const sprite = this.assets.get(`char_${characterId}`);
    const scale = Math.min(
      (canvas.width - 8) / sprite.width,
      (canvas.height - 4) / sprite.height,
    );
    const drawWidth = sprite.width * scale;
    const drawHeight = sprite.height * scale;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(
      sprite.canvas,
      (canvas.width - drawWidth) / 2,
      canvas.height - drawHeight,
      drawWidth,
      drawHeight,
    );
  }

  refreshCharacterSelection() {
    const cards = document.querySelectorAll('.character-card');
    cards.forEach((card) => {
      card.classList.toggle('is-selected', card.dataset.id === this.selectedCharacterId);
    });
    const rhythmCards = document.querySelectorAll('.rhythm-character');
    rhythmCards.forEach((card) => {
      card.classList.toggle('is-selected', card.dataset.id === this.selectedCharacterId);
    });
    const selected = CHARACTERS.find((character) => character.id === this.selectedCharacterId);
    const startButton = document.getElementById('btnStartRun');
    if (startButton && selected) {
      startButton.innerHTML = `Entrar en la noche <span>➜</span>`;
      startButton.setAttribute('aria-label', `Jugar como ${selected.name}`);
    }
    const hint = document.getElementById('durationHint');
    if (hint) {
      hint.textContent = this.selectedDuration === 30
        ? 'Treinta minutos de infierno. La Muerte esperará al final.'
        : 'Una noche breve, perfecta para empezar.';
    }
    const durationButtons = document.querySelectorAll('.duration-btn');
    durationButtons.forEach((button) => {
      button.classList.toggle('is-selected', Number(button.dataset.duration) === this.selectedDuration);
    });
  }

  // ------------------------------------------------------------------------
  // Modo Ritmo: setlist, preparación y selección rápida
  // ------------------------------------------------------------------------

  buildRhythmCharacterPicker() {
    this.rhythmCharacterPicker.innerHTML = '';
    for (const character of CHARACTERS) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'rhythm-character';
      button.dataset.id = character.id;
      button.title = `${character.name} · ${character.title}`;
      const sprite = this.assets.get(`char_${character.id}`);
      const image = document.createElement('img');
      image.alt = character.name;
      image.src = sprite.canvas.toDataURL('image/png');
      const name = document.createElement('span');
      name.textContent = character.name;
      const weapon = document.createElement('small');
      weapon.textContent = WEAPON_BY_ID[character.startingWeapon]?.name ?? '';
      button.append(image, name, weapon);
      button.addEventListener('click', () => {
        this.audio.play('click');
        this.selectedCharacterId = character.id;
        this.refreshCharacterSelection();
      });
      this.rhythmCharacterPicker.appendChild(button);
    }
    this.refreshCharacterSelection();
  }

  buildDifficultyPicker() {
    this.rhythmDifficultyPicker.innerHTML = '';
    for (const difficulty of RHYTHM_DIFFICULTIES) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'rhythm-diff-btn';
      button.dataset.id = difficulty.id;
      const icon = document.createElement('span');
      icon.className = 'rhythm-diff-icon';
      icon.textContent = difficulty.id === 'calm' ? '☾' : difficulty.id === 'chaos' ? '☠' : '✦';
      const copy = document.createElement('span');
      copy.className = 'rhythm-diff-copy';
      const title = document.createElement('strong');
      title.textContent = difficulty.name;
      const description = document.createElement('span');
      description.textContent = difficulty.description;
      copy.append(title, description);
      button.append(icon, copy);
      button.addEventListener('click', () => {
        this.audio.play('click');
        this.selectedRhythmDifficulty = difficulty.id;
        this.refreshDifficultySelection();
      });
      this.rhythmDifficultyPicker.appendChild(button);
    }
    this.refreshDifficultySelection();
  }

  refreshDifficultySelection() {
    const buttons = this.rhythmDifficultyPicker.querySelectorAll('.rhythm-diff-btn');
    buttons.forEach((button) => {
      button.classList.toggle('is-selected', button.dataset.id === this.selectedRhythmDifficulty);
    });
  }

  addRhythmFiles(fileList) {
    const files = Array.from(fileList || []).filter((file) => {
      if (!file) return false;
      return file.type.startsWith('audio/') || /\.(mp3|ogg|wav|m4a|flac|aac)$/i.test(file.name);
    });
    if (files.length === 0) {
      this.showRhythmSummaryMessage('No se encontraron archivos de audio válidos.', true);
      return;
    }
    for (const file of files) {
      this.rhythmTrackId += 1;
      this.rhythmTracks.push({
        id: this.rhythmTrackId,
        file,
        title: file.name.replace(/\.[^.]+$/, '').replace(/[_]+/g, ' ').trim() || file.name,
        artist: '',
        duration: 0,
        bpm: 0,
        analysis: null,
        plan: null,
        source: 'file',
      });
    }
    this.renderRhythmTracks();
  }

  populateDemoOptions() {
    const select = this.rhythmDemoSelect;
    const library = window.VisualEX?.DemoLibrary;
    if (!select || !library?.tracks?.length) return;
    select.innerHTML = '';
    for (const track of library.tracks) {
      const option = document.createElement('option');
      option.value = track.id;
      option.textContent = `${track.title} · ${track.genre} · ${track.bpm} BPM`;
      select.appendChild(option);
    }
    select.value = 'midnightDeep';
  }

  async addDemoTrack() {
    const select = this.rhythmDemoSelect;
    const demoId = select?.value || 'systemRave';
    if (this.rhythmTracks.some((track) => track.source === 'demo' && track.demoId === demoId)) {
      this.showRhythmSummaryMessage('Esa demo ya está en el setlist.', false);
      return;
    }

    const library = window.VisualEX?.DemoLibrary;
    const demo = window.VisualEX?.DemoTrack;
    if (!library?.createFile && !demo?.createFiles) {
      this.showRhythmSummaryMessage('La demo musical no está disponible.', true);
      return;
    }

    const oldLabel = this.rhythmDemoButton?.textContent;
    if (this.rhythmDemoButton) {
      this.rhythmDemoButton.disabled = true;
      this.rhythmDemoButton.textContent = 'Generando demo…';
    }
    if (select) select.disabled = true;
    this.showRhythmSummaryMessage('Generando pista de demo…', false);
    await new Promise((resolve) => setTimeout(resolve, 30));

    try {
      const files = library?.createFile
        ? library.createFile(demoId)
        : demo.createFiles();
      if (!files?.audioFile) throw new Error('No se pudo generar el audio.');

      this.rhythmTrackId += 1;
      this.rhythmTracks.push({
        id: this.rhythmTrackId,
        file: files.audioFile,
        title: files.title,
        artist: files.artist || `${files.genre || 'Demo'} · Dance Survivors`,
        genre: files.genre || 'Demo',
        duration: files.duration,
        bpm: files.bpm,
        bpmHint: files.bpm,
        analysis: null,
        plan: null,
        source: 'demo',
        demoId,
      });
      this.demoTrackAdded = true;
      this.renderRhythmTracks();
    } catch (error) {
      this.showRhythmSummaryMessage(
        `No se pudo generar la demo: ${error?.message || 'error desconocido'}`,
        true,
      );
    } finally {
      if (this.rhythmDemoButton) {
        this.rhythmDemoButton.disabled = false;
        this.rhythmDemoButton.textContent = oldLabel || '♫ Añadir demo';
      }
      if (select) select.disabled = false;
    }
  }

  removeRhythmTrack(id) {
    const index = this.rhythmTracks.findIndex((track) => track.id === id);
    if (index === -1) return;
    this.rhythmTracks.splice(index, 1);
    if (!this.rhythmTracks.some((track) => track.source === 'demo')) this.demoTrackAdded = false;
    this.renderRhythmTracks();
  }

  moveRhythmTrack(id, direction) {
    const index = this.rhythmTracks.findIndex((track) => track.id === id);
    const target = index + direction;
    if (index < 0 || target < 0 || target >= this.rhythmTracks.length) return;
    const temp = this.rhythmTracks[index];
    this.rhythmTracks[index] = this.rhythmTracks[target];
    this.rhythmTracks[target] = temp;
    this.renderRhythmTracks();
  }

  clearRhythmTracks() {
    this.rhythmTracks = [];
    this.demoTrackAdded = false;
    this.renderRhythmTracks();
  }

  renderRhythmTracks() {
    if (!this.rhythmTrackList) return;
    this.rhythmTrackCount.textContent = `${this.rhythmTracks.length} pista${this.rhythmTracks.length === 1 ? '' : 's'}`;
    this.rhythmStartButton.disabled = this.rhythmTracks.length === 0;
    this.rhythmTrackList.innerHTML = '';

    if (this.rhythmTracks.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'rhythm-empty';
      const icon = document.createElement('span');
      icon.textContent = '♫';
      const text = document.createElement('p');
      text.textContent = 'Aún no hay canciones. Añade archivos de audio o usa una demo integrada.';
      empty.append(icon, text);
      this.rhythmTrackList.appendChild(empty);
    } else {
      this.rhythmTracks.forEach((track, index) => {
        const row = document.createElement('div');
        row.className = 'rhythm-track-row';
        row.dataset.id = String(track.id);

        const number = document.createElement('span');
        number.className = 'track-index';
        number.textContent = String(index + 1).padStart(2, '0');

        const main = document.createElement('div');
        main.className = 'track-main';
        const title = document.createElement('div');
        title.className = 'track-title';
        title.textContent = track.title;
        title.title = track.file?.name || track.title;
        const meta = document.createElement('div');
        meta.className = 'track-meta';
        const source = document.createElement('span');
        source.textContent = track.artist || (track.source === 'demo' ? (track.genre || 'Dance Survivors Demo') : (track.file?.type || 'audio'));
        const details = document.createElement('span');
        if (track.analysis) {
          details.innerHTML = `<b>${Math.round(track.analysis.bpm)} BPM</b> · ${this.formatTrackTime(track.analysis.duration)}`;
        } else if (track.duration > 0) {
          details.innerHTML = `<b>${Math.round(track.bpm || 0)} BPM</b> · ${this.formatTrackTime(track.duration)}`;
        } else {
          details.textContent = this.formatFileSize(track.file?.size || 0);
        }
        const status = document.createElement('span');
        status.className = `track-status${track.analysis ? ' is-ready' : ''}`;
        status.textContent = track.analysis ? 'Analizada' : 'Pendiente';
        meta.append(source, details, status);
        main.append(title, meta);

        const actions = document.createElement('span');
        actions.className = 'track-actions';
        const up = document.createElement('button');
        up.type = 'button';
        up.className = 'track-action';
        up.textContent = '↑';
        up.title = 'Subir';
        up.disabled = index === 0;
        up.addEventListener('click', () => this.moveRhythmTrack(track.id, -1));
        const down = document.createElement('button');
        down.type = 'button';
        down.className = 'track-action';
        down.textContent = '↓';
        down.title = 'Bajar';
        down.disabled = index === this.rhythmTracks.length - 1;
        down.addEventListener('click', () => this.moveRhythmTrack(track.id, 1));
        const remove = document.createElement('button');
        remove.type = 'button';
        remove.className = 'track-action is-remove';
        remove.textContent = '×';
        remove.title = 'Quitar';
        remove.addEventListener('click', () => this.removeRhythmTrack(track.id));
        actions.append(up, down, remove);

        row.append(number, main, actions);
        this.rhythmTrackList.appendChild(row);
      });
    }

    const analyzed = this.rhythmTracks.filter((track) => track.analysis).length;
    const knownDuration = this.rhythmTracks.reduce(
      (total, track) => total + (track.analysis?.duration || track.duration || 0),
      0,
    );
    this.rhythmSummary.innerHTML = this.rhythmTracks.length
      ? `<span>Pistas: <b>${this.rhythmTracks.length}</b></span>
         <span>Analizadas: <b>${analyzed}</b></span>
         <span>Duración conocida: <b>${this.formatTrackTime(knownDuration)}</b></span>
         <span>Transición entre pistas: <b>automática</b></span>`
      : '';
  }

  showRhythmSummaryMessage(message, danger) {
    this.rhythmSummary.innerHTML = '';
    const span = document.createElement('span');
    span.className = danger ? 'warn' : '';
    span.textContent = message;
    this.rhythmSummary.appendChild(span);
  }

  formatTrackTime(seconds) {
    const total = Math.max(0, Math.floor(Number(seconds) || 0));
    return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
  }

  formatFileSize(bytes) {
    const value = Number(bytes) || 0;
    if (value <= 0) return 'Audio local';
    if (value < 1024 * 1024) return `${Math.round(value / 1024)} KB`;
    return `${(value / (1024 * 1024)).toFixed(1)} MB`;
  }

  showRhythm(meta, options = {}) {
    if (meta) this.setMeta(meta);
    this.rhythmHybrid = Boolean(options.hybrid);
    if (this.rhythmTitle) {
      this.rhythmTitle.textContent = 'Modo Ritmo';
    }
    if (this.rhythmEyebrow) {
      this.rhythmEyebrow.textContent = this.rhythmHybrid
        ? 'La horda también baila'
        : 'La música dicta la horda';
    }
    if (this.rhythmIntro) {
      this.rhythmIntro.textContent = this.rhythmHybrid
        ? 'Movimiento híbrido: el personaje y la horda aceleran en cada beat y se frenan entre pulsos. '
          + 'El resto del modo ritmo se mantiene: setlist, afijos, armas en el mapa y mejoras automáticas.'
        : 'Añade una o varias canciones. El juego analizará el audio completo antes de empezar, '
          + 'convertirá compases y energía en oleadas y no volverás a elegir música entre niveles. '
          + 'Las armas aparecen en el mapa y las mejoras se aplican solas, sin pausar la música.';
    }
    this.refreshCharacterSelection();
    this.refreshDifficultySelection();
    this.renderRhythmTracks();
    this.showOnly('rhythm');
    this.hideHud();
  }

  showPreparing(track, index, total, initialProgress = 0) {
    this.prepTrackName.textContent = `${track} · ${index + 1} / ${total}`;
    const value = Math.max(0, Math.min(1, initialProgress));
    this.prepProgress.style.width = `${(value * 100).toFixed(1)}%`;
    this.prepPercent.textContent = `${Math.round(value * 100)}%`;
    this.prepStage.textContent = 'Preparando audio';
    this.prepDetail.textContent = 'Decodificando y midiendo energía, beats y compases.';
    this.showOnly('preparing');
    this.hideHud();
  }

  updatePreparing({ progress = 0, stage = '', detail = '', percent = null }) {
    const value = Math.max(0, Math.min(1, progress));
    this.prepProgress.style.width = `${(value * 100).toFixed(1)}%`;
    this.prepPercent.textContent = `${Math.round(percent ?? value * 100)}%`;
    if (stage) this.prepStage.textContent = stage;
    if (detail) this.prepDetail.textContent = detail;
  }

  hidePreparing() {
    this.showOnly(null);
  }

  getRhythmPayload() {
    const character =
      CHARACTERS.find((item) => item.id === this.selectedCharacterId) ?? CHARACTERS[0];
    return {
      character,
      tracks: this.rhythmTracks.slice(),
      difficulty: this.selectedRhythmDifficulty,
      hybrid: this.rhythmHybrid,
    };
  }

  bindEvents() {
    const bind = (id, handler) => {
      const element = document.getElementById(id);
      if (element) element.addEventListener('click', handler);
    };

    bind('btnPlay', () => {
      this.audio.play('click');
      this.callbacks.onPlay?.();
    });
    bind('btnPowerups', () => {
      this.audio.play('click');
      this.callbacks.onPowerups?.();
    });
    bind('btnRhythm', () => {
      this.audio.play('click');
      this.callbacks.onOpenRhythm?.();
    });
    bind('btnRhythm2', () => {
      this.audio.play('click');
      this.callbacks.onOpenRhythmHybrid?.();
    });
    bind('btnBackRhythm', () => {
      this.audio.play('click');
      this.callbacks.onBackToMain?.();
    });
    bind('btnRhythmAdd', () => {
      this.audio.play('click');
      this.rhythmAudioInput?.click();
    });
    bind('btnRhythmDemo', () => {
      this.audio.play('click');
      this.addDemoTrack();
    });
    bind('btnRhythmClear', () => {
      this.audio.play('click');
      this.clearRhythmTracks();
    });
    bind('btnStartRhythm', () => {
      if (this.rhythmTracks.length === 0) return;
      this.audio.play('click');
      this.callbacks.onStartRhythm?.(this.getRhythmPayload());
    });
    bind('btnCancelPrep', () => {
      this.audio.play('click');
      this.callbacks.onCancelPreparation?.();
    });
    this.rhythmAudioInput?.addEventListener('change', (event) => {
      this.addRhythmFiles(event.target.files);
      event.target.value = '';
    });
    bind('btnBackMenu', () => {
      this.audio.play('click');
      this.callbacks.onBackToMain?.();
    });
    bind('btnBackFromPowerups', () => {
      this.audio.play('click');
      this.callbacks.onBackToMain?.();
    });
    bind('btnStartRun', () => {
      this.audio.play('click');
      const character = CHARACTERS.find((item) => item.id === this.selectedCharacterId) ?? CHARACTERS[0];
      this.callbacks.onStartRun?.(character, this.selectedDuration);
    });
    bind('pauseBtn', () => {
      this.audio.play('click');
      this.callbacks.onPause?.();
    });
    bind('btnResume', () => {
      this.audio.play('click');
      this.callbacks.onResume?.();
    });
    bind('btnPauseAudio', () => {
      this.callbacks.onToggleMute?.();
    });
    bind('btnAbandon', () => {
      this.audio.play('click');
      this.callbacks.onAbandon?.();
    });
    bind('btnRetry', () => {
      this.audio.play('click');
      this.callbacks.onRetry?.();
    });
    bind('btnEndMenu', () => {
      this.audio.play('click');
      this.callbacks.onBackToMain?.();
    });
    bind('muteBtn', () => {
      this.callbacks.onToggleMute?.();
    });
    bind('btnCloseChest', () => {
      if (!this.chestReady) return;
      this.audio.play('click');
      this.closeChestButton.disabled = true;
      this.callbacks.onCloseChest?.();
    });

    document.querySelectorAll('.duration-btn').forEach((button) => {
      button.addEventListener('click', () => {
        this.audio.play('click');
        this.selectedDuration = Number(button.dataset.duration) === 30 ? 30 : 15;
        this.callbacks.onDurationChange?.(this.selectedDuration);
        this.refreshCharacterSelection();
      });
    });
  }

  // ------------------------------------------------------------------------
  // Pantallas
  // ------------------------------------------------------------------------

  showOnly(name) {
    for (const key in this.screenElements) {
      this.screenElements[key]?.classList.toggle('is-active', key === name);
    }
  }

  hideAllScreens() {
    for (const key in this.screenElements) {
      this.screenElements[key]?.classList.remove('is-active');
    }
  }

  showMain(meta) {
    if (meta) this.setMeta(meta);
    this.showOnly('main');
    this.hideHud();
    this.updateMetaLabels();
  }

  showCharacters(meta) {
    if (meta) this.setMeta(meta);
    this.selectedDuration = meta?.duration === 30 ? 30 : this.selectedDuration;
    this.refreshCharacterSelection();
    this.showOnly('characters');
    this.hideHud();
  }

  showPowerups(meta) {
    if (meta) this.setMeta(meta);
    this.renderPowerups(meta);
    this.showOnly('powerups');
    this.hideHud();
  }

  showPause(game) {
    const stats = game.getSummary(false);
    const container = document.getElementById('pauseStats');
    container.innerHTML = `
      <div class="pause-stat"><span>Tiempo</span><b>${formatTime(stats.survived)}</b></div>
      <div class="pause-stat"><span>Bajas</span><b>${stats.kills}</b></div>
      <div class="pause-stat"><span>Monedas</span><b>${stats.coins}</b></div>
    `;
    const audioButton = document.getElementById('btnPauseAudio');
    if (audioButton) audioButton.textContent = this.currentMeta?.muted ? 'Activar audio' : 'Silenciar audio';
    this.showOnly('pause');
  }

  showLevelUp(options, level, pendingCount) {
    this.levelChoosing = false;
    this.levelUpOptions = options;
    this.levelUpCount = pendingCount;
    setText(
      this.levelupSubtitle,
      pendingCount > 1 ? `Elige una bendición · ${pendingCount} niveles pendientes` : 'Elige una bendición',
    );

    this.choiceGrid.innerHTML = '';
    for (let index = 0; index < options.length; index += 1) {
      const option = options[index];
      const card = document.createElement('button');
      card.type = 'button';
      card.className = `choice-card${option.kindLabel === 'Pasiva' ? ' is-passive' : ''}${option.type === 'heal' || option.type === 'coins' || option.type === 'blessing' ? ' is-fallback' : ''}`;
      card.style.animationDelay = `${index * 45}ms`;

      const top = document.createElement('div');
      top.className = 'choice-top';
      const kind = document.createElement('span');
      kind.className = 'choice-kind';
      kind.textContent = option.kindLabel ?? 'Don';
      const levelLabel = document.createElement('span');
      levelLabel.className = 'choice-level';
      levelLabel.textContent = option.levelText ?? '';
      top.append(kind, levelLabel);

      const iconWrap = document.createElement('div');
      iconWrap.className = 'choice-icon-wrap';
      const icon = document.createElement('img');
      icon.className = 'choice-icon';
      icon.alt = '';
      icon.src = this.assets.iconDataURL(option.icon);
      iconWrap.appendChild(icon);

      const body = document.createElement('div');
      body.className = 'choice-body';
      const name = document.createElement('h3');
      name.className = 'choice-name';
      name.textContent = option.name;
      const description = document.createElement('p');
      description.className = 'choice-desc';
      description.textContent = option.description;
      const delta = document.createElement('div');
      delta.className = 'choice-delta';
      for (const detail of option.details ?? []) {
        if (!detail) continue;
        const chip = document.createElement('span');
        chip.textContent = detail;
        delta.appendChild(chip);
      }
      const newTag = document.createElement('span');
      newTag.className = 'choice-new';
      if (option.isNew) newTag.textContent = 'Nuevo';
      else if (option.type === 'weapon-upgrade' && option.levelText?.includes('→ 8')) newTag.textContent = 'Cerca del máximo';
      else if (option.type === 'heal' || option.type === 'coins' || option.type === 'blessing') newTag.textContent = 'Consumible';
      else newTag.textContent = 'Mejora';

      body.append(name, description, delta, newTag);
      card.append(top, iconWrap, body);
      card.addEventListener('click', () => {
        if (this.levelChoosing) return;
        this.levelChoosing = true;
        this.audio.play('select');
        this.callbacks.onChooseLevel?.(option);
      });
      this.choiceGrid.appendChild(card);
    }

    this.showOnly('levelup');
    this.showHud();
    this.audio.play('levelup');
  }

  showChest(reward) {
    this.clearChestTimers();
    this.chestReady = false;
    this.closeChestButton.disabled = true;
    this.chestArt.classList.remove('is-open');
    this.chestStage.classList.add('is-spinning');
    this.chestResult.hidden = true;
    this.chestRewardIcon.hidden = true;
    this.chestRewardIcon.removeAttribute('src');
    this.showOnly('chest');
    this.showHud();

    const symbols = ['✦', '✧', '◆', '☩', '✶', '◇'];
    let spinTick = 0;
    this.chestSpinTimer = setInterval(() => {
      spinTick += 1;
      for (let i = 0; i < this.reels.length; i += 1) {
        if (this.reels[i]) this.reels[i].textContent = symbols[(spinTick + i * 2) % symbols.length];
      }
    }, 75);

    this.chestTimer = setTimeout(() => {
      this.clearChestTimers();
      this.chestStage.classList.remove('is-spinning');
      this.chestArt.classList.add('is-open');
      this.chestRewardTag.textContent = reward.tag;
      this.chestRewardName.textContent = reward.name;
      this.chestRewardText.textContent = `${reward.description}${reward.lore ? ` — ${reward.lore}` : ''}`;
      this.chestCoins.textContent = `+${reward.coins} monedas`;
      this.chestRewardIcon.src = this.assets.iconDataURL(reward.icon);
      this.chestRewardIcon.hidden = false;
      this.chestResult.hidden = false;
      this.chestReady = true;
      this.closeChestButton.disabled = false;
      this.audio.play(reward.type === 'evolution' ? 'evolve' : 'chest');
    }, 1450);
  }

  clearChestTimers() {
    if (this.chestTimer) {
      clearTimeout(this.chestTimer);
      this.chestTimer = null;
    }
    if (this.chestSpinTimer) {
      clearInterval(this.chestSpinTimer);
      this.chestSpinTimer = null;
    }
  }

  closeChest() {
    this.clearChestTimers();
    this.chestStage.classList.remove('is-spinning');
    this.chestArt.classList.remove('is-open');
    this.chestReady = false;
    this.showOnly(null);
    this.showHud();
  }

  showEnd(summary, totalCoins) {
    const panel = document.querySelector('.end-panel');
    panel?.classList.toggle('is-victory', summary.victory);
    const rhythmMode = summary.mode === 'rhythm';
    setText(
      document.getElementById('endEyebrow'),
      rhythmMode
        ? (summary.victory ? 'El setlist llegó a su último compás' : 'La música se ha detenido')
        : (summary.victory ? 'La noche no pudo reclamarte' : 'La noche reclama tu nombre'),
    );
    setText(
      document.getElementById('endTitle'),
      rhythmMode
        ? (summary.victory ? 'Set completado' : 'La pista ha caído')
        : (summary.victory ? 'Has sobrevivido' : 'Has caído'),
    );
    setText(
      document.getElementById('endSubtitle'),
      rhythmMode
        ? (summary.victory
          ? `Has sobrevivido a ${summary.trackCount} pista${summary.trackCount === 1 ? '' : 's'}.`
          : `Has llegado a la pista ${summary.trackIndex} de ${summary.trackCount}.`)
        : (summary.victory
          ? 'La Muerte se retira. Por ahora.'
          : 'Pero tu oro vivirá otra noche.'),
    );

    const endStats = document.getElementById('endStats');
    endStats.innerHTML = rhythmMode
      ? `
        <div class="end-stat"><span>Pistas</span><b>${summary.trackIndex} / ${summary.trackCount}</b></div>
        <div class="end-stat"><span>Bajas</span><b>${summary.kills}</b></div>
        <div class="end-stat"><span>Nivel</span><b>${summary.level}</b></div>
        <div class="end-stat"><span>Mejor combo</span><b>${summary.comboBest}</b></div>
      `
      : `
        <div class="end-stat"><span>Tiempo</span><b>${formatTime(summary.survived)}</b></div>
        <div class="end-stat"><span>Bajas</span><b>${summary.kills}</b></div>
        <div class="end-stat"><span>Nivel</span><b>${summary.level}</b></div>
        <div class="end-stat"><span>Cofres</span><b>${summary.chests}</b></div>
      `;
    const rewards = document.getElementById('endRewards');
    rewards.innerHTML = `Monedas de esta partida: <b>+${summary.coins}</b> · Cartera total: <b>${totalCoins}</b>`;
    this.showOnly('end');
    this.hideHud();
  }

  // ------------------------------------------------------------------------
  // HUD
  // ------------------------------------------------------------------------

  showHud() {
    this.hud.classList.remove('is-hidden');
    this.hud.setAttribute('aria-hidden', 'false');
  }

  hideHud() {
    this.hud.classList.add('is-hidden');
    this.hud.setAttribute('aria-hidden', 'true');
    if (this.comboBadge) this.comboBadge.hidden = true;
  }

  resetHudCache() {
    Object.assign(this.hudCache, {
      level: -1,
      xp: -1,
      xpNext: -1,
      kills: -1,
      coins: -1,
      invVersion: -1,
      hp: -1,
      maxHp: -1,
      seconds: -1,
      boss: null,
      bossPct: -1,
      bossBanish: '',
      endgame: false,
      objective: '',
      rhythmKey: '',
      combo: -1,
    });
    if (this.bossBar) this.bossBar.hidden = true;
    if (this.comboBadge) this.comboBadge.hidden = true;
  }

  updateHud(game) {
    if (!game.player) return;
    const player = game.player;

    if (this.hudCache.level !== game.level) {
      this.hudCache.level = game.level;
      setText(this.levelLabel, `Nv. ${game.level}`);
    }

    const xpFloor = Math.floor(game.xp);
    const xpNext = Math.round(game.xpToNext);
    const xpRatio = Math.max(0, Math.min(1, game.xp / game.xpToNext));
    this.xpFill.style.transform = `scaleX(${xpRatio})`;
    if (this.hudCache.xp !== xpFloor || this.hudCache.xpNext !== xpNext) {
      this.hudCache.xp = xpFloor;
      this.hudCache.xpNext = xpNext;
      setText(this.xpText, `${xpFloor} / ${xpNext} XP`);
    }

    if (this.hudCache.kills !== game.kills) {
      this.hudCache.kills = game.kills;
      setText(this.killLabel, String(game.kills));
    }
    if (this.hudCache.coins !== game.coins) {
      this.hudCache.coins = game.coins;
      setText(this.coinLabel, String(game.coins));
    }

    const hp = Math.max(0, Math.ceil(player.hp));
    const maxHp = Math.round(player.maxHp);
    const healthRatio = Math.max(0, Math.min(1, player.hp / player.maxHp));
    this.healthFill.style.transform = `scaleX(${healthRatio})`;
    if (this.hudCache.hp !== hp || this.hudCache.maxHp !== maxHp) {
      this.hudCache.hp = hp;
      this.hudCache.maxHp = maxHp;
      setText(this.hpText, `${hp} / ${maxHp}`);
    }

    if (!game.rhythmMode && this.hudCache.seconds !== Math.floor(game.elapsed)) {
      this.hudCache.seconds = Math.floor(game.elapsed);
      setText(this.timerLabel, formatTime(game.elapsed));
    }

    if (game.rhythmMode) {
      const rhythmKey = `${game.rhythmTrackIndex}:${Math.floor(game.rhythmTime)}`;
      if (this.hudCache.rhythmKey !== rhythmKey) {
        this.hudCache.rhythmKey = rhythmKey;
        setText(this.timerLabel, formatTime(game.rhythmTime));
      }
      const rawTitle = game.rhythmTrackName || 'Pista';
      const title = rawTitle.length > 24 ? `${rawTitle.slice(0, 23)}…` : rawTitle;
      const affixText = game.rhythmAffixes?.length
        ? ` · ${game.rhythmAffixes.map((affix) => affix.glyph).join(' ')}`
        : '';
      const objective = `PISTA ${game.rhythmTrackIndex + 1}/${game.rhythmTrackCount} · ${title}${affixText}`;
      if (this.hudCache.objective !== objective) {
        this.hudCache.objective = objective;
        setText(this.objectiveLabel, objective);
      }
      this.timerBox.classList.remove('is-endgame');
    } else if (this.hudCache.endgame !== game.endgame) {
      this.hudCache.endgame = game.endgame;
      this.timerBox.classList.toggle('is-endgame', game.endgame);
    }

    if (!game.rhythmMode) {
      if (game.endgame) {
        const objective = `Sobrevive ${Math.max(0, Math.ceil(game.reaperSurvival))} s a la Muerte`;
        if (this.hudCache.objective !== objective) {
          this.hudCache.objective = objective;
          setText(this.objectiveLabel, objective);
        }
      } else {
        const objective = `Sobrevive a la noche · ${Math.round(game.duration / 60)} min`;
        if (this.hudCache.objective !== objective) {
          this.hudCache.objective = objective;
          setText(this.objectiveLabel, objective);
        }
      }
    }

    this.updateCombo(game);

    if (this.hudCache.invVersion !== game.inventoryVersion) {
      this.hudCache.invVersion = game.inventoryVersion;
      this.buildInventorySlots(game);
    }

    this.updateBossBar(game);
  }

  buildInventorySlots(game) {
    this.weaponSlots.innerHTML = '';
    for (let i = 0; i < 6; i += 1) {
      const weapon = game.player.weapons[i];
      const slot = document.createElement('div');
      slot.className = 'slot';
      if (!weapon) {
        slot.classList.add('slot-empty');
      } else {
        if (weapon.evolved) slot.classList.add('is-evolved');
        const image = document.createElement('img');
        image.src = this.assets.iconDataURL(getWeaponIcon(weapon));
        image.alt = getWeaponName(weapon);
        image.title = `${getWeaponName(weapon)} · Nv. ${weapon.level}`;
        slot.appendChild(image);
        const level = document.createElement('span');
        level.className = 'slot-level';
        level.textContent = weapon.evolved ? 'EVO' : String(weapon.level);
        slot.appendChild(level);
        slot.title = `${getWeaponName(weapon)} · Nivel ${weapon.level}`;
      }
      this.weaponSlots.appendChild(slot);
    }

    this.passiveSlots.innerHTML = '';
    for (let i = 0; i < 6; i += 1) {
      const passive = game.player.passives[i];
      const slot = document.createElement('div');
      slot.className = 'slot';
      if (!passive) {
        slot.classList.add('slot-empty');
      } else {
        const config = PASSIVE_BY_ID[passive.id];
        const image = document.createElement('img');
        image.src = this.assets.iconDataURL(getPassiveIcon(passive.id));
        image.alt = config?.name ?? passive.id;
        image.title = `${config?.name ?? passive.id} · Nv. ${passive.level}`;
        slot.appendChild(image);
        const level = document.createElement('span');
        level.className = 'slot-level';
        level.textContent = String(passive.level);
        slot.appendChild(level);
        slot.title = `${config?.name ?? passive.id} · Nivel ${passive.level}`;
      }
      this.passiveSlots.appendChild(slot);
    }
  }

  updateCombo(game) {
    if (!this.comboBadge) return;
    const combo = game.combo ?? 0;
    if (combo < 5) {
      if (!this.comboBadge.hidden) this.comboBadge.hidden = true;
      this.hudCache.combo = -1;
      return;
    }
    if (this.hudCache.combo !== combo) {
      this.hudCache.combo = combo;
      this.comboBadge.hidden = false;
      this.comboValue.textContent = String(combo);
      this.comboBadge.classList.toggle('is-hot', combo >= 25);
    }
  }

  updateBossBar(game) {
    const boss = game.getActiveBoss();
    if (!boss) {
      if (!this.bossBar.hidden) {
        this.bossBar.hidden = true;
        this.hudCache.boss = null;
        this.hudCache.bossPct = -1;
      }
      return;
    }

    this.bossBar.hidden = false;
    if (this.hudCache.boss !== boss.uid) {
      this.hudCache.boss = boss.uid;
      this.hudCache.bossPct = -1;
      this.hudCache.bossBanish = '';
      setText(
        this.bossName,
        boss.reaper
          ? `${boss.title || 'La Muerte'} · INVENCIBLE`
          : boss.title || 'Guardián',
      );
    }

    if (boss.reaper) {
      const banishMax = Math.max(1, boss.banishMax || 1);
      const ratio = Math.max(0, Math.min(1, (boss.banish || 0) / banishMax));
      const banished = Boolean(boss.banished);
      const label = banished
        ? `DESTERRADA ${Math.max(0, Math.ceil(boss.banishTimer || 0))} s`
        : `DESTIERRO ${Math.round(ratio * 100)}%`;
      if (this.hudCache.bossBanish !== label) {
        this.hudCache.bossBanish = label;
        this.bossFill.style.transform = `scaleX(${banished ? 1 : ratio})`;
        setText(this.bossHpText, label);
      }
      return;
    }

    const ratio = Math.max(0, boss.hp / boss.maxHp);
    const percent = Math.round(ratio * 100);
    if (this.hudCache.bossPct !== percent) {
      this.hudCache.bossPct = percent;
      this.bossFill.style.transform = `scaleX(${ratio})`;
      setText(this.bossHpText, `${percent}%`);
    }
  }

  setHero(character) {
    setText(this.heroName, character.name);
    setText(this.heroInitial, character.name.charAt(0).toUpperCase());
    this.heroName.style.color = '';
  }

  toast(text, danger = false) {
    if (!this.toastElement) return;
    clearTimeout(this.toastTimer);
    this.toastElement.textContent = text;
    this.toastElement.classList.toggle('is-danger', danger);
    this.toastElement.classList.add('is-visible');
    this.toastTimer = setTimeout(() => {
      this.toastElement.classList.remove('is-visible');
    }, 2400);
  }

  // ------------------------------------------------------------------------
  // PowerUps permanentes
  // ------------------------------------------------------------------------

  renderPowerups(meta) {
    if (!meta) return;
    this.setMeta(meta);
    const grid = document.getElementById('powerupGrid');
    grid.innerHTML = '';

    for (const powerup of POWERUPS) {
      const level = meta.upgrades[powerup.id] ?? 0;
      const maxed = level >= powerup.maxLevel;
      const cost = getPowerupCost(powerup, level);
      const card = document.createElement('article');
      card.className = `powerup-card${maxed ? ' is-maxed' : ''}`;

      const head = document.createElement('div');
      head.className = 'powerup-head';
      const icon = document.createElement('div');
      icon.className = 'powerup-icon';
      icon.textContent = powerup.icon;
      const copy = document.createElement('div');
      const title = document.createElement('h3');
      title.className = 'powerup-title';
      title.textContent = powerup.name;
      const description = document.createElement('p');
      description.className = 'powerup-desc';
      description.textContent = powerup.description;
      copy.append(title, description);
      head.append(icon, copy);

      const levels = document.createElement('div');
      levels.className = 'powerup-levels';
      for (let i = 0; i < powerup.maxLevel; i += 1) {
        const pip = document.createElement('span');
        pip.className = `powerup-pip${i < level ? ' is-filled' : ''}`;
        levels.appendChild(pip);
      }

      const metaRow = document.createElement('div');
      metaRow.className = 'powerup-meta';
      const current = document.createElement('span');
      current.className = 'powerup-value';
      current.textContent = powerup.format(level);
      const next = document.createElement('span');
      next.textContent = maxed ? 'Nivel máximo' : `→ ${powerup.format(level + 1)}`;
      metaRow.append(current, next);

      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'btn powerup-buy';
      if (maxed) {
        button.textContent = 'Completado';
        button.disabled = true;
      } else {
        button.innerHTML = `<span class="coin-glyph">◉</span> ${cost}`;
        button.disabled = meta.coins < cost;
        button.addEventListener('click', () => {
          this.audio.play('click');
          this.callbacks.onBuyPowerup?.(powerup.id);
        });
      }

      card.append(head, levels, metaRow, button);
      grid.appendChild(card);
    }

    const status = document.getElementById('powerupStatus');
    if (status) {
      status.textContent = meta.coins > 0 ? 'Selecciona una reliquia para mejorarla.' : 'Rompe candelabros y abre cofres para ganar monedas.';
    }
  }

  refreshPowerups(meta) {
    this.renderPowerups(meta);
  }

  // ------------------------------------------------------------------------
  // Audio
  // ------------------------------------------------------------------------

  setMutedState(muted) {
    this.muteButton.classList.toggle('is-muted', muted);
    this.muteButton.setAttribute('aria-pressed', muted ? 'true' : 'false');
    this.muteButton.setAttribute('aria-label', muted ? 'Activar audio' : 'Silenciar audio');
    setText(this.muteIcon, '♪');
    const pauseAudio = document.getElementById('btnPauseAudio');
    if (pauseAudio) pauseAudio.textContent = muted ? 'Activar audio' : 'Silenciar audio';
  }

  getSelectedDuration() {
    return this.selectedDuration;
  }
}
