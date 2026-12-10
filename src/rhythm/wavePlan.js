/**
 * Convierte el análisis musical en una partida: compases, oleadas, tipos de
 * enemigo y dificultad. No usa charts manuales.
 */

export const RHYTHM_DIFFICULTIES = [
  {
    id: 'calm',
    name: 'Paseo',
    multiplier: 0.82,
    description: 'Menos enemigos y daño. Ideal para probar el setlist.',
  },
  {
    id: 'normal',
    name: 'Pesadilla',
    multiplier: 1,
    description: 'La experiencia recomendada. La música dicta el peligro.',
  },
  {
    id: 'chaos',
    name: 'Caos',
    multiplier: 1.28,
    description: 'Más enemigos, más élites y escalado más agresivo.',
  },
];

export function getRhythmDifficulty(id) {
  return RHYTHM_DIFFICULTIES.find((item) => item.id === id) ?? RHYTHM_DIFFICULTIES[1];
}

/**
 * Afijos musicales: modificadores de pista detectados a partir del análisis.
 * No son aleatorios; describen cómo suena la canción.
 */
export const RHYTHM_AFFIXES = [
  {
    id: 'grave',
    name: 'Grave',
    glyph: '♰',
    description: 'La pista vive en los graves: más brutos y élites, menos enjambre.',
  },
  {
    id: 'swarm',
    name: 'Enjambre',
    glyph: '✦',
    description: 'Predominan agudos y aire: más murciélagos, diablillos y velocidad.',
  },
  {
    id: 'frenzy',
    name: 'Frenesí',
    glyph: '⚡',
    description: 'Densidad de onsets alta: oleadas más frecuentes, botín extra y más élites.',
  },
  {
    id: 'crescendo',
    name: 'Crescendo',
    glyph: '☀',
    description: 'El clímax llega al final: oleada final reforzada, mini-jefe y cofre doble.',
  },
];

/**
 * Tipos normales que deben aparecer sí o sí en una pista de 4 minutos.
 * El porcentaje indica el primer punto de la canción donde se fuerza su aparición.
 */
export const RHYTHM_BESTIARY_UNLOCKS = [
  { type: 'imp', at: 0.08 },
  { type: 'skeleton', at: 0.16 },
  { type: 'wraith', at: 0.24 },
  { type: 'brute', at: 0.32 },
];

/**
 * Jefes de pista. La Muerte se reserva para el 80% de la canción, de modo que
 * siempre queda al menos el último 20% (más del 15% exigido) para el combate final.
 */
export const RHYTHM_BOSS_SCHEDULE = [
  {
    at: 0.35,
    type: 'boneKnight',
    title: 'Caballero del Compás',
    major: false,
    minDuration: 60,
  },
  {
    at: 0.60,
    type: 'necromancer',
    title: 'Necromante del Clímax',
    major: true,
    minDuration: 60,
  },
  {
    at: 0.80,
    type: 'reaper',
    title: 'La Muerte',
    major: true,
    minDuration: 0,
  },
];

function mean(values) {
  if (!values.length) return 0;
  let total = 0;
  for (let i = 0; i < values.length; i += 1) total += values[i];
  return total / values.length;
}

function detectAffixes(analysis, bars) {
  const avgBass = mean(bars.map((bar) => bar.bass ?? 0));
  const avgHigh = mean(bars.map((bar) => bar.high ?? 0));
  const avgAir = mean(bars.map((bar) => bar.air ?? 0));
  const avgOnset = mean(bars.map((bar) => bar.onset ?? 0));
  const duration = analysis.duration || 0;
  const peaks = analysis.peaks ?? [];
  const hasClimax = peaks.some(
    (peak) => peak.time >= duration * 0.7 && peak.intensity >= 0.62,
  );
  const bassDominant = avgBass > 0.24 && avgBass > avgHigh * 1.12;
  const trebleDominant =
    (avgHigh > 0.34 || avgAir > 0.3) &&
    avgHigh + avgAir * 0.45 > avgBass * 1.18;
  const dense = avgOnset > 0.4;

  const affixes = [];
  if (hasClimax) affixes.push(RHYTHM_AFFIXES[3]);
  if (dense) affixes.push(RHYTHM_AFFIXES[2]);
  if (bassDominant) affixes.push(RHYTHM_AFFIXES[0]);
  else if (trebleDominant) affixes.push(RHYTHM_AFFIXES[1]);

  return affixes.slice(0, 2);
}

function clamp(value, min, max) {
  return value < min ? min : value > max ? max : value;
}

function pickTypes(bar, trackIndex) {
  const types = ['bat', 'zombie'];
  const stage = Math.max(0, trackIndex);
  const highLead = bar.high > bar.mid * 1.06 || bar.air > 0.58;
  const midLead = bar.mid > bar.bass * 1.04;
  const bassLead = bar.bass > bar.mid * 1.08;

  if (highLead || bar.onset > 0.55) types.push('imp', 'bat');
  if (midLead || stage >= 1) types.push('skeleton');
  if (stage >= 1 && bar.high > 0.5) types.push('wraith');
  if (bassLead && stage >= 1) types.push('zombie');
  if (bassLead && bar.intensity > 0.64 && stage >= 2) types.push('brute');
  if (stage >= 3 && bar.intensity > 0.58) types.push(bar.bass > bar.high ? 'brute' : 'wraith');

  return types;
}

function isNearPeak(analysis, time) {
  for (let i = 0; i < analysis.peaks.length; i += 1) {
    if (Math.abs(analysis.peaks[i].time - time) <= 2.2) return true;
  }
  return false;
}

/**
 * Genera una secuencia de oleadas sincronizadas con compases.
 * @param {object} analysis resultado de analysisWorker
 * @param {object} options {difficulty, trackIndex, isFinal}
 */
export function buildRhythmPlan(analysis, options = {}) {
  const difficulty = options.difficulty ?? 1;
  const trackIndex = options.trackIndex ?? 0;
  const isFinal = Boolean(options.isFinal);
  const bars = analysis.bars?.length ? analysis.bars : createFallbackAnalysis(analysis.duration).bars;
  const affixes = detectAffixes(analysis, bars);
  const affixIds = new Set(affixes.map((affix) => affix.id));
  const hasGrave = affixIds.has('grave');
  const hasSwarm = affixIds.has('swarm');
  const hasFrenzy = affixIds.has('frenzy');
  const hasCrescendo = affixIds.has('crescendo');
  let waves = [];
  const introTime = Math.min(2.8, Math.max(1.2, analysis.duration * 0.06));
  let nextWaveBar = 0;
  let lastWaveTime = -999;

  for (let index = 0; index < bars.length; index += 1) {
    const bar = bars[index];
    if (bar.start < introTime) continue;
    if (index < nextWaveBar) continue;
    if (bar.start > analysis.duration - 0.5) break;

    const intensity = clamp(bar.intensity ?? 0.4, 0.08, 1);
    const stageBoost = Math.min(4.2, trackIndex * 0.5);
    const baseCount = 2.6 + intensity * 12 + stageBoost;
    let count = Math.round(clamp(baseCount * difficulty, 4, 24));
    if (hasSwarm) count = Math.round(count * 1.16);
    if (hasGrave) count = Math.round(count * 0.94);
    if (hasFrenzy) count = Math.round(count * 1.08);
    if (hasCrescendo && bar.start > analysis.duration * 0.78) {
      count = Math.round(count * 1.3);
    }
    count = Math.round(clamp(count, 4, 30));

    let intervalBars = intensity > 0.72 ? 1 : intensity > 0.42 ? 2 : 3;
    if (hasFrenzy) intervalBars = Math.max(1, intervalBars - 1);

    const peak = isNearPeak(analysis, bar.start);
    const elite = intensity > 0.78 && (trackIndex >= 1 || bar.start > analysis.duration * 0.55);
    const eliteChance = (hasGrave ? 0.1 : 0) + (hasFrenzy ? 0.05 : 0);
    let types = pickTypes(bar, trackIndex);
    if (hasGrave) types = [...types, 'brute', 'skeleton'];
    if (hasSwarm) types = [...types, 'bat', 'imp', 'bat'];
    if (hasFrenzy) types = [...types, 'imp'];
    const wave = {
      time: Number(bar.start.toFixed(3)),
      bar: bar.index,
      intensity: Number(intensity.toFixed(3)),
      count,
      types,
      elite,
      eliteChance,
      dropBonus: hasFrenzy ? 1 : 0,
      speedMultiplier: hasSwarm ? 1.08 : 1,
      hpMultiplier: hasGrave ? 1.08 : 1,
      peak,
      intervalBars,
      climax: hasCrescendo && bar.start > analysis.duration * 0.78,
      isFinal: isFinal && bar.start > analysis.duration * 0.82,
    };

    // Una sección muy intensa puede añadir una pequeña oleada de refuerzo.
    waves.push(wave);
    if (peak && intensity > 0.82) {
      waves.push({
        ...wave,
        time: Number((bar.start + Math.min(1.2, (bar.end - bar.start) * 0.55)).toFixed(3)),
        count: Math.max(2, Math.round(count * 0.45)),
        elite: false,
        peak: false,
        refuerzo: true,
      });
    }

    lastWaveTime = bar.start;
    nextWaveBar = index + intervalBars;
  }

  // El final de la canción siempre tiene una despedida rítmica, pero no una
  // oleada imposible si la canción termina en un breakdown.
  if (waves.length === 0) {
    waves.push({
      time: Math.min(2.5, analysis.duration * 0.2),
      bar: 0,
      intensity: 0.4,
      count: 4,
      types: ['bat', 'zombie'],
      elite: false,
      eliteChance: 0,
      dropBonus: 0,
      speedMultiplier: 1,
      hpMultiplier: 1,
      peak: false,
      intervalBars: 4,
    });
  }

  // Oleadas de hito: cada 10% de la canción genera una oleada un 60% más grande.
  const milestoneWaves = [];
  for (let step = 1; step <= 9; step += 1) {
    const targetTime = analysis.duration * (step / 10);
    if (targetTime < introTime || targetTime > analysis.duration - 0.5) continue;

    let nearest = null;
    let nearestDistance = Infinity;
    for (let i = 0; i < waves.length; i += 1) {
      if (waves[i].refuerzo) continue;
      const distance = Math.abs(waves[i].time - targetTime);
      if (distance < nearestDistance) {
        nearestDistance = distance;
        nearest = waves[i];
      }
    }

    const baseCount = nearest?.count ?? 8;
    milestoneWaves.push({
      ...(nearest || {}),
      time: Number(targetTime.toFixed(3)),
      bar: nearest?.bar ?? 0,
      intensity: nearest?.intensity ?? 0.4,
      count: Math.max(4, Math.round(baseCount * 1.6)),
      types: nearest?.types?.length ? nearest.types : ['bat', 'zombie'],
      elite: false,
      eliteChance: (nearest?.eliteChance ?? 0) + 0.05,
      dropBonus: nearest?.dropBonus ?? 0,
      speedMultiplier: nearest?.speedMultiplier ?? 1,
      hpMultiplier: nearest?.hpMultiplier ?? 1,
      peak: false,
      intervalBars: nearest?.intervalBars ?? 2,
      milestone: true,
      refuerzo: false,
      isFinal: false,
    });
  }

  if (milestoneWaves.length > 0) {
    const filtered = waves.filter(
      (wave) => wave.refuerzo || !milestoneWaves.some((milestone) => Math.abs(milestone.time - wave.time) < 0.9),
    );
    waves = filtered.concat(milestoneWaves).sort((a, b) => a.time - b.time);
    lastWaveTime = waves[waves.length - 1]?.time ?? lastWaveTime;
  }

  // Garantiza que los seis tipos normales aparezcan en una pista de 4 minutos.
  for (let i = 0; i < RHYTHM_BESTIARY_UNLOCKS.length; i += 1) {
    const unlock = RHYTHM_BESTIARY_UNLOCKS[i];
    const targetTime = analysis.duration * unlock.at;
    let candidate = waves.find((wave) => !wave.refuerzo && wave.time >= targetTime);
    if (!candidate) {
      for (let j = waves.length - 1; j >= 0; j -= 1) {
        if (!waves[j].refuerzo) {
          candidate = waves[j];
          break;
        }
      }
    }
    if (!candidate) continue;
    if (!candidate.guaranteedTypes) candidate.guaranteedTypes = [];
    if (!candidate.guaranteedTypes.includes(unlock.type)) {
      candidate.guaranteedTypes.push(unlock.type);
    }
  }

  // Jefes de pista: caballero, necromante y La Muerte al 80%.
  const bossEvents = [];
  for (let i = 0; i < RHYTHM_BOSS_SCHEDULE.length; i += 1) {
    const boss = RHYTHM_BOSS_SCHEDULE[i];
    if (analysis.duration < boss.minDuration) continue;
    bossEvents.push({
      time: Number((analysis.duration * boss.at).toFixed(3)),
      type: boss.type,
      title: boss.title,
      major: Boolean(boss.major),
      chest: false,
    });
  }

  if (hasCrescendo) {
    let climaxIndex = -1;
    for (let i = waves.length - 1; i >= 0; i -= 1) {
      if (waves[i].refuerzo) continue;
      if (climaxIndex < 0) climaxIndex = i;
      if (waves[i].intensity >= 0.4) {
        climaxIndex = i;
        break;
      }
    }
    if (climaxIndex >= 0) {
      waves[climaxIndex].miniBoss = true;
      waves[climaxIndex].climax = true;
    }
  }

  return {
    duration: analysis.duration,
    bpm: analysis.bpm,
    difficulty,
    trackIndex,
    waves,
    affixes,
    chestMultiplier: hasCrescendo ? 2 : 1,
    bossEvents,
    milestones: waves
      .filter((wave) => wave.milestone)
      .map((wave) => ({ time: wave.time, count: wave.count })),
    sections: analysis.sections ?? [],
    peaks: analysis.peaks ?? [],
    lastWaveTime,
    isFinal,
  };
}

/**
 * Análisis de emergencia para que el modo ritmo siga funcionando si el
 * worker falla o el navegador no puede analizar el archivo.
 */
export function createFallbackAnalysis(duration, bpm = 120) {
  const safeDuration = Math.max(8, Number(duration) || 90);
  const beatPeriod = 60 / Math.max(60, bpm);
  const beatTimes = [];
  for (let t = 0; t < safeDuration; t += beatPeriod) beatTimes.push(Number(t.toFixed(4)));

  const barCount = Math.max(2, Math.ceil(safeDuration / (beatPeriod * 4)));
  const bars = [];
  for (let index = 0; index < barCount; index += 1) {
    const start = index * beatPeriod * 4;
    const end = Math.min(safeDuration, start + beatPeriod * 4);
    const intensity = 0.28 + 0.5 * (0.5 + 0.5 * Math.sin((index / Math.max(1, barCount - 1)) * Math.PI));
    bars.push({
      index,
      start,
      end,
      duration: end - start,
      intensity,
      energy: intensity,
      flux: intensity * 0.6,
      bass: 0.55,
      lowMid: 0.5,
      mid: 0.48,
      high: 0.42,
      air: 0.3,
      onset: intensity * 0.65,
    });
  }

  return {
    duration: safeDuration,
    bpm,
    confidence: 0,
    beatPeriod,
    offset: 0,
    beatTimes,
    bars,
    sections: [{ kind: 'build', start: 0, end: safeDuration, bars: barCount }],
    peaks: [{ time: safeDuration * 0.68, bar: Math.floor(barCount * 0.68), intensity: 0.8 }],
    fallback: true,
  };
}
