/**
 * Mejoras permanentes compradas con monedas entre partidas.
 * Se guardan en localStorage a través de src/engine/storage.js.
 */
export const POWERUPS = [
  {
    id: 'might',
    name: 'Fuerza',
    icon: '⚔',
    description: 'Aumenta el daño de todas las armas.',
    maxLevel: 5,
    valuePerLevel: 0.06,
    format: (level) => `+${Math.round(level * 6)}% Daño`,
    baseCost: 30,
    costGrowth: 1.9,
  },
  {
    id: 'moveSpeed',
    name: 'Velocidad',
    icon: '»',
    description: 'Piernas más ligeras para esquivar la horda.',
    maxLevel: 5,
    valuePerLevel: 0.04,
    format: (level) => `+${Math.round(level * 4)}% Movimiento`,
    baseCost: 30,
    costGrowth: 1.9,
  },
  {
    id: 'maxHp',
    name: 'Vitalidad',
    icon: '♥',
    description: 'Un corazón más resistente al filo de la noche.',
    maxLevel: 5,
    valuePerLevel: 15,
    format: (level) => `+${level * 15} Vida máxima`,
    baseCost: 35,
    costGrowth: 1.9,
  },
  {
    id: 'magnet',
    name: 'Imán',
    icon: '∩',
    description: 'Atrae gemas de experiencia desde más lejos.',
    maxLevel: 5,
    valuePerLevel: 0.15,
    format: (level) => `+${Math.round(level * 15)}% Radio`,
    baseCost: 25,
    costGrowth: 1.85,
  },
  {
    id: 'greed',
    name: 'Codicia',
    icon: '◉',
    description: 'Cada moneda brilla y vale un poco más.',
    maxLevel: 5,
    valuePerLevel: 0.12,
    format: (level) => `+${Math.round(level * 12)}% Monedas`,
    baseCost: 25,
    costGrowth: 1.85,
  },
];

export const POWERUP_BY_ID = Object.fromEntries(POWERUPS.map((item) => [item.id, item]));

/** Coste de la siguiente mejora. Devuelve 0 si ya está al máximo. */
export function getPowerupCost(config, currentLevel) {
  if (!config || currentLevel >= config.maxLevel) return 0;
  return Math.round((config.baseCost * Math.pow(config.costGrowth, currentLevel)) / 5) * 5;
}
