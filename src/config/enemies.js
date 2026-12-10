/**
 * Catálogo de enemigos, tablas de aparición y escalado por minuto.
 *
 * Los enemigos se empaquetan en un pool fijo. Estas plantillas describen
 * valores base; el motor aplica la escala temporal y el multiplicador de
 * dificultad al crear cada instancia.
 */

export const ENEMY_TYPES = {
  bat: {
    id: 'bat',
    name: 'Murciélago',
    spritePath: 'assets/sprites/enemies/bat.png',
    hp: 8,
    speed: 94,
    damage: 5,
    xp: 2,
    radius: 10,
    spriteHeight: 34,
    separation: 1.1,
    color: '#a44a63',
    boss: false,
    miniBoss: false,
  },
  zombie: {
    id: 'zombie',
    name: 'Siervo podrido',
    spritePath: 'assets/sprites/enemies/zombie.png',
    hp: 16,
    speed: 53,
    damage: 7,
    xp: 2,
    radius: 12,
    spriteHeight: 46,
    separation: 1,
    color: '#6f8a53',
    boss: false,
    miniBoss: false,
  },
  skeleton: {
    id: 'skeleton',
    name: 'Esqueleto',
    spritePath: 'assets/sprites/enemies/skeleton.png',
    hp: 28,
    speed: 61,
    damage: 9,
    xp: 3,
    radius: 12,
    spriteHeight: 47,
    separation: 1,
    color: '#c8c0a2',
    boss: false,
    miniBoss: false,
  },
  imp: {
    id: 'imp',
    name: 'Diablillo',
    spritePath: 'assets/sprites/enemies/imp.png',
    hp: 10,
    speed: 130,
    damage: 6,
    xp: 2,
    radius: 9,
    spriteHeight: 32,
    separation: 1.25,
    color: '#c45c3e',
    boss: false,
    miniBoss: false,
  },
  wraith: {
    id: 'wraith',
    name: 'Espectro',
    spritePath: 'assets/sprites/enemies/wraith.png',
    hp: 36,
    speed: 86,
    damage: 11,
    xp: 4,
    radius: 14,
    spriteHeight: 48,
    separation: 0.85,
    color: '#8099c9',
    boss: false,
    miniBoss: false,
  },
  brute: {
    id: 'brute',
    name: 'Bruto de la cripta',
    spritePath: 'assets/sprites/enemies/brute.png',
    hp: 96,
    speed: 40,
    damage: 16,
    xp: 8,
    radius: 18,
    spriteHeight: 58,
    separation: 1.6,
    color: '#8e443f',
    boss: false,
    miniBoss: false,
  },
  boneKnight: {
    id: 'boneKnight',
    name: 'Caballero de Hueso',
    spritePath: 'assets/sprites/enemies/boneknight.png',
    hp: 420,
    speed: 39,
    damage: 19,
    xp: 40,
    radius: 23,
    spriteHeight: 72,
    separation: 2.2,
    color: '#b59b65',
    boss: true,
    miniBoss: true,
  },
  necromancer: {
    id: 'necromancer',
    name: 'Necromante de la Cripta',
    spritePath: 'assets/sprites/enemies/necromancer.png',
    hp: 880,
    speed: 46,
    damage: 23,
    xp: 90,
    radius: 27,
    spriteHeight: 84,
    separation: 2.4,
    color: '#7f6bb2',
    boss: true,
    miniBoss: true,
  },
  reaper: {
    id: 'reaper',
    name: 'La Muerte',
    spritePath: 'assets/sprites/enemies/reaper.png',
    hp: 9999999,
    speed: 96,
    damage: 9999,
    xp: 0,
    radius: 34,
    spriteHeight: 118,
    separation: 4,
    color: '#b8213c',
    boss: true,
    miniBoss: false,
    reaper: true,
  },
};

/**
 * Tabla de aparición: se usa la última entrada cuyo `minute` sea menor o
 * igual al minuto actual. Los pesos no necesitan sumar 100.
 */
export const SPAWN_TIERS = [
  {
    minute: 0,
    types: [['bat', 62], ['zombie', 38]],
  },
  {
    minute: 2,
    types: [['bat', 38], ['zombie', 34], ['imp', 20], ['skeleton', 8]],
  },
  {
    minute: 5,
    types: [['bat', 28], ['zombie', 27], ['imp', 20], ['skeleton', 18], ['wraith', 7]],
  },
  {
    minute: 8,
    types: [['bat', 20], ['zombie', 22], ['imp', 22], ['skeleton', 20], ['wraith', 12], ['brute', 4]],
  },
  {
    minute: 12,
    types: [['bat', 16], ['zombie', 18], ['imp', 20], ['skeleton', 22], ['wraith', 15], ['brute', 9]],
  },
  {
    minute: 18,
    types: [['bat', 10], ['zombie', 15], ['imp', 20], ['skeleton', 24], ['wraith', 18], ['brute', 13]],
  },
  {
    minute: 24,
    types: [['imp', 20], ['skeleton', 26], ['wraith', 22], ['brute', 22], ['zombie', 10]],
  },
];

/** Nombres alternos de jefes para dar variedad a cada aparición. */
export const BOSS_TITLES = [
  'Caballero de la Cripta',
  'Necromante sin Nombre',
  'Verdugo de la Capilla',
  'Señor de los Gusanos',
  'Custodio del Relicario',
  'Ángel Caído',
  'El que Vela los Ataúdes',
];

export const HORDE_MESSAGES = [
  'La horda despierta',
  'Algo se arrastra entre las tumbas',
  'Las campanas tocan a muerto',
  'Un enjambre cubre la luna',
  'La cripta ha abierto sus puertas',
];

/**
 * Estadísticas escaladas por minuto.
 * `difficulty` aumenta con la duración elegida (15 min = 1.0, 30 min = 1.08).
 */
export function getScaledEnemyStats(typeId, minute, difficulty = 1) {
  const base = ENEMY_TYPES[typeId];
  if (!base) return null;

  const hpCurve = 1 + minute * 0.33 + Math.pow(Math.max(0, minute - 6), 1.22) * 0.035;
  const damageCurve = 1 + minute * 0.075;
  const speedCurve = 1 + Math.min(0.32, minute * 0.007);
  const xpCurve = 1 + minute * 0.018;

  return {
    maxHp: Math.round(base.hp * hpCurve * difficulty),
    speed: base.speed * speedCurve,
    damage: base.damage * damageCurve,
    xp: Math.max(1, Math.round(base.xp * xpCurve)),
    radius: base.radius,
    spriteHeight: base.spriteHeight,
    separation: base.separation,
    boss: base.boss,
    miniBoss: base.miniBoss,
    reaper: Boolean(base.reaper),
    color: base.color,
    name: base.name,
  };
}

/** Devuelve la tabla de pesos activa para el minuto indicado. */
export function getSpawnTier(minute) {
  let selected = SPAWN_TIERS[0];
  for (let i = 0; i < SPAWN_TIERS.length; i += 1) {
    if (minute >= SPAWN_TIERS[i].minute) selected = SPAWN_TIERS[i];
    else break;
  }
  return selected;
}

/** Elige un tipo de enemigo normal según la tabla y un número aleatorio [0,1). */
export function chooseSpawnType(minute, randomValue) {
  const tier = getSpawnTier(minute);
  let total = 0;
  for (let i = 0; i < tier.types.length; i += 1) total += tier.types[i][1];

  let cursor = randomValue * total;
  for (let i = 0; i < tier.types.length; i += 1) {
    cursor -= tier.types[i][1];
    if (cursor <= 0) return tier.types[i][0];
  }
  return tier.types[0][0];
}

/**
 * Calendario de jefes: uno cada dos minutos a partir del minuto 2.
 * Cada jefe suelta un cofre. El tipo de jefe rota y escala con el tiempo.
 */
export function buildBossSchedule(durationSeconds) {
  const bosses = [];
  let index = 0;
  for (let time = 120; time < durationSeconds - 10; time += 120) {
    const minute = time / 60;
    const major = minute % 5 === 0;
    bosses.push({
      time,
      type: major ? 'necromancer' : 'boneKnight',
      major,
      title: BOSS_TITLES[index % BOSS_TITLES.length],
      chest: true,
    });
    index += 1;
  }
  return bosses;
}

/** Pesos de botín de objetos destructibles. */
export const DESTRUCTIBLE_DROPS = [
  { kind: 'coin', weight: 44, min: 4, max: 12 },
  { kind: 'chicken', weight: 12 },
  { kind: 'magnet', weight: 10 },
  { kind: 'rosary', weight: 12 },
  { kind: 'clock', weight: 12 },
  { kind: 'coinBurst', weight: 10, min: 18, max: 34 },
];

/** Elige un botín de la tabla. */
export function chooseDestructibleDrop(randomValue) {
  let total = 0;
  for (let i = 0; i < DESTRUCTIBLE_DROPS.length; i += 1) total += DESTRUCTIBLE_DROPS[i].weight;
  let cursor = randomValue * total;
  for (let i = 0; i < DESTRUCTIBLE_DROPS.length; i += 1) {
    cursor -= DESTRUCTIBLE_DROPS[i].weight;
    if (cursor <= 0) return DESTRUCTIBLE_DROPS[i];
  }
  return DESTRUCTIBLE_DROPS[0];
}
