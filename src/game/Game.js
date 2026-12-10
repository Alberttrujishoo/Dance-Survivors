/**
 * Núcleo de la partida.
 *
 * Mantiene pools de capacidad fija, la rejilla espacial, el jugador, armas,
 * enemigos, jefes, objetos destructibles, XP y toda la simulación. La UI y el
 * render son consumidores de este estado.
 */
import { Pool } from '../engine/pool.js';
import { SpatialGrid } from '../engine/spatialGrid.js';
import {
  ENEMY_TYPES,
  buildBossSchedule,
  chooseDestructibleDrop,
  chooseSpawnType,
  HORDE_MESSAGES,
} from '../config/enemies.js';
import {
  PASSIVE_BY_ID,
  WEAPON_BY_ID,
  canEvolveWeapon,
  computeWeaponStats,
  createPassiveRuntime,
  createWeaponRuntime,
  evolveWeapon,
  getPassiveBonuses,
  getWeaponIcon,
  getWeaponName,
} from '../config/weapons.js';

const TAU = Math.PI * 2;
const GEM_BLUE = 1;
const GEM_GREEN = 5;
const RHYTHM_GRID_BEATS = 1;
const ENEMY_SPEED_RATIO = 0.9;
// Movimiento híbrido: la velocidad media se mantiene, pero se concentra en el beat.
const HYBRID_MOVE_BASE = 0.85;
const HYBRID_MOVE_AMP = 0.45;

function clamp(value, min, max) {
  return value < min ? min : value > max ? max : value;
}

function randomBetween(min, max) {
  return min + Math.random() * (max - min);
}

function formatOne(value) {
  return Number(value).toFixed(2).replace('.', ',').replace(/,00$/, '').replace(/,0$/, '');
}

// --------------------------------------------------------------------------
// Fábricas y resets de pools
// --------------------------------------------------------------------------

function createEnemy() {
  return {
    active: false,
    uid: 0,
    type: 'bat',
    title: '',
    x: 0, y: 0,
    kx: 0, ky: 0,
    hp: 1, maxHp: 1,
    speed: 0, damage: 0, xp: 1,
    radius: 10, separation: 1,
    spriteHeight: 34,
    boss: false, miniBoss: false, major: false, reaper: false, invincible: false,
    chestDrop: false,
    elite: false,
    flash: 0,
    animTime: 0,
    attackTimer: 0,
    banish: 0,
    banishMax: 0,
    banishTimer: 0,
    banished: false,
    banishCount: 0,
    gridCellX: 0, gridCellY: 0,
    color: '#fff',
  };
}

function resetEnemy(enemy) {
  enemy.uid = 0;
  enemy.type = 'bat';
  enemy.title = '';
  enemy.x = 0;
  enemy.y = 0;
  enemy.kx = 0;
  enemy.ky = 0;
  enemy.hp = 1;
  enemy.maxHp = 1;
  enemy.speed = 0;
  enemy.damage = 0;
  enemy.xp = 1;
  enemy.radius = 10;
  enemy.separation = 1;
  enemy.spriteHeight = 34;
  enemy.boss = false;
  enemy.miniBoss = false;
  enemy.major = false;
  enemy.reaper = false;
  enemy.invincible = false;
  enemy.chestDrop = false;
  enemy.elite = false;
  enemy.flash = 0;
  enemy.animTime = 0;
  enemy.attackTimer = 0;
  enemy.banish = 0;
  enemy.banishMax = 0;
  enemy.banishTimer = 0;
  enemy.banished = false;
  enemy.banishCount = 0;
  enemy.color = '#fff';
}

function createProjectile() {
  return {
    active: false,
    kind: 'bolt',
    ownerWeapon: '',
    hostile: false,
    x: 0, y: 0,
    vx: 0, vy: 0,
    damage: 0,
    radius: 6,
    life: 0, maxLife: 1,
    pierce: 0,
    gravity: 0,
    homing: 0,
    rotation: 0,
    spin: 0,
    knockback: 0,
    lifesteal: 0,
    sprite: 'bolt_wand',
    color: '#fff',
    infinitePierce: false,
    orbitAngle: 0,
    orbitRadius: 0,
    orbitSpeed: 0,
    hitInterval: 0.3,
    hitTimer: 0,
    hitCount: 0,
    hitUids: new Int32Array(80),
    bounces: 0,
    bounceRange: 520,
    phase: 'out',
    originX: 0,
    originY: 0,
    returnSpeed: 520,
    maxDistance: 360,
    fireTimer: 0,
    fireInterval: 0.8,
    fireSpeed: 420,
    beamLength: 520,
    beamWidth: 14,
    tickTimer: 0,
    tickInterval: 0.08,
    shield: false,
    damageReduction: 0,
    summon: false,
    heat: 0,
  };
}

function resetProjectile(projectile) {
  projectile.kind = 'bolt';
  projectile.ownerWeapon = '';
  projectile.hostile = false;
  projectile.x = 0;
  projectile.y = 0;
  projectile.vx = 0;
  projectile.vy = 0;
  projectile.damage = 0;
  projectile.radius = 6;
  projectile.life = 0;
  projectile.maxLife = 1;
  projectile.pierce = 0;
  projectile.gravity = 0;
  projectile.homing = 0;
  projectile.rotation = 0;
  projectile.spin = 0;
  projectile.knockback = 0;
  projectile.lifesteal = 0;
  projectile.sprite = 'bolt_wand';
  projectile.color = '#fff';
  projectile.infinitePierce = false;
  projectile.orbitAngle = 0;
  projectile.orbitRadius = 0;
  projectile.orbitSpeed = 0;
  projectile.hitInterval = 0.3;
  projectile.hitTimer = 0;
  projectile.hitCount = 0;
  projectile.bounces = 0;
  projectile.bounceRange = 520;
  projectile.phase = 'out';
  projectile.originX = 0;
  projectile.originY = 0;
  projectile.returnSpeed = 520;
  projectile.maxDistance = 360;
  projectile.fireTimer = 0;
  projectile.fireInterval = 0.8;
  projectile.fireSpeed = 420;
  projectile.beamLength = 520;
  projectile.beamWidth = 14;
  projectile.tickTimer = 0;
  projectile.tickInterval = 0.08;
  projectile.shield = false;
  projectile.damageReduction = 0;
  projectile.summon = false;
  projectile.heat = 0;
}

function createGem() {
  return {
    active: false,
    x: 0, y: 0, value: 1,
    kind: 'blue',
    bob: 0,
    attracted: false,
    speed: 0,
    age: 0,
  };
}

function resetGem(gem) {
  gem.x = 0;
  gem.y = 0;
  gem.value = 1;
  gem.kind = 'blue';
  gem.bob = 0;
  gem.attracted = false;
  gem.speed = 0;
  gem.age = 0;
}

function createPickup() {
  return {
    active: false,
    type: 'coin',
    x: 0, y: 0,
    amount: 1,
    bob: 0,
    age: 0,
    weaponId: '',
    icon: 'coin',
  };
}

function resetPickup(pickup) {
  pickup.type = 'coin';
  pickup.x = 0;
  pickup.y = 0;
  pickup.amount = 1;
  pickup.bob = 0;
  pickup.age = 0;
  pickup.weaponId = '';
  pickup.icon = 'coin';
}

function createNumber() {
  return {
    active: false,
    x: 0, y: 0, vx: 0, vy: 0,
    value: 0,
    life: 0, maxLife: 0.7,
    color: '#ffe7a4',
    big: false,
  };
}

function resetNumber(number) {
  number.x = 0;
  number.y = 0;
  number.vx = 0;
  number.vy = 0;
  number.value = 0;
  number.life = 0;
  number.maxLife = 0.7;
  number.color = '#ffe7a4';
  number.big = false;
}

function createEffect() {
  return {
    active: false,
    kind: 'hit',
    x: 0, y: 0,
    vx: 0, vy: 0,
    radius: 10,
    life: 0, maxLife: 0.3,
    color: '#fff',
    angle: 0,
    dirX: 1,
    dirY: 0,
    scale: 1,
  };
}

function resetEffect(effect) {
  effect.kind = 'hit';
  effect.x = 0;
  effect.y = 0;
  effect.vx = 0;
  effect.vy = 0;
  effect.radius = 10;
  effect.life = 0;
  effect.maxLife = 0.3;
  effect.color = '#fff';
  effect.angle = 0;
  effect.dirX = 1;
  effect.dirY = 0;
  effect.scale = 1;
}

function createDestructible() {
  return {
    active: false,
    uid: 0,
    type: 'torch',
    x: 0, y: 0,
    hp: 1, maxHp: 1,
    radius: 12,
    flash: 0,
    bob: 0,
    age: 0,
  };
}

function resetDestructible(prop) {
  prop.uid = 0;
  prop.type = 'torch';
  prop.x = 0;
  prop.y = 0;
  prop.hp = 1;
  prop.maxHp = 1;
  prop.radius = 12;
  prop.flash = 0;
  prop.bob = 0;
  prop.age = 0;
}

// --------------------------------------------------------------------------
// Game
// --------------------------------------------------------------------------

export class Game {
  constructor(assets, audio, input, callbacks = {}) {
    this.assets = assets;
    this.audio = audio;
    this.input = input;
    this.onToast = callbacks.onToast ?? (() => {});
    this.onCombo = callbacks.onCombo ?? (() => {});

    const coarsePointer = window.matchMedia?.('(pointer: coarse)').matches ?? false;
    const cores = navigator.hardwareConcurrency || 8;
    const memory = navigator.deviceMemory || 8;
    this.mobileQuality = coarsePointer;
    this.lowQuality = coarsePointer || cores <= 4 || memory <= 4;
    this.enemyCap = coarsePointer
      ? (this.lowQuality ? 300 : 380)
      : (this.lowQuality ? 600 : 760);

    this.pools = {
      enemies: new Pool({ name: 'enemies', size: coarsePointer ? 420 : (this.lowQuality ? 700 : 1000), create: createEnemy, reset: resetEnemy }),
      projectiles: new Pool({ name: 'projectiles', size: coarsePointer ? 500 : 800, create: createProjectile, reset: resetProjectile }),
      gems: new Pool({ name: 'gems', size: coarsePointer ? 800 : 1400, create: createGem, reset: resetGem }),
      pickups: new Pool({ name: 'pickups', size: coarsePointer ? 120 : 180, create: createPickup, reset: resetPickup }),
      numbers: new Pool({ name: 'numbers', size: coarsePointer ? 260 : 420, create: createNumber, reset: resetNumber }),
      effects: new Pool({ name: 'effects', size: coarsePointer ? 220 : 320, create: createEffect, reset: resetEffect }),
      destructibles: new Pool({ name: 'destructibles', size: coarsePointer ? 50 : 70, create: createDestructible, reset: resetDestructible }),
    };

    this.grid = new SpatialGrid(70, 2048, 4200);
    this.stats = {
      might: 1,
      moveSpeed: 100,
      cooldown: 1,
      area: 1,
      amount: 0,
      magnet: 1,
      growth: 1,
      maxHp: 100,
      projectileSpeed: 1,
      greed: 1,
      pickupRange: 58,
    };

    this.player = null;
    this.character = null;
    this.meta = null;
    this.camera = { x: 0, y: 0, shake: 0 };
    this.viewW = 1280;
    this.viewH = 720;

    this.runActive = false;
    this.endgame = false;
    this.reaperSpawned = false;
    this.reaperSurvival = 0;
    this.runWon = false;
    this.deathHandled = false;

    this.elapsed = 0;
    this.duration = 900;
    this.difficulty = 1;
    this.time = 0;
    this.level = 1;
    this.xp = 0;
    this.xpToNext = 13;
    this.kills = 0;
    this.coins = 0;
    this.pendingLevelUps = 0;
    this.pendingChest = false;
    this.chestCount = 0;

    this.spawnAccumulator = 0;
    this.hordeTimer = 0;
    this.propSpawnTimer = 0;
    this.weaponDropTimer = 0;
    this.bossSchedule = [];
    this.bossIndex = 0;
    this.activeBoss = null;

    this.freezeTimer = 0;
    this.bonusMight = 0;
    this.inventoryVersion = 0;
    this.nextEnemyUid = 1;
    this.nextPropUid = 100000;
    this.hordeIndex = 0;
    this.lastDirectionX = 1;
    this.lastDirectionY = 0;

    // Modo ritmo
    this.rhythmMode = false;
    this.rhythmRun = null;
    this.rhythmPlan = null;
    this.rhythmTime = 0;
    this.rhythmDuration = 0;
    this.rhythmTrackIndex = 0;
    this.rhythmTrackCount = 0;
    this.rhythmTrackName = '';
    this.rhythmEventIndex = 0;
    this.rhythmBossIndex = 0;
    this.rhythmTrackComplete = false;
    this.rhythmWaveCount = 0;
    this.rhythmEnemiesSpawned = 0;
    this.rhythmTrickleBeat = -1;
    this.rhythmCurrentIntensity = 0.4;
    this.rhythmLastTypes = ['bat', 'zombie'];
    this.rhythmBeat = 0;
    this.rhythmBeatPhase = 0;
    this.rhythmPulse = 0;
    this.rhythmBar = 0;
    this.rhythmAffixes = [];
    this.rhythmChestMultiplier = 1;
    this.rhythmHybrid = false;
    this.rhythmMoveFactor = 1;
    this.rhythmStepBeat = -1;
    this.adaptiveDifficulty = 1;
    this.adaptivePressure = 0;
    this.adaptiveTier = 0;

    // Combo visual compartido por ambos modos
    this.combo = 0;
    this.comboTimer = 0;
    this.comboBest = 0;
    this.resonanceTimer = 0;
  }

  setViewport(width, height) {
    this.viewW = Math.max(320, width);
    this.viewH = Math.max(240, height);
  }

  /**
   * Ningún enemigo puede superar el 80% de la velocidad actual del jugador.
   * Se aplica al generar enemigos y también en cada frame, porque los jefes
   * y algunos afijos modifican su velocidad después de aparecer.
   */
  getEnemySpeedCap() {
    return Math.max(1, (this.stats?.moveSpeed || 100) * ENEMY_SPEED_RATIO);
  }

  /** Inicia o reinicia una partida. */
  start(character, durationSeconds, meta, rhythmRun = null) {
    this.character = character;
    this.meta = meta;
    this.rhythmMode = Boolean(rhythmRun);
    this.rhythmRun = rhythmRun;
    this.duration = this.rhythmMode ? (rhythmRun.durationSeconds || durationSeconds) : durationSeconds;
    this.difficulty = this.rhythmMode
      ? rhythmRun.difficulty.multiplier
      : (durationSeconds > 900 ? 1.08 : 1);
    this.elapsed = 0;
    this.time = 0;
    this.level = 1;
    this.xp = 0;
    this.xpToNext = this.getXpRequired(1);
    this.kills = 0;
    this.coins = 0;
    this.pendingLevelUps = 0;
    this.pendingChest = false;
    this.chestCount = 0;
    this.runActive = true;
    this.runWon = false;
    this.endgame = false;
    this.reaperSpawned = false;
    this.reaperSurvival = 0;
    this.deathHandled = false;
    this.freezeTimer = 0;
    this.bonusMight = 0;
    this.inventoryVersion += 1;
    this.spawnAccumulator = 0.6;
    this.hordeTimer = 30;
    this.propSpawnTimer = 0.1;
    this.weaponDropTimer = this.rhythmMode ? 5 : 12;
    this.bossSchedule = this.rhythmMode ? [] : buildBossSchedule(durationSeconds);
    this.bossIndex = 0;
    this.activeBoss = null;
    this.nextEnemyUid = 1;
    this.nextPropUid = 100000;
    this.hordeIndex = 0;
    this.lastDirectionX = 1;
    this.lastDirectionY = 0;
    this.combo = 0;
    this.comboTimer = 0;
    this.comboBest = 0;
    this.resonanceTimer = 0;
    this.camera.x = 0;
    this.camera.y = 0;
    this.camera.shake = 0;

    this.rhythmTime = 0;
    this.rhythmDuration = this.rhythmMode ? rhythmRun.durationSeconds : 0;
    this.rhythmTrackIndex = this.rhythmMode ? rhythmRun.index : 0;
    this.rhythmTrackCount = this.rhythmMode ? rhythmRun.trackCount : 0;
    this.rhythmTrackName = this.rhythmMode ? rhythmRun.title : '';
    this.rhythmPlan = this.rhythmMode ? rhythmRun.currentPlan : null;
    this.rhythmEventIndex = 0;
    this.rhythmBossIndex = 0;
    this.rhythmTrackComplete = false;
    this.rhythmWaveCount = 0;
    this.rhythmEnemiesSpawned = 0;
    this.rhythmTrickleBeat = -1;
    this.rhythmCurrentIntensity = 0.4;
    this.rhythmLastTypes = ['bat', 'zombie'];
    this.rhythmBeat = 0;
    this.rhythmBeatPhase = 0;
    this.rhythmPulse = 0;
    this.rhythmBar = 0;
    this.rhythmAffixes = this.rhythmMode ? (rhythmRun.currentPlan?.affixes ?? []) : [];
    this.rhythmChestMultiplier = this.rhythmMode ? (rhythmRun.currentPlan?.chestMultiplier ?? 1) : 1;
    this.rhythmHybrid = this.rhythmMode ? Boolean(rhythmRun.hybrid) : false;
    this.rhythmMoveFactor = 1;
    this.rhythmStepBeat = -1;
    this.adaptiveDifficulty = 1;
    this.adaptivePressure = 0;
    this.adaptiveTier = 0;

    for (const key in this.pools) this.pools[key].releaseAll();
    this.grid.clear();

    this.player = {
      x: 0,
      y: 0,
      radius: 13,
      hp: 0,
      maxHp: 0,
      facingX: 1,
      facingY: 0,
      faceHorizontal: 1,
      moveX: 0,
      moveY: 0,
      animTime: 0,
      invulnerable: 0,
      hitFlash: 0,
      dead: false,
      weapons: [],
      passives: [],
      spriteKey: `char_${character.id}`,
      spriteHeight: 64,
    };

    this.addWeapon(character.startingWeapon, false);
    this.recomputeStats();
    this.player.hp = this.player.maxHp;
    this.inventoryVersion += 1;
    if (this.rhythmMode) this.configureRhythmWeapons();

    // Antorchas iniciales alrededor del punto de partida.
    for (let i = 0; i < 6; i += 1) {
      this.spawnDestructible(randomBetween(130, 520));
    }

    this.onToast(
      this.rhythmMode ? `${this.rhythmTrackName} · la música decide` : 'Sobrevive a la noche',
      false,
    );
    this.updateCamera(1);
  }

  getXpRequired(level) {
    return Math.round(3 + level * 2 + Math.pow(level, 1.35) * 1.3);
  }

  getDifficultyMinute() {
    if (this.rhythmMode) {
      return this.rhythmTrackIndex * 1.8 + this.rhythmTime / 60;
    }
    return this.elapsed / 60;
  }

  updateRhythmClock() {
    if (!this.rhythmMode || !this.rhythmRun) {
      this.rhythmPulse = 0;
      this.rhythmMoveFactor = 1;
      return;
    }
    const bpm = this.rhythmRun.bpm || 120;
    const beatDuration = 60 / bpm;
    const offset = this.rhythmRun.currentAnalysis?.offset || 0;
    const beat = (this.rhythmTime - offset) / beatDuration;
    const phase = beat - Math.floor(beat);
    this.rhythmBeat = beat;
    this.rhythmBeatPhase = phase;
    this.rhythmBar = Math.floor((beat + 1e-9) / 4);
    // Pulso que decae desde cada negra. Se usa para animar poderes.
    this.rhythmPulse = Math.pow(Math.max(0, 1 - phase), 2.1);
    this.rhythmMoveFactor = this.rhythmHybrid
      ? HYBRID_MOVE_BASE + HYBRID_MOVE_AMP * this.rhythmPulse
      : 1;

    if (this.rhythmHybrid) {
      const stepBeat = Math.floor(beat);
      if (beat >= 0 && stepBeat !== this.rhythmStepBeat) {
        this.rhythmStepBeat = stepBeat;
        if (this.player && (this.player.moveX !== 0 || this.player.moveY !== 0)) {
          this.spawnEffect('step', this.player.x, this.player.y + 2, 22, 0.28, '#e8d9a8');
        }
      }
    }
  }

  /**
   * Convierte los cooldowns de las armas a intervalos de negras completas.
   * Cada arma dispara en la rejilla rítmica común, independiente de los FPS.
   */
  configureRhythmWeapons(resetNext = true) {
    if (!this.rhythmMode || !this.rhythmRun || !this.player) return;
    const beatDuration = 60 / (this.rhythmRun.bpm || 120);
    const grid = RHYTHM_GRID_BEATS;
    for (let i = 0; i < this.player.weapons.length; i += 1) {
      const weapon = this.player.weapons[i];
      const stats = weapon.stats;
      if (!stats) continue;
      const rawBeats = stats.cooldown / beatDuration;
      const snapped = Math.max(grid, Math.round(rawBeats / grid + 1e-6) * grid);
      weapon.rhythmIntervalBeats = snapped;
      weapon.rhythmGrid = grid;
      if (resetNext || weapon.nextFireBeat == null) weapon.nextFireBeat = 1;
      if (resetNext) weapon.heat = 0;
      weapon.rhythmOrbitSpeed = stats.orbitSpeed;
      if (stats.orbitSpeed) {
        const orbitSeconds = (Math.PI * 2) / stats.orbitSpeed;
        const orbitBeats = Math.max(1, Math.round(orbitSeconds / beatDuration));
        weapon.rhythmOrbitSpeed = (Math.PI * 2) / (orbitBeats * beatDuration);
      }
    }
  }

  nextRhythmGrid(beat, grid = RHYTHM_GRID_BEATS) {
    return Math.ceil((beat + 1e-9) / grid) * grid;
  }

  updateAdaptiveDifficulty() {
    if (!this.rhythmMode) {
      this.adaptiveDifficulty = 1;
      this.adaptivePressure = 0;
      return;
    }
    // Nivel esperado según pista, tiempo y oleadas ya emitidas. Si el build
    // del jugador va por delante, la horda sube; si va por detrás, baja.
    const expectedLevel =
      1 +
      this.rhythmTrackIndex * 3 +
      this.rhythmWaveCount * 0.42 +
      this.rhythmTime / 75;
    const gap = this.level - expectedLevel;
    this.adaptivePressure = gap;
    const target = Math.max(0.8, Math.min(1.85, 1 + gap * 0.042));
    this.adaptiveDifficulty += (target - this.adaptiveDifficulty) * 0.08;

    const tier = Math.floor((this.adaptiveDifficulty - 1) / 0.15);
    if (tier > this.adaptiveTier) {
      this.adaptiveTier = tier;
      if (tier > 0) {
        this.onToast(
          `La horda se adapta a tu nivel · ×${this.adaptiveDifficulty.toFixed(2)}`,
          true,
        );
      }
    } else if (tier < this.adaptiveTier) {
      this.adaptiveTier = tier;
    }
  }


  // ------------------------------------------------------------------------
  // Estadísticas e inventario
  // ------------------------------------------------------------------------

  recomputeStats() {
    if (!this.player || !this.character) return;
    const oldMax = this.player.maxHp;
    const passive = getPassiveBonuses(this.player.passives);
    const upgrades = this.meta.upgrades;
    const characterStats = this.character.stats;

    this.stats.might = characterStats.might * (1 + passive.might + this.bonusMight) * (1 + upgrades.might * 0.06);
    this.stats.moveSpeed = characterStats.moveSpeed * (1 + upgrades.moveSpeed * 0.04);
    this.stats.cooldown = characterStats.cooldown * Math.max(0.48, 1 - passive.cooldownReduction);
    this.stats.area = characterStats.area;
    this.stats.amount = characterStats.amount + passive.amount;
    this.stats.magnet = characterStats.magnet * (1 + passive.magnet) * (1 + upgrades.magnet * 0.15);
    this.stats.growth = characterStats.growth;
    this.stats.maxHp = characterStats.maxHp + passive.maxHp + upgrades.maxHp * 15;
    this.stats.projectileSpeed = 1 + passive.projectileSpeed;
    this.stats.greed = 1 + upgrades.greed * 0.12;
    this.stats.pickupRange = 100 * this.stats.magnet;

    this.player.maxHp = this.stats.maxHp;
    if (this.stats.maxHp > oldMax) this.player.hp += this.stats.maxHp - oldMax;
    this.player.hp = clamp(this.player.hp, 0, this.player.maxHp);

    for (let i = 0; i < this.player.weapons.length; i += 1) {
      const weapon = this.player.weapons[i];
      weapon.stats = computeWeaponStats(weapon.id, weapon.level, weapon.evolved, this.stats);
    }
  }

  addWeapon(id, notify = true) {
    if (!this.player || !WEAPON_BY_ID[id]) return null;
    if (this.player.weapons.length >= 6) return null;
    if (this.player.weapons.some((weapon) => weapon.id === id)) return null;

    const weapon = createWeaponRuntime(id, 1);
    weapon.stats = computeWeaponStats(id, 1, false, this.stats);
    this.player.weapons.push(weapon);
    this.inventoryVersion += 1;
    if (notify) this.audio.play('select');
    return weapon;
  }

  addPassive(id, notify = true) {
    if (!this.player || !PASSIVE_BY_ID[id]) return null;
    if (this.player.passives.length >= 6) return null;
    if (this.player.passives.some((passive) => passive.id === id)) return null;

    const passive = createPassiveRuntime(id, 1);
    this.player.passives.push(passive);
    this.inventoryVersion += 1;
    if (notify) this.audio.play('select');
    this.recomputeStats();
    return passive;
  }

  getWeapon(id) {
    return this.player?.weapons.find((weapon) => weapon.id === id) ?? null;
  }

  getPassive(id) {
    return this.player?.passives.find((passive) => passive.id === id) ?? null;
  }

  // ------------------------------------------------------------------------
  // Bucle principal
  // ------------------------------------------------------------------------

  update(dt) {
    if (!this.runActive || !this.player || this.player.dead || this.runWon) return;

    this.time += dt;
    this.elapsed += dt;

    if (this.rhythmMode && this.rhythmRun) {
      this.rhythmTime = this.rhythmRun.time;
      this.rhythmDuration = this.rhythmRun.durationSeconds;
      this.rhythmTrackIndex = this.rhythmRun.index;
      this.rhythmTrackCount = this.rhythmRun.trackCount;
      this.rhythmTrackName = this.rhythmRun.title;
      this.rhythmPlan = this.rhythmRun.currentPlan;
      this.updateRhythmClock();
    }

    if (this.comboTimer > 0) {
      this.comboTimer = Math.max(0, this.comboTimer - dt);
      if (this.comboTimer === 0 && this.combo > 0) this.combo = 0;
    }
    if (this.resonanceTimer > 0) this.resonanceTimer = Math.max(0, this.resonanceTimer - dt);

    if (this.camera.shake > 0) {
      this.camera.shake = Math.max(0, this.camera.shake - dt * 26);
    }
    if (this.freezeTimer > 0) this.freezeTimer = Math.max(0, this.freezeTimer - dt);
    if (this.player.invulnerable > 0) this.player.invulnerable = Math.max(0, this.player.invulnerable - dt);
    if (this.player.hitFlash > 0) this.player.hitFlash = Math.max(0, this.player.hitFlash - dt);

    this.updatePlayer(dt);

    // Movimiento de enemigos con separación sobre la rejilla anterior.
    this.rebuildGrid();
    this.updateEnemies(dt);

    // Reconstrucción para ataques y colisiones de este frame.
    this.rebuildGrid();
    this.updateWeapons(dt);
    this.updateProjectiles(dt);
    this.updateEnemyContact(dt);

    if (this.player.dead) {
      this.updateCamera(dt);
      return;
    }

    this.updatePickups(dt);
    this.updateDestructibles(dt);
    this.updateWeaponDrops(dt);
    this.updateNumbersAndEffects(dt);
    this.updateSpawning(dt);
    if (!this.rhythmMode) this.updateEndgame(dt);
    this.updateCamera(dt);

    if (this.activeBoss && !this.activeBoss.active) this.activeBoss = null;

    // Comprueba si el XP acumulado ha generado una subida de nivel.
    if (this.xp >= this.xpToNext) this.processLevelUps();
  }

  rebuildGrid() {
    this.grid.clear();
    const enemies = this.pools.enemies;
    for (let i = 0; i < enemies.size; i += 1) {
      const enemy = enemies.items[i];
      if (enemy.active) this.grid.insert(enemy);
    }
  }

  updatePlayer(dt) {
    const player = this.player;
    const input = this.input;
    const axisX = input.axisX;
    const axisY = input.axisY;
    const length = Math.hypot(axisX, axisY);

    if (length > 0.05) {
      const nx = axisX / Math.max(1, length);
      const ny = axisY / Math.max(1, length);
      const rhythmFactor = this.rhythmHybrid ? this.rhythmMoveFactor : 1;
      player.moveX = nx;
      player.moveY = ny;
      player.x += nx * this.stats.moveSpeed * rhythmFactor * dt;
      player.y += ny * this.stats.moveSpeed * rhythmFactor * dt;
      player.facingX = nx;
      player.facingY = ny;
      if (Math.abs(nx) > 0.15) player.faceHorizontal = nx > 0 ? 1 : -1;
      this.lastDirectionX = nx;
      this.lastDirectionY = ny;
      player.animTime += dt * 9;
    } else {
      player.moveX = 0;
      player.moveY = 0;
      player.animTime += dt * 2.2;
    }
  }

  updateEnemies(dt) {
    const enemies = this.pools.enemies;
    const player = this.player;
    const frozen = this.freezeTimer > 0;
    const knockbackDamping = Math.max(0, 1 - dt * 7.5);
    const grid = this.grid;
    const speedCap = this.getEnemySpeedCap();

    for (let i = 0; i < enemies.size; i += 1) {
      const enemy = enemies.items[i];
      if (!enemy.active) continue;

      enemy.animTime += dt * (enemy.boss ? 3 : 7);
      if (enemy.flash > 0) enemy.flash = Math.max(0, enemy.flash - dt);

      if (enemy.banished) {
        enemy.banishTimer = Math.max(0, enemy.banishTimer - dt);
        if (enemy.banishTimer <= 0) {
          enemy.banished = false;
          enemy.banish = 0;
          this.spawnEffect('banishReturn', enemy.x, enemy.y - 20, 100, 0.55, '#b98cff');
          this.onToast('La Muerte ha regresado', true);
        }
        continue;
      }

      const dx = player.x - enemy.x;
      const dy = player.y - enemy.y;
      const distance = Math.hypot(dx, dy);

      if (
        !enemy.reaper &&
        (enemy.type === 'necromancer' || enemy.major) &&
        distance > 90 && distance < 1100
      ) {
        enemy.attackTimer -= dt;
        if (enemy.attackTimer <= 0) {
          enemy.attackTimer = 2.4;
          this.fireEnemyBolt(enemy, dx, dy);
        }
      }

      // Separación para que la horda no se convierta en una sola silueta.
      if (!enemy.reaper) {
        const queryRadius = enemy.radius + 24;
        const count = grid.query(enemy.x, enemy.y, queryRadius);
        let pushX = 0;
        let pushY = 0;
        for (let j = 0; j < count; j += 1) {
          const other = grid.queryBuffer[j];
          if (other === enemy) continue;
          const ox = enemy.x - other.x;
          const oy = enemy.y - other.y;
          const minDistance = enemy.radius + other.radius;
          const distanceSq = ox * ox + oy * oy;
          if (distanceSq > 0.0001 && distanceSq < minDistance * minDistance) {
            const dist = Math.sqrt(distanceSq);
            const overlap = minDistance - dist;
            const strength = Math.min(overlap, 15) * 0.3 * enemy.separation;
            pushX += (ox / dist) * strength;
            pushY += (oy / dist) * strength;
          }
        }
        enemy.x += pushX;
        enemy.y += pushY;
      }

      const speedFactor = frozen && !enemy.reaper ? 0.07 : 1;
      if (distance > 0.5) {
        if (enemy.speed > speedCap) enemy.speed = speedCap;
        let moveSpeed = enemy.speed;
        if (enemy.boss && !enemy.reaper && distance > 520) {
          moveSpeed *= 1 + Math.min(0.65, (distance - 520) / 1200);
        }
        moveSpeed = Math.min(moveSpeed, speedCap);
        const rhythmFactor = this.rhythmHybrid ? this.rhythmMoveFactor : 1;
        const move = moveSpeed * speedFactor * rhythmFactor * dt;
        enemy.x += (dx / distance) * move;
        enemy.y += (dy / distance) * move;
      }

      // Knockback de armas.
      enemy.x += enemy.kx * dt;
      enemy.y += enemy.ky * dt;
      enemy.kx *= knockbackDamping;
      enemy.ky *= knockbackDamping;

      // Los jefes no se descartan por distancia. El resto se recicla.
      if (!enemy.boss && distance > 2200) {
        if (this.activeBoss === enemy) this.activeBoss = null;
        enemies.release(enemy);
      }
    }
  }

  updateWeapons(dt) {
    if (this.rhythmMode) {
      this.updateWeaponsRhythm();
      return;
    }
    const weapons = this.player.weapons;
    for (let i = 0; i < weapons.length; i += 1) {
      const weapon = weapons[i];
      const stats = weapon.stats;
      if (!stats) continue;
      weapon.timer -= dt;
      if (weapon.timer > 0) continue;

      const config = WEAPON_BY_ID[weapon.id];
      if (!config) continue;

      if (config.behavior === 'whip') {
        this.fireWhip(weapon, stats);
        weapon.timer = stats.cooldown;
      } else if (config.behavior === 'wand') {
        const target = this.findNearestEnemy(this.player.x, this.player.y, 820);
        if (!target) {
          weapon.timer = 0.12;
          continue;
        }
        this.fireWand(weapon, stats, target);
        weapon.timer = stats.cooldown;
      } else if (config.behavior === 'knife') {
        this.fireKnife(weapon, stats);
        weapon.timer = stats.cooldown;
      } else if (config.behavior === 'garlic') {
        this.fireGarlic(weapon, stats);
        weapon.timer = stats.cooldown;
      } else if (config.behavior === 'bible') {
        if (this.hasActiveBooks(weapon)) {
          weapon.timer = 0.25;
          continue;
        }
        this.fireBible(weapon, stats);
        weapon.timer = stats.cooldown;
      } else if (config.behavior === 'axe') {
        this.fireAxe(weapon, stats);
        weapon.timer = stats.cooldown;
      } else if (config.behavior === 'boomerang') {
        this.fireBoomerang(weapon, stats);
        weapon.timer = stats.cooldown;
      } else if (config.behavior === 'chain') {
        this.fireChain(weapon, stats);
        weapon.timer = stats.cooldown;
      } else if (config.behavior === 'drone') {
        this.fireDrone(weapon, stats);
        weapon.timer = stats.cooldown;
      } else if (config.behavior === 'shield') {
        this.fireShield(weapon, stats);
        weapon.timer = stats.cooldown;
      } else if (config.behavior === 'laser') {
        this.fireLaser(weapon, stats);
        weapon.timer = stats.cooldown;
      } else if (config.behavior === 'zone') {
        this.fireZone(weapon, stats);
        weapon.timer = stats.cooldown;
      } else if (config.behavior === 'summon') {
        this.fireSummon(weapon, stats);
        weapon.timer = stats.cooldown;
      } else if (config.behavior === 'ricochet') {
        this.fireRicochet(weapon, stats);
        weapon.timer = stats.cooldown;
      }
    }
  }

  /**
   * Disparo rítmico: todas las armas comparten una rejilla de negras completas.
   * El intervalo de cada arma es su cooldown convertido a beats y redondeado
   * a esa rejilla. El resultado se lee como una secuencia musical, no como
   * temporizadores independientes.
   */
  updateWeaponsRhythm() {
    if (!this.rhythmRun) return;
    const beat = this.rhythmBeat;
    const grid = RHYTHM_GRID_BEATS;
    const weapons = this.player.weapons;

    for (let i = 0; i < weapons.length; i += 1) {
      const weapon = weapons[i];
      const stats = weapon.stats;
      if (!stats) continue;
      const config = WEAPON_BY_ID[weapon.id];
      if (!config) continue;

      if (weapon.nextFireBeat == null) {
        weapon.nextFireBeat = this.nextRhythmGrid(Math.max(0, beat), grid);
      }
      if (beat + 1e-4 < weapon.nextFireBeat) continue;

      let fired = true;
      if (config.behavior === 'wand') {
        const target = this.findNearestEnemy(this.player.x, this.player.y, 820);
        if (!target) {
          weapon.nextFireBeat = this.nextRhythmGrid(beat + grid, grid);
          continue;
        }
        this.fireWand(weapon, stats, target);
      } else if (config.behavior === 'bible') {
        if (this.hasActiveBooks(weapon)) {
          weapon.nextFireBeat = this.nextRhythmGrid(beat + grid, grid);
          continue;
        }
        this.fireBible(weapon, stats);
      } else if (config.behavior === 'whip') {
        this.fireWhip(weapon, stats);
      } else if (config.behavior === 'knife') {
        this.fireKnife(weapon, stats);
      } else if (config.behavior === 'garlic') {
        this.fireGarlic(weapon, stats);
      } else if (config.behavior === 'axe') {
        this.fireAxe(weapon, stats);
      } else if (config.behavior === 'boomerang') {
        this.fireBoomerang(weapon, stats);
      } else if (config.behavior === 'chain') {
        this.fireChain(weapon, stats);
      } else if (config.behavior === 'drone') {
        this.fireDrone(weapon, stats);
      } else if (config.behavior === 'shield') {
        this.fireShield(weapon, stats);
      } else if (config.behavior === 'laser') {
        this.fireLaser(weapon, stats);
      } else if (config.behavior === 'zone') {
        this.fireZone(weapon, stats);
      } else if (config.behavior === 'summon') {
        this.fireSummon(weapon, stats);
      } else if (config.behavior === 'ricochet') {
        this.fireRicochet(weapon, stats);
      } else {
        fired = false;
      }

      if (!fired) continue;
      const baseBeat = Math.floor((beat + 1e-6) / grid) * grid;
      const interval = Math.max(grid, weapon.rhythmIntervalBeats || grid);
      weapon.nextFireBeat = baseBeat + interval;
    }
  }

  // ------------------------------------------------------------------------
  // Armas
  // ------------------------------------------------------------------------

  fireWhip(weapon, stats) {
    const dirX = this.player.faceHorizontal >= 0 ? 1 : -1;
    const range = stats.radius * stats.area;
    const height = 46 * stats.area;
    const damage = stats.damage;
    const lifesteal = stats.tags.lifesteal ?? 0;
    const frontX = this.player.x + dirX * range * 0.5;
    const centerY = this.player.y - 14;

    this.applyRectDamage(
      frontX, centerY, range, height * 2, damage, this.player.x, this.player.y,
      stats.knockback, lifesteal,
    );
    if (weapon.level >= 2 || stats.tags.behindAlways) {
      const backX = this.player.x - dirX * range * 0.5;
      this.applyRectDamage(
        backX, centerY, range, height * 2, damage, this.player.x, this.player.y,
        stats.knockback, lifesteal,
      );
    }

    this.spawnEffect('slash', frontX, centerY, range * 0.62, 0.18, '#f6d98b', dirX > 0 ? 0 : Math.PI);
    if (weapon.level >= 2 && !stats.tags.behindAlways) {
      const effect = this.pools.effects.acquire();
      if (effect) {
        effect.kind = 'slash';
        effect.x = this.player.x - dirX * range * 0.5;
        effect.y = centerY;
        effect.radius = range * 0.62;
        effect.life = 0.18;
        effect.maxLife = 0.18;
        effect.color = '#d65b6f';
        effect.angle = dirX > 0 ? Math.PI : 0;
        effect.dirX = -dirX;
      }
    }
    this.audio.play('hit');
  }

  fireWand(weapon, stats, target) {
    const amount = clamp(stats.amount, 1, 12);
    const baseAngle = Math.atan2(target.y - this.player.y, target.x - this.player.x);
    const spread = 0.095;
    const evolved = weapon.evolved;

    for (let i = 0; i < amount; i += 1) {
      const projectile = this.pools.projectiles.acquire();
      if (!projectile) break;
      const offset = (i - (amount - 1) * 0.5) * spread;
      const angle = baseAngle + offset;
      projectile.kind = 'bolt';
      projectile.ownerWeapon = weapon.id;
      projectile.x = this.player.x;
      projectile.y = this.player.y - 20;
      projectile.vx = Math.cos(angle) * stats.speed;
      projectile.vy = Math.sin(angle) * stats.speed;
      projectile.damage = stats.damage;
      projectile.radius = Math.max(5, stats.radius * stats.area);
      projectile.life = stats.duration;
      projectile.maxLife = stats.duration;
      projectile.pierce = stats.pierce;
      projectile.homing = stats.tags.homing ?? 0;
      projectile.knockback = stats.knockback;
      projectile.lifesteal = stats.tags.lifesteal ?? 0;
      projectile.sprite = evolved ? 'bolt_holy' : 'bolt_wand';
      projectile.color = evolved ? '#ffe8a0' : '#79d6ff';
      projectile.rotation = angle;
      projectile.spin = 0;
      projectile.infinitePierce = false;
    }

    this.spawnEffect('muzzle', this.player.x, this.player.y - 20, 18, 0.18, evolved ? '#ffe7a1' : '#78d8ff');
    this.audio.play('select');
  }

  fireKnife(weapon, stats) {
    const amount = clamp(stats.amount, 1, 12);
    const baseAngle = Math.atan2(this.lastDirectionY, this.lastDirectionX);
    const perpendicularX = -Math.sin(baseAngle);
    const perpendicularY = Math.cos(baseAngle);
    const evolved = weapon.evolved;

    for (let i = 0; i < amount; i += 1) {
      const projectile = this.pools.projectiles.acquire();
      if (!projectile) break;
      const offset = (i - (amount - 1) * 0.5) * 7;
      const angle = baseAngle + (i % 2 === 0 ? 0.018 : -0.018);
      projectile.kind = 'bolt';
      projectile.ownerWeapon = weapon.id;
      projectile.x = this.player.x + perpendicularX * offset;
      projectile.y = this.player.y - 18 + perpendicularY * offset;
      projectile.vx = Math.cos(angle) * stats.speed;
      projectile.vy = Math.sin(angle) * stats.speed;
      projectile.damage = stats.damage;
      projectile.radius = Math.max(4, stats.radius * stats.area);
      projectile.life = stats.duration;
      projectile.maxLife = stats.duration;
      projectile.pierce = stats.pierce;
      projectile.knockback = stats.knockback;
      projectile.lifesteal = stats.tags.lifesteal ?? 0;
      projectile.sprite = evolved ? 'bolt_knifeEvo' : 'bolt_knife';
      projectile.color = evolved ? '#dfeaff' : '#e8dfcf';
      projectile.rotation = angle;
      projectile.spin = 0;
      projectile.infinitePierce = Boolean(stats.tags.infinitePierce);
    }
  }

  fireGarlic(weapon, stats) {
    const radius = stats.radius * stats.area;
    const hitCount = this.applyAreaDamage(
      this.player.x, this.player.y, radius, stats.damage,
      this.player.x, this.player.y, stats.knockback, stats.tags.lifesteal ?? 0,
    );
    if (hitCount > 0) {
      this.spawnEffect('auraHit', this.player.x, this.player.y, radius, 0.25, weapon.evolved ? '#9bda7a' : '#d6d18a');
    }
    this.spawnEffect('aura', this.player.x, this.player.y, radius, 0.32, weapon.evolved ? 'rgba(126,201,101,0.2)' : 'rgba(196,182,110,0.13)');
  }

  fireBible(weapon, stats) {
    const amount = clamp(stats.amount, 1, 10);
    const orbitRadius = stats.orbitRadius * (0.85 + stats.area * 0.15);
    const evolved = weapon.evolved;
    const beatDuration = this.rhythmMode && this.rhythmRun ? 60 / (this.rhythmRun.bpm || 120) : 0;
    const orbitSpeed = this.rhythmMode
      ? (weapon.rhythmOrbitSpeed || stats.orbitSpeed)
      : stats.orbitSpeed;
    const spin = this.rhythmMode ? TAU / Math.max(0.2, beatDuration * 4) : 1.8;

    for (let i = 0; i < amount; i += 1) {
      const projectile = this.pools.projectiles.acquire();
      if (!projectile) break;
      const angle = (TAU * i) / amount;
      projectile.kind = 'orbit';
      projectile.ownerWeapon = weapon.id;
      projectile.orbitAngle = angle;
      projectile.orbitRadius = orbitRadius;
      projectile.orbitSpeed = orbitSpeed;
      projectile.x = this.player.x + Math.cos(angle) * orbitRadius;
      projectile.y = this.player.y + Math.sin(angle) * orbitRadius;
      projectile.damage = stats.damage;
      projectile.radius = 13 * stats.area;
      projectile.life = stats.duration;
      projectile.maxLife = stats.duration;
      projectile.pierce = 999;
      projectile.knockback = stats.knockback;
      projectile.lifesteal = stats.tags.lifesteal ?? 0;
      projectile.hitInterval = stats.tags.hitInterval ?? stats.hitInterval ?? 0.34;
      projectile.hitTimer = 0.05 + i * 0.02;
      projectile.sprite = evolved ? 'bolt_vespers' : 'bolt_bible';
      projectile.color = evolved ? '#c8a4ff' : '#b18bdc';
      projectile.rotation = angle;
      projectile.spin = spin;
      projectile.infinitePierce = true;
    }
    this.audio.play('select');
  }

  fireAxe(weapon, stats) {
    const amount = clamp(stats.amount, 1, 10);
    const dirX = this.player.facingX >= 0 ? 1 : -1;
    const evolved = weapon.evolved;
    const beatDuration = this.rhythmMode && this.rhythmRun ? 60 / (this.rhythmRun.bpm || 120) : 0;
    const spin = this.rhythmMode ? TAU / Math.max(0.16, beatDuration * 2) : 8;

    for (let i = 0; i < amount; i += 1) {
      const projectile = this.pools.projectiles.acquire();
      if (!projectile) break;
      const offset = (i - (amount - 1) * 0.5) * 62;
      projectile.kind = 'axe';
      projectile.ownerWeapon = weapon.id;
      projectile.x = this.player.x + offset * 0.25;
      projectile.y = this.player.y - 28;
      if (stats.tags.spiral) {
        const angle = (TAU * i) / amount + Math.random() * 0.2;
        projectile.vx = Math.cos(angle) * (stats.speed + 70);
        projectile.vy = Math.sin(angle) * (stats.speed + 70) - stats.lift * 0.35;
      } else {
        projectile.vx = dirX * stats.speed + offset;
        projectile.vy = -stats.lift - Math.random() * 45;
      }
      projectile.gravity = stats.gravity;
      projectile.damage = stats.damage;
      projectile.radius = Math.max(8, stats.radius * stats.area);
      projectile.life = stats.duration;
      projectile.maxLife = stats.duration;
      projectile.pierce = stats.pierce;
      projectile.knockback = stats.knockback;
      projectile.lifesteal = stats.tags.lifesteal ?? 0;
      projectile.sprite = 'bolt_axe';
      projectile.color = evolved ? '#f2c15c' : '#c9d0d8';
      projectile.rotation = 0;
      projectile.spin = spin;
      projectile.infinitePierce = Boolean(stats.tags.infinitePierce);
    }
    this.audio.play('break');
  }

  fireBoomerang(weapon, stats) {
    const amount = clamp(stats.amount, 1, 8);
    const target = this.findNearestEnemy(this.player.x, this.player.y, 900);
    const baseAngle = target
      ? Math.atan2(target.y - this.player.y, target.x - this.player.x)
      : Math.atan2(this.lastDirectionY, this.lastDirectionX);
    const evolved = weapon.evolved;
    const beatDuration = this.rhythmMode && this.rhythmRun ? 60 / (this.rhythmRun.bpm || 120) : 0;
    const spin = this.rhythmMode ? TAU / Math.max(0.2, beatDuration * 2) : 11;

    for (let i = 0; i < amount; i += 1) {
      const projectile = this.pools.projectiles.acquire();
      if (!projectile) break;
      const angle = baseAngle + (i - (amount - 1) * 0.5) * 0.16;
      projectile.kind = 'boomerang';
      projectile.ownerWeapon = weapon.id;
      projectile.x = this.player.x;
      projectile.y = this.player.y - 20;
      projectile.originX = projectile.x;
      projectile.originY = projectile.y;
      projectile.vx = Math.cos(angle) * stats.speed;
      projectile.vy = Math.sin(angle) * stats.speed;
      projectile.damage = stats.damage;
      projectile.radius = Math.max(7, stats.radius * stats.area);
      projectile.life = stats.duration;
      projectile.maxLife = stats.duration;
      projectile.pierce = stats.pierce;
      projectile.knockback = stats.knockback;
      projectile.lifesteal = stats.tags.lifesteal ?? 0;
      projectile.returnSpeed = stats.returnSpeed;
      projectile.maxDistance = stats.maxDistance;
      projectile.phase = 'out';
      projectile.sprite = evolved ? 'bolt_boomerangEvo' : 'bolt_boomerang';
      projectile.color = evolved ? '#ffb37a' : '#d8c09a';
      projectile.rotation = angle;
      projectile.spin = spin;
      projectile.infinitePierce = Boolean(stats.tags.infinitePierce);
    }
    this.audio.play('select');
  }

  fireChain(weapon, stats) {
    const first = this.findNearestEnemy(this.player.x, this.player.y, 780);
    if (!first) return false;

    const maxJumps = clamp(stats.chainCount ?? 3, 1, 14);
    const range = stats.chainRange ?? 230;
    const falloff = stats.chainFalloff ?? 0.74;
    const hit = new Set();
    let current = first;
    let damage = stats.damage;
    let fromX = this.player.x;
    let fromY = this.player.y - 18;

    for (let jump = 0; jump < maxJumps && current; jump += 1) {
      const targetX = current.x;
      const targetY = current.y;
      const targetRadius = current.radius;
      const targetHeight = current.spriteHeight;
      const targetUid = current.uid;
      hit.add(targetUid);

      const effect = this.pools.effects.acquire();
      if (effect) {
        effect.kind = 'lightning';
        effect.x = fromX;
        effect.y = fromY;
        effect.vx = targetX;
        effect.vy = targetY - targetHeight * 0.3;
        effect.radius = Math.max(14, targetRadius + 10);
        effect.life = 0.2 + jump * 0.015;
        effect.maxLife = effect.life;
        effect.color = weapon.evolved ? '#d9b8ff' : '#f6d96e';
      }
      this.damageEnemy(
        current, damage, fromX, fromY,
        stats.knockback, stats.tags.lifesteal ?? 0,
      );
      fromX = targetX;
      fromY = targetY - targetHeight * 0.3;
      damage *= falloff;

      let next = null;
      let bestDistanceSq = range * range;
      const count = this.grid.query(targetX, targetY, range + 40);
      for (let i = 0; i < count; i += 1) {
        const enemy = this.grid.queryBuffer[i];
        if (!enemy.active || (enemy.reaper && enemy.banished) || hit.has(enemy.uid)) continue;
        const dx = enemy.x - targetX;
        const dy = enemy.y - targetY;
        const distanceSq = dx * dx + dy * dy;
        if (distanceSq < bestDistanceSq) {
          bestDistanceSq = distanceSq;
          next = enemy;
        }
      }
      current = next;
    }

    this.spawnEffect('muzzle', this.player.x, this.player.y - 18, 20, 0.18, weapon.evolved ? '#c8a4ff' : '#f6d96e');
    this.audio.play('select');
    return true;
  }

  fireDrone(weapon, stats) {
    const amount = clamp(stats.amount, 1, 10);
    const evolved = weapon.evolved;
    const orbitRadius = stats.orbitRadius * (0.9 + stats.area * 0.1);
    const orbitSpeed = this.rhythmMode
      ? (weapon.rhythmOrbitSpeed || stats.orbitSpeed)
      : stats.orbitSpeed;

    for (let i = 0; i < amount; i += 1) {
      const projectile = this.pools.projectiles.acquire();
      if (!projectile) break;
      const angle = (TAU * i) / amount;
      projectile.kind = 'drone';
      projectile.ownerWeapon = weapon.id;
      projectile.orbitAngle = angle;
      projectile.orbitRadius = orbitRadius + (i % 2) * 10;
      projectile.orbitSpeed = orbitSpeed;
      projectile.x = this.player.x + Math.cos(angle) * projectile.orbitRadius;
      projectile.y = this.player.y + Math.sin(angle) * projectile.orbitRadius - 10;
      projectile.damage = stats.damage;
      projectile.radius = Math.max(7, stats.radius * stats.area);
      projectile.life = stats.duration;
      projectile.maxLife = stats.duration;
      projectile.fireInterval = stats.fireInterval;
      projectile.fireTimer = 0.15 + i * 0.12;
      projectile.fireSpeed = stats.speed;
      projectile.knockback = stats.knockback;
      projectile.sprite = evolved ? 'drone_ravenEvo' : 'drone_raven';
      projectile.color = evolved ? '#c8a4ff' : '#8f7ab8';
      projectile.rotation = angle;
      projectile.infinitePierce = true;
    }
    this.audio.play('select');
  }

  fireShield(weapon, stats) {
    const amount = clamp(stats.amount, 1, 10);
    const evolved = weapon.evolved;
    const orbitRadius = stats.orbitRadius * (0.85 + stats.area * 0.15);
    const orbitSpeed = this.rhythmMode
      ? (weapon.rhythmOrbitSpeed || stats.orbitSpeed)
      : stats.orbitSpeed;

    for (let i = 0; i < amount; i += 1) {
      const projectile = this.pools.projectiles.acquire();
      if (!projectile) break;
      const angle = (TAU * i) / amount + 0.2;
      projectile.kind = 'orbit';
      projectile.ownerWeapon = weapon.id;
      projectile.orbitAngle = angle;
      projectile.orbitRadius = orbitRadius;
      projectile.orbitSpeed = orbitSpeed;
      projectile.x = this.player.x + Math.cos(angle) * orbitRadius;
      projectile.y = this.player.y + Math.sin(angle) * orbitRadius;
      projectile.damage = stats.damage;
      projectile.radius = Math.max(12, stats.radius * stats.area);
      projectile.life = stats.duration;
      projectile.maxLife = stats.duration;
      projectile.pierce = 999;
      projectile.knockback = stats.knockback;
      projectile.hitInterval = stats.hitInterval ?? 0.4;
      projectile.hitTimer = 0.05 + i * 0.03;
      projectile.shield = true;
      projectile.damageReduction = stats.damageReduction ?? 0.18;
      projectile.sprite = evolved ? 'bolt_aegisEvo' : 'bolt_aegis';
      projectile.color = evolved ? '#d9c6ff' : '#8f7ab8';
      projectile.rotation = angle;
      projectile.infinitePierce = true;
    }
    this.audio.play('select');
  }

  fireLaser(weapon, stats) {
    const heatMax = stats.heatMax ?? 3;
    weapon.heat = (weapon.heat || 0) + 1;
    if (weapon.heat > heatMax) {
      weapon.heat = 0;
      this.spawnEffect('vent', this.player.x, this.player.y - 20, 54, 0.55, '#9fe8ff');
      this.audio.play('break');
      return false;
    }

    const target = this.findNearestEnemy(this.player.x, this.player.y, 1100);
    const angle = target
      ? Math.atan2(target.y - (this.player.y - 18), target.x - this.player.x)
      : Math.atan2(this.lastDirectionY, this.lastDirectionX);
    const projectile = this.pools.projectiles.acquire();
    if (!projectile) return false;

    projectile.kind = 'beam';
    projectile.ownerWeapon = weapon.id;
    projectile.x = this.player.x;
    projectile.y = this.player.y - 18;
    projectile.rotation = angle;
    projectile.beamLength = stats.beamLength;
    projectile.beamWidth = stats.beamWidth;
    projectile.damage = stats.damage;
    projectile.life = stats.duration;
    projectile.maxLife = stats.duration;
    projectile.tickInterval = stats.tickInterval;
    projectile.tickTimer = 0;
    projectile.knockback = stats.knockback;
    projectile.color = weapon.evolved ? '#fff4c7' : '#9fe8ff';
    projectile.infinitePierce = true;
    this.spawnEffect('muzzle', this.player.x, this.player.y - 18, 24, 0.2, projectile.color);
    this.audio.play('select');
    return true;
  }

  fireZone(weapon, stats) {
    const amount = clamp(stats.amount, 1, 8);
    const target = this.findNearestEnemy(this.player.x, this.player.y, 800);
    const baseX = target ? target.x : this.player.x + this.lastDirectionX * 90;
    const baseY = target ? target.y : this.player.y - 18 + this.lastDirectionY * 90;
    const radius = stats.radius * stats.area;
    const evolved = weapon.evolved;

    for (let i = 0; i < amount; i += 1) {
      const projectile = this.pools.projectiles.acquire();
      if (!projectile) break;
      const offsetAngle = (TAU * i) / amount;
      const offset = amount > 1 ? 34 : 0;
      projectile.kind = 'zone';
      projectile.ownerWeapon = weapon.id;
      projectile.x = baseX + Math.cos(offsetAngle) * offset;
      projectile.y = baseY + Math.sin(offsetAngle) * offset;
      projectile.damage = stats.damage;
      projectile.radius = radius;
      projectile.life = stats.duration;
      projectile.maxLife = stats.duration;
      projectile.hitInterval = stats.hitInterval ?? 0.45;
      projectile.hitTimer = i * 0.08;
      projectile.knockback = stats.knockback;
      projectile.color = evolved ? '#b98cff' : '#c25a68';
      projectile.sprite = '';
      projectile.infinitePierce = true;
    }
    this.audio.play('select');
  }

  fireSummon(weapon, stats) {
    const amount = clamp(stats.amount, 1, 8);
    const evolved = weapon.evolved;

    for (let i = 0; i < amount; i += 1) {
      const projectile = this.pools.projectiles.acquire();
      if (!projectile) break;
      const angle = (TAU * i) / amount;
      projectile.kind = 'summon';
      projectile.ownerWeapon = weapon.id;
      projectile.x = this.player.x + Math.cos(angle) * 42;
      projectile.y = this.player.y + Math.sin(angle) * 42;
      projectile.damage = stats.damage;
      projectile.radius = Math.max(10, stats.radius * stats.area);
      projectile.life = stats.duration;
      projectile.maxLife = stats.duration;
      projectile.vx = stats.speed;
      projectile.hitInterval = stats.hitInterval ?? 0.55;
      projectile.hitTimer = i * 0.1;
      projectile.knockback = stats.knockback;
      projectile.sprite = evolved ? 'summon_wolfEvo' : 'summon_wolf';
      projectile.color = evolved ? '#e8f6ff' : '#b8d2ea';
      projectile.rotation = angle;
      projectile.infinitePierce = true;
    }
    this.audio.play('select');
  }

  fireRicochet(weapon, stats) {
    const amount = clamp(stats.amount, 1, 10);
    const target = this.findNearestEnemy(this.player.x, this.player.y, 900);
    const baseAngle = target
      ? Math.atan2(target.y - (this.player.y - 18), target.x - this.player.x)
      : Math.atan2(this.lastDirectionY, this.lastDirectionX);
    const evolved = weapon.evolved;

    for (let i = 0; i < amount; i += 1) {
      const projectile = this.pools.projectiles.acquire();
      if (!projectile) break;
      const angle = baseAngle + (i - (amount - 1) * 0.5) * 0.18;
      projectile.kind = 'ricochet';
      projectile.ownerWeapon = weapon.id;
      projectile.x = this.player.x;
      projectile.y = this.player.y - 18;
      projectile.vx = Math.cos(angle) * stats.speed;
      projectile.vy = Math.sin(angle) * stats.speed;
      projectile.damage = stats.damage;
      projectile.radius = Math.max(4, stats.radius * stats.area);
      projectile.life = stats.duration;
      projectile.maxLife = stats.duration;
      projectile.pierce = stats.pierce;
      projectile.bounces = stats.bounces;
      projectile.bounceRange = stats.bounceRange;
      projectile.knockback = stats.knockback;
      projectile.lifesteal = stats.tags.lifesteal ?? 0;
      projectile.sprite = evolved ? 'bolt_ricochetEvo' : 'bolt_ricochet';
      projectile.color = evolved ? '#d4b9ff' : '#c9b8e8';
      projectile.rotation = angle;
      projectile.infinitePierce = Boolean(stats.tags.infinitePierce);
    }
    this.audio.play('select');
  }

  hasActiveBooks(weapon) {
    const projectiles = this.pools.projectiles;
    for (let i = 0; i < projectiles.size; i += 1) {
      const projectile = projectiles.items[i];
      if (projectile.active && projectile.kind === 'orbit' && projectile.ownerWeapon === weapon.id) return true;
    }
    return false;
  }

  // ------------------------------------------------------------------------
  // Proyectiles
  // ------------------------------------------------------------------------

  updateProjectiles(dt) {
    const projectiles = this.pools.projectiles;
    for (let i = 0; i < projectiles.size; i += 1) {
      const projectile = projectiles.items[i];
      if (!projectile.active) continue;

      if (projectile.hostile) {
        this.updateHostileProjectile(projectile, dt);
        continue;
      }

      if (projectile.kind === 'orbit') {
        this.updateOrbitProjectile(projectile, dt);
        continue;
      }
      if (projectile.kind === 'drone') {
        this.updateDroneProjectile(projectile, dt);
        continue;
      }
      if (projectile.kind === 'beam') {
        this.updateBeamProjectile(projectile, dt);
        continue;
      }
      if (projectile.kind === 'zone') {
        this.updateZoneProjectile(projectile, dt);
        continue;
      }
      if (projectile.kind === 'summon') {
        this.updateSummonProjectile(projectile, dt);
        continue;
      }

      projectile.life -= dt;
      if (projectile.life <= 0) {
        projectiles.release(projectile);
        continue;
      }

      if (projectile.kind === 'boomerang') {
        this.moveBoomerangProjectile(projectile, dt);
      } else {
        if (projectile.gravity !== 0) projectile.vy += projectile.gravity * dt;

        if (projectile.homing > 0) {
          const target = this.findNearestEnemy(projectile.x, projectile.y, 700);
          if (target) {
            const currentAngle = Math.atan2(projectile.vy, projectile.vx);
            const desiredAngle = Math.atan2(target.y - projectile.y, target.x - projectile.x);
            let difference = desiredAngle - currentAngle;
            while (difference > Math.PI) difference -= TAU;
            while (difference < -Math.PI) difference += TAU;
            const turn = projectile.homing * dt;
            const angle = currentAngle + clamp(difference, -turn, turn);
            const speed = Math.hypot(projectile.vx, projectile.vy);
            projectile.vx = Math.cos(angle) * speed;
            projectile.vy = Math.sin(angle) * speed;
            projectile.rotation = angle;
          }
        }

        projectile.x += projectile.vx * dt;
        projectile.y += projectile.vy * dt;
      }
      projectile.rotation += projectile.spin * dt;
      if (!projectile.active) continue;

      if (Math.abs(projectile.x - this.player.x) > 2300 || Math.abs(projectile.y - this.player.y) > 2300) {
        projectiles.release(projectile);
        continue;
      }

      // Colisión con enemigos.
      const queryRadius = projectile.radius + 32;
      const count = this.grid.query(projectile.x, projectile.y, queryRadius);
      let destroyed = false;

      for (let j = 0; j < count; j += 1) {
        const enemy = this.grid.queryBuffer[j];
        if (!enemy.active || (enemy.reaper && enemy.banished)) continue;
        const dx = enemy.x - projectile.x;
        const dy = enemy.y - projectile.y;
        const hitRadius = projectile.radius + enemy.radius;
        if (dx * dx + dy * dy > hitRadius * hitRadius) continue;
        if (this.alreadyHit(projectile, enemy.uid)) continue;

        this.rememberHit(projectile, enemy.uid);
        const died = this.damageEnemy(
          enemy, projectile.damage, projectile.x, projectile.y,
          projectile.knockback, projectile.lifesteal,
        );
        this.spawnEffect('hit', enemy.x, enemy.y - enemy.spriteHeight * 0.35, 14, 0.16, projectile.color);
        if (died) this.audio.play('hit');

        if (projectile.bounces > 0) {
          const next = this.findNearestEnemyNotHit(projectile, projectile.bounceRange);
          if (next) {
            const angle = Math.atan2(next.y - projectile.y, next.x - projectile.x);
            const speed = Math.hypot(projectile.vx, projectile.vy) || 480;
            projectile.vx = Math.cos(angle) * speed;
            projectile.vy = Math.sin(angle) * speed;
            projectile.rotation = angle;
            projectile.bounces -= 1;
            projectile.life = Math.max(projectile.life, 0.45);
            this.spawnEffect('ricochet', projectile.x, projectile.y, 18, 0.2, projectile.color);
            break;
          }
        }

        if (!projectile.infinitePierce) {
          projectile.pierce -= 1;
          if (projectile.pierce < 0) {
            projectiles.release(projectile);
            destroyed = true;
            break;
          }
        }
      }

      if (destroyed) continue;

      // Colisión con objetos destructibles.
      const props = this.pools.destructibles;
      for (let j = 0; j < props.size; j += 1) {
        const prop = props.items[j];
        if (!prop.active) continue;
        const dx = prop.x - projectile.x;
        const dy = prop.y - projectile.y - 8;
        const hitRadius = projectile.radius + prop.radius;
        if (dx * dx + dy * dy > hitRadius * hitRadius) continue;
        if (this.alreadyHit(projectile, prop.uid)) continue;
        this.rememberHit(projectile, prop.uid);
        this.damageProp(prop, projectile.damage);
        if (!projectile.infinitePierce) {
          projectile.pierce -= 1;
          if (projectile.pierce < 0) {
            projectiles.release(projectile);
            break;
          }
        }
      }
    }
  }

  moveBoomerangProjectile(projectile, dt) {
    if (projectile.phase === 'out') {
      projectile.x += projectile.vx * dt;
      projectile.y += projectile.vy * dt;
      const dx = projectile.x - projectile.originX;
      const dy = projectile.y - projectile.originY;
      if (
        Math.hypot(dx, dy) >= projectile.maxDistance ||
        projectile.life < projectile.maxLife * 0.42
      ) {
        projectile.phase = 'back';
        projectile.hitCount = 0;
        const targetY = this.player.y - 18;
        const angle = Math.atan2(targetY - projectile.y, this.player.x - projectile.x);
        projectile.vx = Math.cos(angle) * projectile.returnSpeed;
        projectile.vy = Math.sin(angle) * projectile.returnSpeed;
        projectile.rotation = angle;
      }
      return;
    }

    const targetY = this.player.y - 18;
    const angle = Math.atan2(targetY - projectile.y, this.player.x - projectile.x);
    projectile.vx = Math.cos(angle) * projectile.returnSpeed;
    projectile.vy = Math.sin(angle) * projectile.returnSpeed;
    projectile.x += projectile.vx * dt;
    projectile.y += projectile.vy * dt;
    projectile.rotation = angle;
    if (Math.hypot(this.player.x - projectile.x, targetY - projectile.y) < 26) {
      this.pools.projectiles.release(projectile);
    }
  }

  updateDroneProjectile(projectile, dt) {
    projectile.life -= dt;
    if (projectile.life <= 0) {
      this.pools.projectiles.release(projectile);
      return;
    }

    projectile.orbitAngle += projectile.orbitSpeed * dt;
    projectile.x = this.player.x + Math.cos(projectile.orbitAngle) * projectile.orbitRadius;
    projectile.y = this.player.y + Math.sin(projectile.orbitAngle) * projectile.orbitRadius - 18;
    projectile.rotation = projectile.orbitAngle + Math.PI * 0.5;

    projectile.fireTimer -= dt;
    if (projectile.fireTimer > 0) return;
    projectile.fireTimer = projectile.fireInterval;

    const target = this.findNearestEnemy(projectile.x, projectile.y, 900);
    if (!target) return;

    const bolt = this.pools.projectiles.acquire();
    if (!bolt) return;
    const angle = Math.atan2(target.y - projectile.y, target.x - projectile.x);
    bolt.kind = 'bolt';
    bolt.ownerWeapon = projectile.ownerWeapon;
    bolt.x = projectile.x;
    bolt.y = projectile.y;
    bolt.vx = Math.cos(angle) * projectile.fireSpeed;
    bolt.vy = Math.sin(angle) * projectile.fireSpeed;
    bolt.damage = projectile.damage * 0.72;
    bolt.radius = 5;
    bolt.life = 1.35;
    bolt.maxLife = 1.35;
    bolt.pierce = 0;
    bolt.knockback = projectile.knockback * 0.5;
    bolt.sprite = projectile.sprite === 'drone_ravenEvo' ? 'bolt_holy' : 'bolt_wand';
    bolt.color = projectile.color;
    bolt.rotation = angle;
    bolt.infinitePierce = false;
    this.spawnEffect('muzzle', projectile.x, projectile.y, 14, 0.14, projectile.color);
  }

  updateBeamProjectile(projectile, dt) {
    projectile.life -= dt;
    if (projectile.life <= 0) {
      this.pools.projectiles.release(projectile);
      return;
    }

    projectile.tickTimer -= dt;
    if (projectile.tickTimer > 0) return;
    projectile.tickTimer = projectile.tickInterval;

    const x2 = projectile.x + Math.cos(projectile.rotation) * projectile.beamLength;
    const y2 = projectile.y + Math.sin(projectile.rotation) * projectile.beamLength;
    this.applyBeamDamage(
      projectile.x, projectile.y, x2, y2,
      projectile.beamWidth, projectile.damage,
      projectile.knockback,
    );
  }

  updateZoneProjectile(projectile, dt) {
    projectile.life -= dt;
    if (projectile.life <= 0) {
      this.pools.projectiles.release(projectile);
      return;
    }

    projectile.hitTimer -= dt;
    if (projectile.hitTimer > 0) return;
    projectile.hitTimer = projectile.hitInterval;
    const hits = this.applyAreaDamage(
      projectile.x, projectile.y, projectile.radius, projectile.damage,
      projectile.x, projectile.y, projectile.knockback, projectile.lifesteal,
    );
    if (hits > 0) {
      this.spawnEffect('zonePulse', projectile.x, projectile.y, projectile.radius, 0.3, projectile.color);
    }
  }

  updateSummonProjectile(projectile, dt) {
    projectile.life -= dt;
    if (projectile.life <= 0) {
      this.spawnEffect('summonFade', projectile.x, projectile.y, projectile.radius * 2, 0.35, projectile.color);
      this.pools.projectiles.release(projectile);
      return;
    }

    const target = this.findNearestEnemy(projectile.x, projectile.y, 1200);
    if (target) {
      const angle = Math.atan2(target.y - projectile.y, target.x - projectile.x);
      const distance = Math.hypot(target.x - projectile.x, target.y - projectile.y);
      if (distance > projectile.radius + target.radius * 0.6) {
        projectile.x += Math.cos(angle) * projectile.vx * dt;
        projectile.y += Math.sin(angle) * projectile.vx * dt;
      }
      projectile.rotation = angle;
    } else {
      const angle = Math.atan2(this.player.y - 18 - projectile.y, this.player.x - projectile.x);
      projectile.x += Math.cos(angle) * projectile.vx * 0.55 * dt;
      projectile.y += Math.sin(angle) * projectile.vx * 0.55 * dt;
    }

    projectile.hitTimer -= dt;
    if (projectile.hitTimer > 0) return;
    projectile.hitTimer = projectile.hitInterval;
    const hits = this.applyAreaDamage(
      projectile.x, projectile.y, projectile.radius + 8, projectile.damage,
      projectile.x, projectile.y, projectile.knockback, projectile.lifesteal,
    );
    if (hits > 0) {
      this.spawnEffect('summonHit', projectile.x, projectile.y, projectile.radius * 1.8, 0.2, projectile.color);
    }
  }

  updateHostileProjectile(projectile, dt) {
    projectile.life -= dt;
    if (projectile.life <= 0) {
      this.pools.projectiles.release(projectile);
      return;
    }

    projectile.x += projectile.vx * dt;
    projectile.y += projectile.vy * dt;
    projectile.rotation += projectile.spin * dt;

    const player = this.player;
    const dx = player.x - projectile.x;
    const dy = player.y - 18 - projectile.y;
    const hitRadius = projectile.radius + player.radius;
    if (dx * dx + dy * dy <= hitRadius * hitRadius) {
      this.damagePlayer(projectile.damage);
      this.spawnEffect('hit', projectile.x, projectile.y, 18, 0.22, '#c8a4ff');
      this.pools.projectiles.release(projectile);
      return;
    }

    if (Math.abs(projectile.x - player.x) > 1500 || Math.abs(projectile.y - player.y) > 1500) {
      this.pools.projectiles.release(projectile);
    }
  }

  fireEnemyBolt(enemy, dx, dy) {
    const projectile = this.pools.projectiles.acquire();
    if (!projectile) return;
    const distance = Math.hypot(dx, dy) || 1;
    const speed = 220;
    projectile.kind = 'bolt';
    projectile.hostile = true;
    projectile.x = enemy.x;
    projectile.y = enemy.y - enemy.spriteHeight * 0.45;
    projectile.vx = (dx / distance) * speed;
    projectile.vy = (dy / distance) * speed;
    projectile.damage = Math.max(4, enemy.damage * 0.55);
    projectile.radius = 7;
    projectile.life = 4;
    projectile.maxLife = 4;
    projectile.pierce = 0;
    projectile.sprite = 'bolt_bone';
    projectile.color = '#b98cff';
    projectile.rotation = Math.atan2(projectile.vy, projectile.vx);
    this.spawnEffect('muzzle', projectile.x, projectile.y, 16, 0.22, '#b98cff');
  }

  applyBeamDamage(x1, y1, x2, y2, width, amount, knockback) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const lengthSq = dx * dx + dy * dy || 1;
    const midpointX = (x1 + x2) * 0.5;
    const midpointY = (y1 + y2) * 0.5;
    const queryRadius = Math.hypot(dx, dy) * 0.5 + width + 42;
    const count = this.grid.query(midpointX, midpointY, queryRadius);

    for (let i = 0; i < count; i += 1) {
      const enemy = this.grid.queryBuffer[i];
      if (!enemy.active || (enemy.reaper && enemy.banished)) continue;
      const t = clamp(
        ((enemy.x - x1) * dx + (enemy.y - y1) * dy) / lengthSq,
        0,
        1,
      );
      const closestX = x1 + dx * t;
      const closestY = y1 + dy * t;
      const distance = Math.hypot(enemy.x - closestX, enemy.y - closestY);
      if (distance > width * 0.5 + enemy.radius) continue;
      this.damageEnemy(
        enemy, amount, closestX, closestY,
        knockback, 0,
      );
    }

    const props = this.pools.destructibles;
    for (let i = 0; i < props.size; i += 1) {
      const prop = props.items[i];
      if (!prop.active) continue;
      const t = clamp(
        ((prop.x - x1) * dx + (prop.y - y1) * dy) / lengthSq,
        0,
        1,
      );
      const closestX = x1 + dx * t;
      const closestY = y1 + dy * t;
      if (Math.hypot(prop.x - closestX, prop.y - closestY) <= width * 0.5 + prop.radius) {
        this.damageProp(prop, amount);
      }
    }
  }

  findNearestEnemyNotHit(projectile, maxDistance = 520) {
    const enemies = this.pools.enemies;
    let best = null;
    let bestDistanceSq = maxDistance * maxDistance;
    for (let i = 0; i < enemies.size; i += 1) {
      const enemy = enemies.items[i];
      if (!enemy.active || (enemy.reaper && enemy.banished)) continue;
      if (this.alreadyHit(projectile, enemy.uid)) continue;
      const dx = enemy.x - projectile.x;
      const dy = enemy.y - projectile.y;
      const distanceSq = dx * dx + dy * dy;
      if (distanceSq < bestDistanceSq) {
        bestDistanceSq = distanceSq;
        best = enemy;
      }
    }
    return best;
  }

  getShieldDamageReduction() {
    const projectiles = this.pools.projectiles;
    let reduction = 0;
    for (let i = 0; i < projectiles.size; i += 1) {
      const projectile = projectiles.items[i];
      if (!projectile.active || !projectile.shield) continue;
      reduction += projectile.damageReduction;
    }
    return Math.min(0.62, reduction);
  }

  updateOrbitProjectile(projectile, dt) {
    projectile.life -= dt;
    if (projectile.life <= 0) {
      this.pools.projectiles.release(projectile);
      return;
    }

    projectile.orbitAngle += projectile.orbitSpeed * dt;
    projectile.x = this.player.x + Math.cos(projectile.orbitAngle) * projectile.orbitRadius;
    projectile.y = this.player.y + Math.sin(projectile.orbitAngle) * projectile.orbitRadius - 10;
    projectile.rotation += projectile.spin * dt;

    if (projectile.shield) {
      const projectiles = this.pools.projectiles;
      for (let i = 0; i < projectiles.size; i += 1) {
        const hostile = projectiles.items[i];
        if (!hostile.active || !hostile.hostile) continue;
        const dx = hostile.x - projectile.x;
        const dy = hostile.y - projectile.y;
        const reach = projectile.radius + hostile.radius + 8;
        if (dx * dx + dy * dy <= reach * reach) {
          this.spawnEffect('shieldBlock', hostile.x, hostile.y, 20, 0.25, '#d9c6ff');
          projectiles.release(hostile);
        }
      }
    }

    projectile.hitTimer -= dt;

    if (projectile.hitTimer <= 0) {
      projectile.hitTimer = projectile.hitInterval;
      this.applyAreaDamage(
        projectile.x, projectile.y, projectile.radius + 15, projectile.damage,
        projectile.x, projectile.y, projectile.knockback, projectile.lifesteal,
      );
      this.spawnEffect('orbitHit', projectile.x, projectile.y, 26, 0.2, projectile.color);
    }
  }

  alreadyHit(projectile, uid) {
    for (let i = 0; i < projectile.hitCount; i += 1) {
      if (projectile.hitUids[i] === uid) return true;
    }
    return false;
  }

  rememberHit(projectile, uid) {
    if (projectile.hitCount < projectile.hitUids.length) {
      projectile.hitUids[projectile.hitCount] = uid;
      projectile.hitCount += 1;
    }
  }

  findNearestEnemy(x, y, maxDistance = 10000) {
    const enemies = this.pools.enemies;
    let best = null;
    let bestDistanceSq = maxDistance * maxDistance;
    for (let i = 0; i < enemies.size; i += 1) {
      const enemy = enemies.items[i];
      if (!enemy.active || (enemy.reaper && enemy.banished)) continue;
      const dx = enemy.x - x;
      const dy = enemy.y - y;
      const distanceSq = dx * dx + dy * dy;
      if (distanceSq < bestDistanceSq) {
        bestDistanceSq = distanceSq;
        best = enemy;
      }
    }
    return best;
  }

  // ------------------------------------------------------------------------
  // Daño
  // ------------------------------------------------------------------------

  addReaperBanishDamage(enemy, amount) {
    if (!enemy.active || !enemy.reaper || enemy.banished) return;
    const contribution = amount * 0.5;
    enemy.banish += contribution;
    enemy.flash = 0.1;
    this.spawnDamageNumber(
      enemy.x + randomBetween(-9, 9),
      enemy.y - enemy.spriteHeight * 0.72,
      Math.round(contribution),
      '#d9c6ff',
      false,
    );
    if (enemy.banish >= enemy.banishMax) {
      this.triggerReaperBanish(enemy);
    }
  }

  triggerReaperBanish(enemy) {
    if (!enemy.active || !enemy.reaper || enemy.banished) return;
    enemy.banished = true;
    enemy.banishTimer = 5;
    enemy.banish = 0;
    enemy.banishCount += 1;
    enemy.banishMax = Math.round(enemy.banishMax * 1.35);
    enemy.kx = 0;
    enemy.ky = 0;

    this.camera.shake = Math.max(this.camera.shake, 18);
    this.spawnEffect('banish', enemy.x, enemy.y - 24, 190, 0.95, '#d9c6ff');
    this.audio.play('evolve');

    const reward = this.claimChest();
    if (this.rhythmMode) this.configureRhythmWeapons(false);
    const bonusCoins = Math.round(40 + this.level * 5);
    this.addCoins(bonusCoins);
    this.onToast(
      `Destierro · ${reward.name} · +${reward.coins + bonusCoins} monedas`,
      false,
    );
  }

  damageEnemy(enemy, amount, sourceX, sourceY, knockback = 0, lifesteal = 0) {
    if (!enemy.active) return false;
    if (amount <= 0) return false;

    if (this.resonanceTimer > 0) amount *= 1.25;

    if (enemy.invincible) {
      if (enemy.reaper) this.addReaperBanishDamage(enemy, amount);
      return false;
    }

    enemy.hp -= amount;
    enemy.flash = 0.1;

    if (knockback > 0) {
      const dx = enemy.x - sourceX;
      const dy = enemy.y - sourceY;
      const dist = Math.hypot(dx, dy) || 1;
      enemy.kx += (dx / dist) * knockback;
      enemy.ky += (dy / dist) * knockback;
    }

    this.spawnDamageNumber(
      enemy.x + randomBetween(-7, 7),
      enemy.y - enemy.spriteHeight * 0.72,
      amount,
      enemy.boss ? '#ffb2b8' : '#ffe2a0',
      enemy.boss,
    );

    if (lifesteal > 0) this.healPlayer(lifesteal);

    if (enemy.hp <= 0) {
      this.killEnemy(enemy);
      return true;
    }

    this.audio.play('hit');
    return false;
  }

  applyAreaDamage(x, y, radius, amount, sourceX, sourceY, knockback, lifesteal) {
    const count = this.grid.query(x, y, radius + 36);
    let hits = 0;
    for (let i = 0; i < count; i += 1) {
      const enemy = this.grid.queryBuffer[i];
      if (!enemy.active || (enemy.reaper && enemy.banished)) continue;
      const dx = enemy.x - x;
      const dy = enemy.y - y;
      const hitRadius = radius + enemy.radius;
      if (dx * dx + dy * dy > hitRadius * hitRadius) continue;
      this.damageEnemy(enemy, amount, sourceX, sourceY, knockback, lifesteal);
      hits += 1;
    }
    this.damagePropsInCircle(x, y, radius, amount);
    return hits;
  }

  applyRectDamage(x, y, width, height, amount, sourceX, sourceY, knockback, lifesteal) {
    const halfWidth = width * 0.5;
    const halfHeight = height * 0.5;
    const queryRadius = Math.hypot(halfWidth, halfHeight) + 30;
    const count = this.grid.query(x, y, queryRadius);
    let hits = 0;

    for (let i = 0; i < count; i += 1) {
      const enemy = this.grid.queryBuffer[i];
      if (!enemy.active || (enemy.reaper && enemy.banished)) continue;
      if (
        Math.abs(enemy.x - x) <= halfWidth + enemy.radius &&
        Math.abs(enemy.y - y) <= halfHeight + enemy.radius
      ) {
        this.damageEnemy(enemy, amount, sourceX, sourceY, knockback, lifesteal);
        hits += 1;
      }
    }

    this.damagePropsInRect(x, y, width, height, amount);
    return hits;
  }

  damagePropsInCircle(x, y, radius, amount) {
    const props = this.pools.destructibles;
    for (let i = 0; i < props.size; i += 1) {
      const prop = props.items[i];
      if (!prop.active) continue;
      const dx = prop.x - x;
      const dy = prop.y - 8 - y;
      const hitRadius = radius + prop.radius;
      if (dx * dx + dy * dy <= hitRadius * hitRadius) this.damageProp(prop, amount);
    }
  }

  damagePropsInRect(x, y, width, height, amount) {
    const halfWidth = width * 0.5;
    const halfHeight = height * 0.5;
    const props = this.pools.destructibles;
    for (let i = 0; i < props.size; i += 1) {
      const prop = props.items[i];
      if (!prop.active) continue;
      if (
        Math.abs(prop.x - x) <= halfWidth + prop.radius &&
        Math.abs(prop.y - 8 - y) <= halfHeight + prop.radius
      ) {
        this.damageProp(prop, amount);
      }
    }
  }

  damagePlayer(amount, ignoreInvulnerability = false) {
    const player = this.player;
    if (!player || player.dead) return;
    if (!ignoreInvulnerability && player.invulnerable > 0) return;

    const shieldReduction = ignoreInvulnerability ? 0 : this.getShieldDamageReduction();
    if (shieldReduction > 0) {
      amount *= 1 - shieldReduction;
      this.spawnEffect('shieldBlock', player.x, player.y - 20, 46, 0.3, '#d9c6ff');
    }

    player.hp -= amount;
    player.invulnerable = ignoreInvulnerability ? 0 : 0.95;
    player.hitFlash = 0.32;
    this.combo = 0;
    this.comboTimer = 0;
    this.resonanceTimer = 0;
    this.camera.shake = Math.max(this.camera.shake, 9);
    this.spawnDamageNumber(player.x + randomBetween(-5, 5), player.y - 58, -amount, '#ff6f7f', false);
    this.audio.play('hurt');

    // Pulso defensivo: separa a la horda más cercana para evitar que el
    // jugador quede atrapado dentro de un grupo sin posibilidad de huir.
    const enemies = this.pools.enemies;
    for (let i = 0; i < enemies.size; i += 1) {
      const enemy = enemies.items[i];
      if (!enemy.active || enemy.reaper) continue;
      const dx = enemy.x - player.x;
      const dy = enemy.y - player.y;
      const distanceSq = dx * dx + dy * dy;
      if (distanceSq > 130 * 130 || distanceSq < 0.01) continue;
      const distance = Math.sqrt(distanceSq);
      enemy.kx += (dx / distance) * 88;
      enemy.ky += (dy / distance) * 88;
    }

    if (player.hp <= 0) {
      player.hp = 0;
      player.dead = true;
      this.runActive = false;
      this.audio.play('gameover');
      this.spawnEffect('playerDeath', player.x, player.y, 80, 0.9, '#b72b45');
      this.onToast('Has caído', true);
    }
  }

  healPlayer(amount) {
    if (!this.player || this.player.dead) return;
    const before = this.player.hp;
    this.player.hp = clamp(this.player.hp + amount, 0, this.player.maxHp);
    if (this.player.hp > before + 1) {
      this.spawnDamageNumber(this.player.x, this.player.y - 58, Math.round(this.player.hp - before), '#8fe38b', false);
      this.audio.play('heal');
    }
  }

  killEnemy(enemy) {
    const x = enemy.x;
    const y = enemy.y;
    const xp = enemy.xp;
    const wasBoss = enemy.boss;
    const wasMajor = enemy.major;
    const chestDrop = enemy.chestDrop;
    const title = enemy.title;
    const uid = enemy.uid;

    this.kills += 1;
    this.combo += 1;
    this.comboBest = Math.max(this.comboBest, this.combo);
    this.comboTimer = 3.0;
    if (
      this.combo === 10 ||
      this.combo === 25 ||
      this.combo === 50 ||
      (this.combo >= 100 && this.combo % 100 === 0)
    ) {
      if (this.rhythmMode && this.rhythmRun) {
        const beatDuration = 60 / (this.rhythmRun.bpm || 120);
        this.resonanceTimer = beatDuration * 8;
      } else {
        this.resonanceTimer = 3.2;
      }
      this.onCombo({
        combo: this.combo,
        best: this.comboBest,
        rhythmMode: this.rhythmMode,
      });
    }
    this.pools.enemies.release(enemy);
    if (this.activeBoss && this.activeBoss.uid === uid) this.activeBoss = null;

    this.spawnEffect('death', x, y - 12, wasBoss ? 48 : 18, wasBoss ? 0.55 : 0.25, wasBoss ? '#d9b86a' : '#8e5d65');

    if (wasBoss) {
      this.camera.shake = Math.max(this.camera.shake, wasMajor ? 15 : 11);
      const gemPieces = wasMajor ? 10 : 7;
      const gemValue = Math.max(4, Math.round(xp / gemPieces));
      for (let i = 0; i < gemPieces; i += 1) {
        this.spawnGem(x + randomBetween(-54, 54), y + randomBetween(-35, 35), gemValue);
      }
      if (chestDrop) {
        this.spawnPickup('chest', x, y + 2, 1);
        this.audio.play('chest');
        this.onToast(`${title || 'El guardián'} ha caído · cofre disponible`, false);
      } else {
        this.audio.play('boss');
        this.onToast(`${title || 'El guardián'} ha caído`, false);
      }
    } else {
      this.spawnGem(x, y, xp);
      if (Math.random() < 0.025) this.spawnPickup('coin', x, y, Math.round(randomBetween(2, 5)));
    }
  }

  // ------------------------------------------------------------------------
  // Pickups, gemas y experiencia
  // ------------------------------------------------------------------------

  spawnGem(x, y, value) {
    const gems = this.pools.gems;
    const gem = gems.acquire();
    if (!gem) {
      this.gainXp(value);
      return;
    }
    gem.x = x + randomBetween(-4, 4);
    gem.y = y + randomBetween(-2, 2);
    gem.value = Math.max(1, Math.round(value));
    gem.kind = gem.value >= 20 ? 'red' : gem.value >= GEM_GREEN ? 'green' : 'blue';
    gem.bob = Math.random() * TAU;
    gem.attracted = false;
    gem.speed = 0;
    gem.age = 0;
  }

  spawnPickup(type, x, y, amount = 1) {
    const pickups = this.pools.pickups;
    let pickup = pickups.acquire();
    if (!pickup && (type === 'chest' || type === 'weapon')) {
      this.releaseFarthestPickup();
      pickup = pickups.acquire();
    }
    if (!pickup) {
      if (type === 'coin') this.addCoins(amount);
      return null;
    }
    pickup.type = type;
    pickup.x = x + randomBetween(-4, 4);
    pickup.y = y + randomBetween(-2, 2);
    pickup.amount = amount;
    pickup.bob = Math.random() * TAU;
    pickup.age = 0;
    pickup.weaponId = '';
    pickup.icon = '';
    return pickup;
  }

  spawnWeaponPickup(x, y, weaponId) {
    const config = WEAPON_BY_ID[weaponId];
    if (!config) return null;
    const pickup = this.spawnPickup('weapon', x, y, 1);
    if (!pickup) return null;
    pickup.weaponId = weaponId;
    pickup.icon = config.icon;
    return pickup;
  }

  updateWeaponDrops(dt) {
    let activeDrops = 0;
    const pickups = this.pools.pickups;
    for (let i = 0; i < pickups.size; i += 1) {
      const pickup = pickups.items[i];
      if (pickup.active && pickup.type === 'weapon') activeDrops += 1;
    }

    this.weaponDropTimer -= dt;
    if (this.weaponDropTimer > 0) return;
    if (activeDrops >= 1) {
      this.weaponDropTimer = 2.5;
      return;
    }

    const spawned = this.spawnRandomWeaponDrop();
    const baseMin = this.rhythmMode ? 16 : 28;
    const baseMax = this.rhythmMode ? 26 : 42;
    this.weaponDropTimer = spawned ? randomBetween(baseMin, baseMax) : 10;
  }

  spawnRandomWeaponDrop() {
    const owned = this.player.weapons;
    const candidates = [];
    const canAddNew = owned.length < 6;

    for (let i = 0; i < owned.length; i += 1) {
      const weapon = owned[i];
      if (!weapon.evolved && weapon.level < 8) candidates.push(weapon.id);
    }

    if (canAddNew) {
      for (const id in WEAPON_BY_ID) {
        if (!this.getWeapon(id)) candidates.push(id);
      }
    }
    if (candidates.length === 0) return false;

    const id = candidates[Math.floor(Math.random() * candidates.length)];
    const radius = randomBetween(
      Math.min(this.viewW, this.viewH) * 0.26,
      Math.min(this.viewW, this.viewH) * 0.58,
    );
    const angle = Math.random() * TAU;
    return Boolean(this.spawnWeaponPickup(
      this.player.x + Math.cos(angle) * radius,
      this.player.y + Math.sin(angle) * radius,
      id,
    ));
  }

  collectWeaponDrop(weaponId) {
    const config = WEAPON_BY_ID[weaponId];
    if (!config) return;
    const existing = this.getWeapon(weaponId);

    if (existing) {
      if (!existing.evolved && existing.level < 8) {
        existing.level += 1;
        this.recomputeStats();
        this.inventoryVersion += 1;
        this.refreshRhythmWeaponTiming(existing, false);
        this.spawnEffect('weaponGet', this.player.x, this.player.y - 16, 110, 0.9, '#f3d477');
        this.audio.play('levelup');
        this.onToast(`${getWeaponName(existing)} alcanzó Nv. ${existing.level}`, false);
        return;
      }
      this.addCoins(22);
      this.spawnEffect('autoLevel', this.player.x, this.player.y - 12, 72, 0.65, '#d7c07a');
      this.onToast(`${config.name} ya está al máximo · +22 monedas`, false);
      return;
    }

    if (this.player.weapons.length < 6) {
      const added = this.addWeapon(weaponId, false);
      if (added) {
        this.recomputeStats();
        this.refreshRhythmWeaponTiming(added, true);
        this.inventoryVersion += 1;
        this.spawnEffect('weaponGet', this.player.x, this.player.y - 16, 120, 1, '#f5df8c');
        this.audio.play('levelup');
        this.onToast(`Nueva arma: ${config.name}`, false);
      }
      return;
    }

    this.addCoins(28);
    this.spawnEffect('autoLevel', this.player.x, this.player.y - 12, 72, 0.65, '#d7c07a');
    this.onToast(`No hay hueco para ${config.name} · +28 monedas`, false);
  }

  releaseFarthestPickup() {
    const pickups = this.pools.pickups;
    let farthest = null;
    let farthestDistance = -1;
    for (let i = 0; i < pickups.size; i += 1) {
      const pickup = pickups.items[i];
      if (!pickup.active || pickup.type === 'chest') continue;
      const dx = pickup.x - this.player.x;
      const dy = pickup.y - this.player.y;
      const distance = dx * dx + dy * dy;
      if (distance > farthestDistance) {
        farthestDistance = distance;
        farthest = pickup;
      }
    }
    if (farthest) pickups.release(farthest);
  }

  updatePickups(dt) {
    const player = this.player;
    const pickupRange = this.stats.pickupRange;
    const gems = this.pools.gems;

    for (let i = 0; i < gems.size; i += 1) {
      const gem = gems.items[i];
      if (!gem.active) continue;
      gem.age += dt;
      gem.bob += dt * 4;
      const dx = player.x - gem.x;
      const dy = player.y - gem.y;
      const distanceSq = dx * dx + dy * dy;

      if (distanceSq <= pickupRange * pickupRange) gem.attracted = true;

      if (gem.attracted) {
        const distance = Math.sqrt(distanceSq) || 1;
        gem.speed = Math.min(720, gem.speed + dt * 1450);
        gem.x += (dx / distance) * gem.speed * dt;
        gem.y += (dy / distance) * gem.speed * dt;
      }

      if (distanceSq <= 24 * 24) {
        this.gainXp(gem.value);
        this.audio.play('gem');
        gems.release(gem);
      } else if (gem.age > 75 && distanceSq > 2400 * 2400) {
        gems.release(gem);
      }
    }

    const pickups = this.pools.pickups;
    for (let i = 0; i < pickups.size; i += 1) {
      const pickup = pickups.items[i];
      if (!pickup.active) continue;
      pickup.age += dt;
      pickup.bob += dt * 3.4;
      const dx = player.x - pickup.x;
      const dy = player.y - pickup.y;
      const distanceSq = dx * dx + dy * dy;
      const contactRange = pickup.type === 'chest' ? 38 : 27;

      if (pickup.type !== 'chest' && distanceSq < 86 * 86) {
        const distance = Math.sqrt(distanceSq) || 1;
        pickup.x += (dx / distance) * 170 * dt;
        pickup.y += (dy / distance) * 170 * dt;
      }

      if (distanceSq <= contactRange * contactRange) {
        this.collectPickup(pickup);
      } else if (
        pickup.type !== 'chest' &&
        pickup.age > 45 &&
        distanceSq > 1600 * 1600
      ) {
        pickups.release(pickup);
      }
    }
  }

  collectPickup(pickup) {
    const type = pickup.type;
    const amount = pickup.amount;
    const x = pickup.x;
    const y = pickup.y;
    const weaponId = pickup.weaponId;
    this.pools.pickups.release(pickup);

    if (type === 'coin') {
      this.addCoins(amount);
      this.audio.play('coin');
    } else if (type === 'chicken') {
      this.healPlayer(this.player.maxHp * 0.32);
      this.onToast('Pollo asado · +32% vida', false);
    } else if (type === 'magnet') {
      this.forceAttractGems();
      this.audio.play('magnet');
      this.onToast('Imán · todas las gemas vuelan hacia ti', false);
    } else if (type === 'rosary') {
      this.rosaryBlast();
    } else if (type === 'clock') {
      this.freezeTimer = Math.max(this.freezeTimer, 5);
      this.audio.play('freeze');
      this.spawnEffect('freeze', this.player.x, this.player.y, 520, 0.8, '#a9e8ff');
      this.onToast('Reloj · los enemigos se congelan 5 s', false);
    } else if (type === 'chest') {
      this.pendingChest = true;
      this.audio.play('chest');
      this.spawnEffect('chest', x, y - 18, 60, 0.6, '#f3d477');
    } else if (type === 'weapon') {
      this.collectWeaponDrop(weaponId);
    }
  }

  forceAttractGems() {
    const gems = this.pools.gems;
    for (let i = 0; i < gems.size; i += 1) {
      if (gems.items[i].active) gems.items[i].attracted = true;
    }
  }

  rosaryBlast() {
    this.audio.play('rosary');
    this.camera.shake = Math.max(this.camera.shake, 13);
    this.spawnEffect('rosary', this.player.x, this.player.y, Math.hypot(this.viewW, this.viewH) * 0.64, 0.8, '#fff0c6');
    this.onToast('Rosario · la pantalla se purifica', false);

    const radius = Math.hypot(this.viewW, this.viewH) * 0.62;
    const enemies = this.pools.enemies;
    for (let i = 0; i < enemies.size; i += 1) {
      const enemy = enemies.items[i];
      if (!enemy.active) continue;
      const dx = enemy.x - this.player.x;
      const dy = enemy.y - this.player.y;
      if (dx * dx + dy * dy > radius * radius) continue;
      if (enemy.reaper) continue;
      if (enemy.boss) {
        this.damageEnemy(enemy, 280, this.player.x, this.player.y, 0, 0);
      } else {
        this.damageEnemy(enemy, 999999, this.player.x, this.player.y, 0, 0);
      }
    }

    // Rompe antorchas cercanas para mantener el ritmo de botín.
    const props = this.pools.destructibles;
    for (let i = 0; i < props.size; i += 1) {
      const prop = props.items[i];
      if (!prop.active) continue;
      const dx = prop.x - this.player.x;
      const dy = prop.y - this.player.y;
      if (dx * dx + dy * dy < radius * radius * 0.4) this.damageProp(prop, 9999);
    }
  }

  gainXp(amount) {
    const modeMultiplier = this.rhythmMode ? 0.55 : 1;
    this.xp += amount * this.stats.growth * modeMultiplier;
    if (this.xp >= this.xpToNext) this.processLevelUps();
  }

  processLevelUps() {
    let safety = 0;
    while (this.xp >= this.xpToNext && safety < 50) {
      this.xp -= this.xpToNext;
      this.level += 1;
      this.xpToNext = this.getXpRequired(this.level);
      if (this.rhythmMode) {
        this.applyAutoUpgrade();
      } else {
        this.pendingLevelUps += 1;
      }
      safety += 1;
    }
    if (safety >= 50) {
      this.xp = 0;
      this.xpToNext = this.getXpRequired(this.level);
    }
  }

  /**
   * En modo ritmo no se abre ninguna carta. Cada nivel mejora una pieza del
   * build al azar y muestra una animación en el mundo.
   */
  applyAutoUpgrade() {
    const weapons = this.player.weapons;
    const passives = this.player.passives;
    let weaponCandidates = 0;
    for (let i = 0; i < weapons.length; i += 1) {
      const weapon = weapons[i];
      if (!weapon.evolved && weapon.level < 8) weaponCandidates += 1;
    }

    let passiveUpgradeCandidates = 0;
    for (let i = 0; i < passives.length; i += 1) {
      if (passives[i].level < 8) passiveUpgradeCandidates += 1;
    }
    let newPassiveCandidates = 0;
    if (passives.length < 6) {
      for (const id in PASSIVE_BY_ID) {
        if (!this.getPassive(id)) newPassiveCandidates += 1;
      }
    }
    const passiveCandidates = passiveUpgradeCandidates + newPassiveCandidates;

    const upgradeWeapon = weaponCandidates > 0 && (passiveCandidates === 0 || Math.random() < 0.76);
    if (upgradeWeapon) {
      let targetIndex = Math.floor(Math.random() * weaponCandidates);
      for (let i = 0; i < weapons.length; i += 1) {
        const weapon = weapons[i];
        if (weapon.evolved || weapon.level >= 8) continue;
        if (targetIndex === 0) {
          weapon.level += 1;
          this.recomputeStats();
          this.inventoryVersion += 1;
          this.refreshRhythmWeaponTiming(weapon, false);
          const config = WEAPON_BY_ID[weapon.id];
          this.showAutoUpgrade(config?.name || weapon.id, weapon.level);
          return;
        }
        targetIndex -= 1;
      }
    }

    if (passiveCandidates > 0) {
      let targetIndex = Math.floor(Math.random() * passiveCandidates);
      for (let i = 0; i < passives.length; i += 1) {
        const passive = passives[i];
        if (passive.level >= 8) continue;
        if (targetIndex === 0) {
          passive.level += 1;
          this.recomputeStats();
          this.inventoryVersion += 1;
          this.configureRhythmWeapons(false);
          const config = PASSIVE_BY_ID[passive.id];
          this.showAutoUpgrade(config?.name || passive.id, passive.level);
          return;
        }
        targetIndex -= 1;
      }
      if (passives.length < 6) {
        for (const id in PASSIVE_BY_ID) {
          if (this.getPassive(id)) continue;
          if (targetIndex === 0) {
            const added = this.addPassive(id, false);
            if (added) this.configureRhythmWeapons(false);
            const config = PASSIVE_BY_ID[id];
            this.showAutoUpgrade(config?.name || id, added?.level || 1);
            return;
          }
          targetIndex -= 1;
        }
      }
    }

    // Con todo al máximo, el nivel se convierte en recursos.
    this.addCoins(18);
    this.healPlayer(this.player.maxHp * 0.08);
    this.spawnEffect('autoLevel', this.player.x, this.player.y - 12, 70, 0.7, '#f1dc9a');
    this.onToast('Reliquia automática · +18 monedas', false);
  }

  showAutoUpgrade(name, level) {
    this.spawnEffect('autoLevel', this.player.x, this.player.y - 12, 92, 0.85, '#f4da86');
    this.audio.play('levelup');
    this.onToast(`${name} alcanzó Nv. ${level}`, false);
  }

  refreshRhythmWeaponTiming(weapon, resetNext = false) {
    if (!this.rhythmMode || !this.rhythmRun || !weapon?.stats) return;
    const beatDuration = 60 / (this.rhythmRun.bpm || 120);
    const grid = RHYTHM_GRID_BEATS;
    const rawBeats = weapon.stats.cooldown / beatDuration;
    weapon.rhythmIntervalBeats = Math.max(grid, Math.round(rawBeats / grid + 1e-6) * grid);
    weapon.rhythmGrid = grid;
    if (resetNext || weapon.nextFireBeat == null) {
      weapon.nextFireBeat = this.nextRhythmGrid(Math.max(0, this.rhythmBeat || 0), grid);
    }
    if (weapon.stats.orbitSpeed) {
      const orbitSeconds = (Math.PI * 2) / weapon.stats.orbitSpeed;
      const orbitBeats = Math.max(1, Math.round(orbitSeconds / beatDuration));
      weapon.rhythmOrbitSpeed = (Math.PI * 2) / (orbitBeats * beatDuration);
    }
  }

  addCoins(amount) {
    this.coins += Math.max(1, Math.round(amount * this.stats.greed));
  }

  // ------------------------------------------------------------------------
  // Subida de nivel
  // ------------------------------------------------------------------------

  /**
   * Genera 3-4 cartas. Es una ruta de UI pausada, por lo que puede crear
   * arrays y objetos sin afectar al bucle de juego.
   */
  buildLevelUpOptions(count = 4) {
    const options = [];
    const weapons = this.player.weapons;
    const passives = this.player.passives;

    for (let i = 0; i < weapons.length; i += 1) {
      const weapon = weapons[i];
      if (weapon.evolved || weapon.level >= 8) continue;
      const config = WEAPON_BY_ID[weapon.id];
      const currentStats = computeWeaponStats(weapon.id, weapon.level, false, this.stats);
      const nextStats = computeWeaponStats(weapon.id, weapon.level + 1, false, this.stats);
      options.push({
        type: 'weapon-upgrade',
        id: weapon.id,
        name: config.name,
        icon: config.icon,
        description: config.levels[weapon.level]?.label ?? '',
        details: this.describeWeaponDifference(currentStats, nextStats),
        levelText: `Nv. ${weapon.level} → ${weapon.level + 1}`,
        kindLabel: 'Arma',
        isNew: false,
      });
    }

    if (weapons.length < 6) {
      for (const config of Object.values(WEAPON_BY_ID)) {
        if (weapons.some((weapon) => weapon.id === config.id)) continue;
        const baseStats = computeWeaponStats(config.id, 1, false, this.stats);
        options.push({
          type: 'weapon-new',
          id: config.id,
          name: config.name,
          icon: config.icon,
          description: config.description,
          details: [
            `Daño ${Math.round(baseStats.damage)}`,
            `Recarga ${formatOne(baseStats.cooldown)} s`,
            baseStats.amount > 1 ? `Proyectiles ${baseStats.amount}` : '',
          ].filter(Boolean),
          levelText: 'Nueva arma',
          kindLabel: 'Arma',
          isNew: true,
        });
      }
    }

    for (let i = 0; i < passives.length; i += 1) {
      const passive = passives[i];
      if (passive.level >= 8) continue;
      const config = PASSIVE_BY_ID[passive.id];
      if (!config) continue;
      options.push({
        type: 'passive-upgrade',
        id: passive.id,
        name: config.name,
        icon: config.icon,
        description: config.description,
        details: [config.levels[passive.level]],
        levelText: `Nv. ${passive.level} → ${passive.level + 1}`,
        kindLabel: 'Pasiva',
        isNew: false,
      });
    }

    if (passives.length < 6) {
      for (const config of Object.values(PASSIVE_BY_ID)) {
        if (passives.some((passive) => passive.id === config.id)) continue;
        options.push({
          type: 'passive-new',
          id: config.id,
          name: config.name,
          icon: config.icon,
          description: config.description,
          details: [config.levels[0]],
          levelText: 'Nueva pasiva',
          kindLabel: 'Pasiva',
          isNew: true,
        });
      }
    }

    // Baraja Fisher-Yates.
    for (let i = options.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      const temp = options[i];
      options[i] = options[j];
      options[j] = temp;
    }

    const fallbacks = [
      {
        type: 'heal',
        id: 'heal',
        name: 'Pollo asado',
        icon: 'chicken',
        description: 'Recupera un 35% de la vida máxima.',
        details: ['+35% Vida'],
        levelText: 'Consumible',
        kindLabel: 'Alimento',
        isNew: false,
      },
      {
        type: 'coins',
        id: 'coins',
        name: 'Bolsa de oro',
        icon: 'coin',
        description: 'Monedas para tus mejoras permanentes.',
        details: ['+50 Monedas'],
        levelText: 'Consumible',
        kindLabel: 'Tesoro',
        isNew: false,
      },
      {
        type: 'blessing',
        id: 'blessing',
        name: 'Bendición de sangre',
        icon: 'icon_spinach',
        description: 'Un pequeño incremento de daño para esta partida.',
        details: ['+5% Daño'],
        levelText: 'Bendición',
        kindLabel: 'Don',
        isNew: false,
      },
    ];

    let fallbackIndex = 0;
    while (options.length < Math.min(count, 4) && fallbackIndex < fallbacks.length) {
      options.push(fallbacks[fallbackIndex]);
      fallbackIndex += 1;
    }

    return options.slice(0, Math.min(count, 4));
  }

  describeWeaponDifference(current, next) {
    const details = [];
    const damage = Math.round(next.damage - current.damage);
    if (damage !== 0) details.push(`${damage > 0 ? '+' : ''}${damage} Daño`);

    const cooldown = next.cooldown - current.cooldown;
    if (Math.abs(cooldown) > 0.001) {
      details.push(`${cooldown > 0 ? '+' : ''}${formatOne(cooldown)} s Recarga`);
    }

    const amount = Math.round(next.amount - current.amount);
    if (amount !== 0) details.push(`${amount > 0 ? '+' : ''}${amount} Proyectil${Math.abs(amount) === 1 ? '' : 'es'}`);

    if (Math.abs(next.area - current.area) > 0.001) {
      const area = Math.round((next.area / current.area - 1) * 100);
      if (area !== 0) details.push(`${area > 0 ? '+' : ''}${area}% Área`);
    }

    if (Math.abs(next.speed - current.speed) > 0.5) {
      details.push(`+${Math.round(next.speed - current.speed)} Vel. proyectil`);
    }

    if (Math.abs((next.duration ?? 0) - (current.duration ?? 0)) > 0.001) {
      details.push(`+${formatOne((next.duration ?? 0) - (current.duration ?? 0))} s Duración`);
    }

    if (Math.abs((next.orbitSpeed ?? 0) - (current.orbitSpeed ?? 0)) > 0.001) {
      details.push(`+${formatOne((next.orbitSpeed ?? 0) - (current.orbitSpeed ?? 0))} Vel. orbital`);
    }

    if (Math.abs((next.orbitRadius ?? 0) - (current.orbitRadius ?? 0)) > 0.5) {
      details.push(`+${Math.round((next.orbitRadius ?? 0) - (current.orbitRadius ?? 0))} Radio`);
    }

    if (next.pierce !== current.pierce && next.pierce < 90) {
      details.push(`+${next.pierce - current.pierce} Perforación`);
    }

    return details;
  }

  applyLevelUpChoice(option) {
    if (!option) return;
    if (option.type === 'weapon-new') {
      this.addWeapon(option.id);
      this.audio.play('levelup');
    } else if (option.type === 'weapon-upgrade') {
      const weapon = this.getWeapon(option.id);
      if (weapon && weapon.level < 8) {
        weapon.level += 1;
        this.recomputeStats();
        this.inventoryVersion += 1;
        this.audio.play('levelup');
      }
    } else if (option.type === 'passive-new') {
      this.addPassive(option.id);
      this.audio.play('levelup');
    } else if (option.type === 'passive-upgrade') {
      const passive = this.getPassive(option.id);
      if (passive && passive.level < 8) {
        passive.level += 1;
        this.recomputeStats();
        this.inventoryVersion += 1;
        this.audio.play('levelup');
      }
    } else if (option.type === 'heal') {
      this.healPlayer(this.player.maxHp * 0.35);
    } else if (option.type === 'coins') {
      this.addCoins(50);
      this.audio.play('coin');
    } else if (option.type === 'blessing') {
      this.bonusMight += 0.05;
      this.recomputeStats();
      this.audio.play('levelup');
    }

    this.pendingLevelUps = Math.max(0, this.pendingLevelUps - 1);
  }

  // ------------------------------------------------------------------------
  // Cofres y evoluciones
  // ------------------------------------------------------------------------

  claimChest() {
    this.chestCount += 1;
    const coins = Math.round(randomBetween(20, 65) * this.stats.greed);
    this.addCoins(coins);

    let evolved = null;
    const evolvable = [];
    for (let i = 0; i < this.player.weapons.length; i += 1) {
      const weapon = this.player.weapons[i];
      if (canEvolveWeapon(weapon, this.player.passives)) evolvable.push(weapon);
    }

    if (evolvable.length > 0) {
      const weapon = evolvable[Math.floor(Math.random() * evolvable.length)];
      const config = WEAPON_BY_ID[weapon.id];
      evolved = evolveWeapon(weapon, this.stats);
      this.recomputeStats();
      this.inventoryVersion += 1;
      this.audio.play('evolve');
      return {
        type: 'evolution',
        tag: 'Evolución',
        name: evolved?.name ?? config.evolution.name,
        description: evolved?.description ?? config.evolution.description,
        lore: evolved?.lore ?? config.evolution.lore,
        icon: config.evolution.icon,
        coins,
      };
    }

    const candidates = [];
    for (let i = 0; i < this.player.weapons.length; i += 1) {
      const weapon = this.player.weapons[i];
      if (!weapon.evolved && weapon.level < 8) candidates.push(weapon);
    }

    if (candidates.length > 0) {
      const weapon = candidates[Math.floor(Math.random() * candidates.length)];
      weapon.level += 1;
      this.recomputeStats();
      this.inventoryVersion += 1;
      this.audio.play('chest');
      const config = WEAPON_BY_ID[weapon.id];
      return {
        type: 'weapon',
        tag: 'Arma mejorada',
        name: `${getWeaponName(weapon)} · Nv. ${weapon.level}`,
        description: config.levels[weapon.level - 1]?.label ?? 'El poder del arma ha crecido.',
        lore: 'El cofre premia a quien aún respira.',
        icon: getWeaponIcon(weapon),
        coins,
        weaponId: weapon.id,
      };
    }

    this.audio.play('chest');
    return {
      type: 'coins',
      tag: 'Tesoro',
      name: 'Reliquias de la cripta',
      description: 'Todas tus armas están al máximo. El cofre se convierte en oro.',
      lore: 'No hay más poder que extraer. Solo botín.',
      icon: 'coin',
      coins,
    };
  }

  // ------------------------------------------------------------------------
  // Objetos destructibles
  // ------------------------------------------------------------------------

  spawnDestructible(distanceOverride = 0) {
    const prop = this.pools.destructibles.acquire();
    if (!prop) return false;

    const angle = Math.random() * TAU;
    const distance = distanceOverride > 0
      ? distanceOverride
      : randomBetween(Math.min(this.viewW, this.viewH) * 0.42, Math.min(this.viewW, this.viewH) * 0.72);

    prop.uid = this.nextPropUid;
    this.nextPropUid += 1;
    prop.type = Math.random() < 0.58 ? 'torch' : 'candelabra';
    prop.x = this.player.x + Math.cos(angle) * distance;
    prop.y = this.player.y + Math.sin(angle) * distance;
    prop.maxHp = 11 + this.elapsed / 60 * 4.2;
    prop.hp = prop.maxHp;
    prop.radius = prop.type === 'torch' ? 10 : 13;
    prop.flash = 0;
    prop.bob = Math.random() * TAU;
    prop.age = 0;
    return true;
  }

  updateDestructibles(dt) {
    const props = this.pools.destructibles;
    for (let i = 0; i < props.size; i += 1) {
      const prop = props.items[i];
      if (!prop.active) continue;
      prop.age += dt;
      prop.bob += dt * 3;
      if (prop.flash > 0) prop.flash = Math.max(0, prop.flash - dt);
      const dx = prop.x - this.player.x;
      const dy = prop.y - this.player.y;
      if (dx * dx + dy * dy > 1900 * 1900) props.release(prop);
    }

    this.propSpawnTimer -= dt;
    const targetProps = Math.min(24, 10 + Math.floor(this.elapsed / 75));
    if (this.propSpawnTimer <= 0 && props.activeCount < targetProps) {
      this.propSpawnTimer = randomBetween(0.75, 1.4);
      this.spawnDestructible();
    }
  }

  damageProp(prop, amount) {
    if (!prop.active) return;
    prop.hp -= amount;
    prop.flash = 0.1;
    if (prop.hp > 0) return;

    const x = prop.x;
    const y = prop.y;
    this.pools.destructibles.release(prop);
    this.audio.play('break');
    this.spawnEffect('break', x, y - 20, 26, 0.38, '#efb35e');
    this.dropFromDestructible(x, y);
  }

  dropFromDestructible(x, y) {
    const drop = chooseDestructibleDrop(Math.random());
    if (drop.kind === 'coin') {
      this.spawnPickup('coin', x, y, Math.round(randomBetween(drop.min, drop.max)));
    } else if (drop.kind === 'coinBurst') {
      const pieces = 4;
      for (let i = 0; i < pieces; i += 1) {
        this.spawnPickup('coin', x + randomBetween(-28, 28), y + randomBetween(-20, 20), Math.round(randomBetween(3, 8)));
      }
    } else {
      this.spawnPickup(drop.kind, x, y, 1);
    }
  }

  // ------------------------------------------------------------------------
  // Aparición de enemigos, hordas y jefes
  // ------------------------------------------------------------------------

  updateSpawning(dt) {
    if (this.rhythmMode) {
      this.updateRhythmSpawning(dt);
      return;
    }

    const minute = this.elapsed / 60;
    const active = this.pools.enemies.activeCount;
    const cap = this.enemyCap + (this.endgame ? 80 : 0);

    if (active < cap) {
      const rate = 0.8 + minute * 0.44 + (this.endgame ? 3.5 : 0);
      this.spawnAccumulator += dt * rate;
      let spawned = 0;
      while (this.spawnAccumulator >= 1 && spawned < 12 && this.pools.enemies.activeCount < cap) {
        this.spawnAccumulator -= 1;
        this.spawnEnemyAroundPlayer();
        spawned += 1;
      }
      if (this.spawnAccumulator > 4) this.spawnAccumulator = 4;
    } else {
      this.spawnAccumulator = 0;
    }

    this.hordeTimer -= dt;
    if (this.hordeTimer <= 0) {
      this.spawnHorde();
      this.hordeTimer = Math.max(24, 42 - minute * 0.55);
    }

    while (this.bossIndex < this.bossSchedule.length && this.elapsed >= this.bossSchedule[this.bossIndex].time) {
      const bossData = this.bossSchedule[this.bossIndex];
      this.spawnBoss(bossData);
      this.bossIndex += 1;
    }
  }

  updateRhythmSpawning(dt) {
    if (!this.rhythmPlan || this.rhythmTrackComplete) return;
    this.updateAdaptiveDifficulty();
    const waves = this.rhythmPlan.waves;
    if (!waves?.length) return;

    let spawnedWaves = 0;
    while (
      this.rhythmEventIndex < waves.length &&
      waves[this.rhythmEventIndex].time <= this.rhythmTime + 0.035 &&
      spawnedWaves < 4
    ) {
      const wave = waves[this.rhythmEventIndex];
      this.rhythmEventIndex += 1;
      if (this.pools.enemies.activeCount < this.enemyCap) {
        this.spawnRhythmWave(wave);
      }
      spawnedWaves += 1;
    }

    this.updateRhythmTrickle();

    const bossEvents = this.rhythmPlan.bossEvents ?? [];
    while (
      this.rhythmBossIndex < bossEvents.length &&
      bossEvents[this.rhythmBossIndex].time <= this.rhythmTime + 0.035
    ) {
      const bossEvent = bossEvents[this.rhythmBossIndex];
      this.rhythmBossIndex += 1;
      if (this.pools.enemies.activeCount >= this.enemyCap) {
        this.releaseFarthestEnemy();
      }
      this.spawnRhythmBoss(bossEvent);
    }

    void dt;
  }

  spawnRhythmBoss(event) {
    if (!event) return;
    this.spawnBoss({
      type: event.type,
      major: Boolean(event.major),
      title: event.title,
      chest: false,
    });
  }

  /**
   * Relleno de presión entre oleadas. Se ejecuta cada 2 negras y mantiene un
   * número objetivo de enemigos en pantalla según la intensidad musical y el
   * nivel adaptativo.
   */
  updateRhythmTrickle() {
    if (this.rhythmTrackComplete) return;
    const beatFloor = Math.floor(this.rhythmBeat);
    if (beatFloor < 0 || beatFloor === this.rhythmTrickleBeat) return;
    this.rhythmTrickleBeat = beatFloor;
    if (beatFloor % 2 !== 0) return;

    const active = this.pools.enemies.activeCount;
    if (active >= this.enemyCap) return;

    const intensity = this.rhythmCurrentIntensity;
    const adaptiveBonus = Math.max(0, this.adaptiveDifficulty - 1) * 34;
    const ramp = Math.min(1, 0.3 + Math.max(0, this.rhythmTime) / 12 * 0.7);
    let affixTarget = 0;
    for (let i = 0; i < this.rhythmAffixes.length; i += 1) {
      const id = this.rhythmAffixes[i].id;
      if (id === 'swarm') affixTarget += 10;
      else if (id === 'grave') affixTarget -= 6;
      else if (id === 'frenzy') affixTarget += 5;
    }
    const target = Math.min(
      108,
      (13 + intensity * 44 + this.rhythmTrackIndex * 4 + adaptiveBonus) * ramp + affixTarget,
    );
    if (active >= target) return;

    const missing = target - active;
    const count = Math.min(6, Math.max(1, Math.ceil(missing * 0.34)));
    const types = this.rhythmLastTypes?.length ? this.rhythmLastTypes : ['bat', 'zombie'];
    const ring = Math.max(360, Math.min(this.viewW, this.viewH) * 0.5 + 40);

    for (let i = 0; i < count; i += 1) {
      if (this.pools.enemies.activeCount >= this.enemyCap) break;
      const type = types[Math.floor(Math.random() * types.length)];
      const angle = Math.random() * TAU;
      const enemy = this.spawnEnemyAroundPlayer(
        type,
        angle,
        ring + randomBetween(-50, 120),
      );
      if (!enemy) continue;
      this.rhythmEnemiesSpawned += 1;
      if (this.adaptiveDifficulty > 1.2 && Math.random() < 0.06) {
        enemy.elite = true;
        enemy.maxHp = Math.round(enemy.maxHp * 1.6);
        enemy.hp = enemy.maxHp;
        enemy.damage *= 1.18;
        enemy.xp *= 2;
      }
    }
  }

  spawnRhythmWave(wave) {
    if (!wave) return;
    const adaptiveCount = Math.max(
      1,
      Math.min(28, Math.round(wave.count * Math.max(0.78, Math.min(1.65, this.adaptiveDifficulty)))),
    );
    const count = Math.max(1, Math.min(32, Math.round(adaptiveCount * (wave.countMultiplier ?? 1))));
    const types = wave.types?.length ? wave.types : ['bat', 'zombie'];
    this.rhythmCurrentIntensity = Math.max(0.12, Math.min(1, wave.intensity ?? 0.4));
    this.rhythmLastTypes = types;
    const ring = Math.max(330, Math.min(this.viewW, this.viewH) * 0.52 + randomBetween(20, 100));
    const adaptiveEliteChance = Math.max(0, this.adaptiveDifficulty - 1.08) * 0.22;
    const waveEliteChance = wave.eliteChance ?? 0;

    // Los tipos garantizados tienen prioridad para que el bestiario aparezca
    // incluso si la oleada llena el cupo de enemigos.
    const guaranteedTypes = wave.guaranteedTypes ?? [];
    for (let i = 0; i < guaranteedTypes.length; i += 1) {
      if (this.pools.enemies.activeCount >= this.enemyCap) {
        this.releaseFarthestEnemy();
      }
      const type = guaranteedTypes[i];
      if (!ENEMY_TYPES[type]) continue;
      const angle = Math.random() * TAU;
      const enemy = this.spawnEnemyAroundPlayer(type, angle, ring + randomBetween(-60, 120));
      if (!enemy) continue;
      this.rhythmEnemiesSpawned += 1;
      if (wave.speedMultiplier) {
        enemy.speed = Math.min(enemy.speed * wave.speedMultiplier, this.getEnemySpeedCap());
      }
      if (wave.hpMultiplier) {
        enemy.maxHp = Math.round(enemy.maxHp * wave.hpMultiplier);
        enemy.hp = enemy.maxHp;
      }
      if (wave.peak) {
        enemy.xp = Math.max(1, Math.round(enemy.xp * 1.25));
      }
    }

    for (let i = 0; i < count; i += 1) {
      if (this.pools.enemies.activeCount >= this.enemyCap) break;
      const type = types[Math.floor(Math.random() * types.length)];
      const angle = Math.random() * TAU;
      const enemy = this.spawnEnemyAroundPlayer(type, angle, ring + randomBetween(-60, 120));
      if (!enemy) continue;
      this.rhythmEnemiesSpawned += 1;

      if (wave.speedMultiplier) {
        enemy.speed = Math.min(enemy.speed * wave.speedMultiplier, this.getEnemySpeedCap());
      }
      if (wave.hpMultiplier) {
        enemy.maxHp = Math.round(enemy.maxHp * wave.hpMultiplier);
        enemy.hp = enemy.maxHp;
      }

      if ((wave.elite && i === 0) || Math.random() < adaptiveEliteChance + waveEliteChance) {
        enemy.elite = true;
        enemy.maxHp = Math.round(enemy.maxHp * 1.75);
        enemy.hp = enemy.maxHp;
        enemy.damage *= 1.22;
        enemy.xp *= 2;
        enemy.spriteHeight *= 1.12;
        enemy.radius *= 1.08;
      }
      if (wave.peak) {
        enemy.xp = Math.max(1, Math.round(enemy.xp * 1.25));
      }
    }

    if (wave.dropBonus) {
      for (let i = 0; i < wave.dropBonus; i += 1) {
        this.spawnPickup(
          'coin',
          this.player.x + randomBetween(-90, 90),
          this.player.y + randomBetween(-70, 70),
          Math.round(randomBetween(2, 5)),
        );
      }
    }

    if (wave.miniBoss && !this.activeBoss) {
      this.spawnBoss({
        type: 'boneKnight',
        major: false,
        title: 'Custodio del Clímax',
        chest: false,
      });
    }

    this.rhythmWaveCount += 1;
  }

  getSpawnRadius() {
    return Math.max(390, Math.max(this.viewW, this.viewH) * 0.58) + randomBetween(35, 135);
  }

  spawnEnemyAroundPlayer(typeId = null, angleOverride = null, radiusOverride = 0) {
    const minute = this.getDifficultyMinute();
    const type = typeId ?? chooseSpawnType(minute, Math.random());
    const base = ENEMY_TYPES[type];
    if (!base) return null;

    const enemy = this.pools.enemies.acquire();
    if (!enemy) return null;

    const angle = angleOverride ?? Math.random() * TAU;
    const radius = radiusOverride || this.getSpawnRadius();
    const hpCurve = 1 + minute * 0.33 + Math.pow(Math.max(0, minute - 6), 1.22) * 0.035;
    const damageCurve = 1 + minute * 0.06;
    const speedCurve = 1 + Math.min(0.32, minute * 0.007);
    const xpCurve = 1 + minute * 0.018;

    enemy.uid = this.nextEnemyUid;
    this.nextEnemyUid += 1;
    enemy.type = type;
    enemy.title = '';
    enemy.x = this.player.x + Math.cos(angle) * radius;
    enemy.y = this.player.y + Math.sin(angle) * radius;
    enemy.kx = 0;
    enemy.ky = 0;
    const adaptive = this.rhythmMode ? this.adaptiveDifficulty : 1;
    enemy.maxHp = Math.round(base.hp * hpCurve * this.difficulty * adaptive);
    enemy.hp = enemy.maxHp;
    enemy.speed = Math.min(base.speed * speedCurve, this.getEnemySpeedCap());
    enemy.damage = base.damage * damageCurve * (1 + (adaptive - 1) * 0.55);
    enemy.xp = Math.max(1, Math.round(base.xp * xpCurve * (1 + Math.max(0, adaptive - 1) * 0.35)));
    enemy.radius = base.radius;
    enemy.separation = base.separation;
    enemy.spriteHeight = base.spriteHeight;
    enemy.boss = base.boss;
    enemy.miniBoss = base.miniBoss;
    enemy.major = false;
    enemy.reaper = Boolean(base.reaper);
    enemy.invincible = Boolean(base.reaper);
    enemy.chestDrop = false;
    enemy.elite = false;
    enemy.flash = 0;
    enemy.animTime = Math.random() * TAU;
    enemy.attackTimer = randomBetween(1.2, 2.4);
    enemy.color = base.color;
    return enemy;
  }

  spawnHorde() {
    const minute = this.elapsed / 60;
    const count = Math.min(50, Math.round(8 + minute * 1.8));
    const type = minute < 3 ? 'bat' : minute < 8 ? (Math.random() < 0.6 ? 'imp' : 'bat') : 'imp';
    const ringRadius = Math.max(440, Math.max(this.viewW, this.viewH) * 0.56 + 60);
    for (let i = 0; i < count; i += 1) {
      if (this.pools.enemies.activeCount >= this.enemyCap) break;
      const angle = (TAU * i) / count + randomBetween(-0.08, 0.08);
      this.spawnEnemyAroundPlayer(type, angle, ringRadius + randomBetween(-80, 140));
    }
    this.hordeIndex = (this.hordeIndex + 1) % HORDE_MESSAGES.length;
    this.onToast(HORDE_MESSAGES[this.hordeIndex], true);
    this.audio.play('boss');
  }

  initReaperBanish(enemy) {
    const level = Math.max(1, this.player?.level || 1);
    const trackScale = this.rhythmMode ? 1 + this.rhythmTrackIndex * 0.2 : 1;
    enemy.banish = 0;
    enemy.banishMax = Math.max(700, Math.round((700 + level * 140) * trackScale));
    enemy.banishTimer = 0;
    enemy.banished = false;
    enemy.banishCount = 0;
  }

  spawnBoss(data) {
    const base = ENEMY_TYPES[data.type];
    if (!base) return;
    const isReaper = Boolean(base.reaper);
    const enemy = this.pools.enemies.acquire();
    if (!enemy) return;
    const minute = this.elapsed / 60;
    const hpCurve = 1 + minute * 0.33 + Math.pow(Math.max(0, minute - 6), 1.22) * 0.035;
    const damageCurve = 1 + minute * 0.075;
    const angle = Math.random() * TAU;
    const radius = Math.max(340, Math.min(this.viewW, this.viewH) * 0.5 + 90);
    const majorScale = data.major ? 1.42 : 1;

    enemy.uid = this.nextEnemyUid;
    this.nextEnemyUid += 1;
    enemy.type = data.type;
    enemy.title = data.title || base.name;
    enemy.x = this.player.x + Math.cos(angle) * radius;
    enemy.y = this.player.y + Math.sin(angle) * radius;
    enemy.kx = 0;
    enemy.ky = 0;
    enemy.maxHp = Math.round(base.hp * hpCurve * majorScale * this.difficulty);
    enemy.hp = enemy.maxHp;
    enemy.speed = Math.min(
      base.speed * (1 + Math.min(0.22, minute * 0.006)),
      this.getEnemySpeedCap(),
    );
    enemy.damage = base.damage * damageCurve;
    enemy.xp = Math.round(base.xp * (data.major ? 1.6 : 1) * (1 + minute * 0.025));
    enemy.radius = base.radius;
    enemy.separation = base.separation;
    enemy.spriteHeight = base.spriteHeight * (data.major ? 1.1 : 1);
    enemy.boss = true;
    enemy.miniBoss = !isReaper;
    enemy.major = isReaper ? true : Boolean(data.major);
    enemy.reaper = isReaper;
    enemy.invincible = isReaper;
    enemy.chestDrop = data.chest !== false && !isReaper;
    enemy.flash = 0;
    enemy.animTime = 0;
    enemy.attackTimer = 1.4;
    enemy.color = base.color;
    if (isReaper) this.initReaperBanish(enemy);

    this.activeBoss = enemy;
    this.camera.shake = Math.max(this.camera.shake, isReaper ? 22 : 8);
    if (isReaper) {
      this.audio.play('reaper');
      this.onToast('La Muerte ha despertado · llena la barra de Destierro', true);
    } else {
      this.audio.play('boss');
      this.onToast(`¡${enemy.title} ha despertado!`, true);
    }
  }

  // ------------------------------------------------------------------------
  // Fin de partida y Muerte
  // ------------------------------------------------------------------------

  updateEndgame(dt) {
    if (!this.endgame && this.elapsed >= this.duration) {
      this.beginEndgame();
    }

    if (this.endgame && this.reaperSpawned && !this.runWon) {
      this.reaperSurvival -= dt;
      if (this.reaperSurvival <= 0) {
        this.runWon = true;
        this.runActive = false;
        this.audio.play('victory');
        this.onToast('Has burlado a la Muerte', false);
      }
    }
  }

  beginEndgame() {
    this.endgame = true;
    this.reaperSpawned = true;
    this.reaperSurvival = 20;

    let enemy = this.pools.enemies.acquire();
    if (!enemy) {
      // Si el pool estuviera lleno, libera al enemigo más lejano no jefe.
      this.releaseFarthestEnemy();
      enemy = this.pools.enemies.acquire();
    }
    if (!enemy) {
      // Último recurso: la cuenta atrás continúa y la Muerte aparecerá en
      // cuanto se libere un hueco mediante el spawner normal.
      this.onToast('La Muerte no encuentra un cuerpo... todavía', true);
      return;
    }

    const base = ENEMY_TYPES.reaper;
    const angle = Math.random() * TAU;
    enemy.uid = this.nextEnemyUid;
    this.nextEnemyUid += 1;
    enemy.type = 'reaper';
    enemy.title = 'La Muerte';
    enemy.x = this.player.x + Math.cos(angle) * 520;
    enemy.y = this.player.y + Math.sin(angle) * 520;
    enemy.kx = 0;
    enemy.ky = 0;
    enemy.maxHp = base.hp;
    enemy.hp = base.hp;
    enemy.speed = Math.min(
      base.speed + Math.min(8, this.elapsed / 60 * 0.5),
      this.getEnemySpeedCap(),
    );
    enemy.damage = base.damage;
    enemy.xp = 0;
    enemy.radius = base.radius;
    enemy.separation = base.separation;
    enemy.spriteHeight = base.spriteHeight;
    enemy.boss = true;
    enemy.miniBoss = false;
    enemy.major = true;
    enemy.reaper = true;
    enemy.invincible = true;
    enemy.chestDrop = false;
    enemy.flash = 0;
    enemy.animTime = 0;
    enemy.color = base.color;
    this.initReaperBanish(enemy);

    this.activeBoss = enemy;
    this.camera.shake = 22;
    this.audio.play('reaper');
    this.onToast('La Muerte ha despertado · sobrevive 20 s o llena el Destierro', true);
  }

  releaseFarthestEnemy() {
    let farthest = null;
    let farthestDistance = -1;
    const enemies = this.pools.enemies;
    for (let i = 0; i < enemies.size; i += 1) {
      const enemy = enemies.items[i];
      if (!enemy.active || enemy.boss) continue;
      const dx = enemy.x - this.player.x;
      const dy = enemy.y - this.player.y;
      const distance = dx * dx + dy * dy;
      if (distance > farthestDistance) {
        farthestDistance = distance;
        farthest = enemy;
      }
    }
    if (farthest) enemies.release(farthest);
  }

  updateEnemyContact() {
    const enemies = this.pools.enemies;
    for (let i = 0; i < enemies.size; i += 1) {
      const enemy = enemies.items[i];
      if (!enemy.active || enemy.banished) continue;
      const dx = enemy.x - this.player.x;
      const dy = enemy.y - this.player.y;
      const contactRadius = enemy.radius + this.player.radius;
      if (dx * dx + dy * dy > contactRadius * contactRadius) continue;
      if (enemy.reaper) {
        this.damagePlayer(enemy.damage, true);
        return;
      }
      if (this.player.invulnerable > 0) continue;
      this.damagePlayer(enemy.damage, false);
      if (this.player.invulnerable > 0) break;
    }
  }

  // ------------------------------------------------------------------------
  // Números flotantes y efectos
  // ------------------------------------------------------------------------

  spawnDamageNumber(x, y, value, color, big) {
    const number = this.pools.numbers.acquire();
    if (!number) return;
    number.x = x;
    number.y = y;
    number.vx = randomBetween(-13, 13);
    number.vy = big ? -55 : -42;
    number.value = value;
    number.life = big ? 1.0 : 0.7;
    number.maxLife = number.life;
    number.color = color;
    number.big = Boolean(big);
  }

  spawnEffect(kind, x, y, radius, life, color, angle = 0) {
    const effect = this.pools.effects.acquire();
    if (!effect) return;
    effect.kind = kind;
    effect.x = x;
    effect.y = y;
    effect.radius = radius;
    effect.life = life;
    effect.maxLife = life;
    effect.color = color;
    effect.angle = angle;
    effect.dirX = Math.cos(angle);
    effect.dirY = Math.sin(angle);
  }

  updateNumbersAndEffects(dt) {
    const numbers = this.pools.numbers;
    for (let i = 0; i < numbers.size; i += 1) {
      const number = numbers.items[i];
      if (!number.active) continue;
      number.life -= dt;
      if (number.life <= 0) {
        numbers.release(number);
        continue;
      }
      number.x += number.vx * dt;
      number.y += number.vy * dt;
      number.vy += 48 * dt;
      number.vx *= 0.97;
    }

    const effects = this.pools.effects;
    for (let i = 0; i < effects.size; i += 1) {
      const effect = effects.items[i];
      if (!effect.active) continue;
      effect.life -= dt;
      if (effect.life <= 0) effects.release(effect);
    }
  }

  // ------------------------------------------------------------------------
  // Cámara y resumen
  // ------------------------------------------------------------------------

  updateCamera(dt) {
    const shake = this.camera.shake;
    this.camera.x = this.player.x + (Math.random() * 2 - 1) * shake;
    this.camera.y = this.player.y + (Math.random() * 2 - 1) * shake;
    if (dt > 1) {
      this.camera.x = this.player.x;
      this.camera.y = this.player.y;
    }
  }

  getActiveBoss() {
    if (this.activeBoss && this.activeBoss.active) return this.activeBoss;
    return null;
  }

  getWeaponIconForHud(weapon) {
    return getWeaponIcon(weapon);
  }

  /**
   * Cierra la pista actual sin destruir la build del jugador. Recoge las gemas
   * pendientes para que el XP no se pierda y limpia la arena para la siguiente
   * canción.
   */
  finishRhythmTrack() {
    if (!this.rhythmMode || this.rhythmTrackComplete) return;
    this.rhythmTrackComplete = true;

    // Limpia el combate antes de recoger el XP final, para que las
    // animaciones de auto-mejora que se generen al recogerlo sí se vean.
    this.pools.enemies.releaseAll();
    this.pools.projectiles.releaseAll();
    this.pools.numbers.releaseAll();
    this.pools.effects.releaseAll();
    this.grid.clear();
    this.activeBoss = null;
    this.freezeTimer = 0;
    this.combo = 0;
    this.comboTimer = 0;
    this.resonanceTimer = 0;

    const gems = this.pools.gems;
    for (let i = 0; i < gems.size; i += 1) {
      const gem = gems.items[i];
      if (gem.active) {
        this.gainXp(gem.value);
        gems.release(gem);
      }
    }

    const pickups = this.pools.pickups;
    for (let i = 0; i < pickups.size; i += 1) {
      const pickup = pickups.items[i];
      if (!pickup.active) continue;
      if (pickup.type === 'coin') this.addCoins(pickup.amount);
      pickups.release(pickup);
    }

    this.rhythmTime = this.rhythmDuration;
  }

  /**
   * Prepara la siguiente pista manteniendo armas, pasivas, nivel y monedas.
   */
  beginRhythmTrack(run) {
    if (!run) return;
    this.rhythmRun = run;
    this.rhythmMode = true;
    this.rhythmTrackIndex = run.index;
    this.rhythmTrackCount = run.trackCount;
    this.rhythmTrackName = run.title;
    this.rhythmDuration = run.durationSeconds;
    this.rhythmTime = 0;
    this.rhythmPlan = run.currentPlan;
    this.rhythmAffixes = this.rhythmPlan?.affixes ?? [];
    this.rhythmChestMultiplier = this.rhythmPlan?.chestMultiplier ?? 1;
    this.rhythmHybrid = Boolean(run.hybrid);
    this.rhythmMoveFactor = 1;
    this.rhythmStepBeat = -1;
    this.rhythmEventIndex = 0;
    this.rhythmBossIndex = 0;
    this.rhythmTrackComplete = false;
    this.rhythmWaveCount = 0;
    this.rhythmEnemiesSpawned = 0;
    this.rhythmTrickleBeat = -1;
    this.rhythmCurrentIntensity = 0.4;
    this.rhythmLastTypes = ['bat', 'zombie'];
    this.rhythmBeat = 0;
    this.rhythmBeatPhase = 0;
    this.rhythmPulse = 0;
    this.rhythmBar = 0;
    this.activeBoss = null;
    this.pendingChest = false;
    this.player.invulnerable = Math.max(this.player.invulnerable, 1.2);
    this.player.hitFlash = 0;
    this.weaponDropTimer = Math.min(this.weaponDropTimer || 4, 4);
    this.configureRhythmWeapons();
  }

  getSummary(victory = false) {
    return {
      victory,
      mode: this.rhythmMode ? 'rhythm' : 'survival',
      character: this.character,
      duration: this.duration,
      survived: Math.min(this.elapsed, this.duration + 20),
      kills: this.kills,
      coins: this.coins,
      level: this.level,
      chests: this.chestCount,
      weapons: this.player?.weapons.length ?? 0,
      passives: this.player?.passives.length ?? 0,
      comboBest: this.comboBest,
      trackCount: this.rhythmTrackCount,
      trackIndex: this.rhythmTrackIndex + 1,
      trackName: this.rhythmTrackName,
    };
  }
}
