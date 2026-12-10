/**
 * Persistencia ligera en localStorage.
 * Toda lectura está saneada y protegida por si el navegador bloquea storage
 * (modo privado, iframe, cuotas agotadas...).
 */
import { POWERUPS } from '../config/powerups.js';

const STORAGE_KEY = 'yomvi_survivors_meta_v1';

export const DEFAULT_META = {
  coins: 0,
  upgrades: {
    might: 0,
    moveSpeed: 0,
    maxHp: 0,
    magnet: 0,
    greed: 0,
  },
  muted: false,
  duration: 15,
  runs: 0,
  bestTime: 0,
};

function toSafeInt(value, fallback = 0, min = 0, max = 99999999) {
  const number = Number(value);
  if (!Number.isFinite(number)) return fallback;
  return Math.max(min, Math.min(max, Math.floor(number)));
}

export function loadMeta() {
  const meta = {
    ...DEFAULT_META,
    upgrades: { ...DEFAULT_META.upgrades },
  };

  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return meta;
    const parsed = JSON.parse(raw);

    meta.coins = toSafeInt(parsed.coins, 0, 0, 999999999);
    meta.muted = Boolean(parsed.muted);
    meta.duration = parsed.duration === 30 ? 30 : 15;
    meta.runs = toSafeInt(parsed.runs, 0, 0, 999999);
    meta.bestTime = toSafeInt(parsed.bestTime, 0, 0, 86400);

    for (const powerup of POWERUPS) {
      meta.upgrades[powerup.id] = toSafeInt(parsed.upgrades?.[powerup.id], 0, 0, powerup.maxLevel);
    }
  } catch {
    // Storage bloqueado o JSON corrupto: se usa el perfil por defecto.
  }

  return meta;
}

export function saveMeta(meta) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(meta));
    return true;
  } catch {
    return false;
  }
}

export function getTotalUpgradeLevels(meta) {
  let total = 0;
  for (const powerup of POWERUPS) {
    total += meta.upgrades[powerup.id] ?? 0;
  }
  return total;
}

export function getMaxUpgradeLevels() {
  return POWERUPS.reduce((total, powerup) => total + powerup.maxLevel, 0);
}
