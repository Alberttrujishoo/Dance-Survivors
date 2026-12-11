/**
 * Analizador musical offline para el modo ritmo.
 *
 * Recibe canales PCM decodificados y devuelve una línea temporal con:
 * - BPM estimado y rejilla de beats.
 * - Compases con energía y bandas (graves/medios/agudos).
 * - Secciones aproximadas y picos de intensidad.
 *
 * Se ejecuta en un Web Worker para no bloquear la pantalla de preparación.
 */

const TAU = Math.PI * 2;
const TARGET_RATE = 22050;
const FFT_SIZE = 1024;
const HOP_SIZE = 512;

function createFFT(size) {
  const levels = Math.round(Math.log2(size));
  const reverse = new Uint32Array(size);
  for (let i = 0; i < size; i += 1) {
    let value = i;
    let reversed = 0;
    for (let j = 0; j < levels; j += 1) {
      reversed = (reversed << 1) | (value & 1);
      value >>= 1;
    }
    reverse[i] = reversed;
  }

  const cosTable = new Float32Array(size / 2);
  const sinTable = new Float32Array(size / 2);
  for (let i = 0; i < size / 2; i += 1) {
    const angle = (-TAU * i) / size;
    cosTable[i] = Math.cos(angle);
    sinTable[i] = Math.sin(angle);
  }

  return function transform(real, imag) {
    for (let i = 0; i < size; i += 1) {
      const j = reverse[i];
      if (j > i) {
        let temp = real[i];
        real[i] = real[j];
        real[j] = temp;
        temp = imag[i];
        imag[i] = imag[j];
        imag[j] = temp;
      }
    }

    for (let blockSize = 2; blockSize <= size; blockSize *= 2) {
      const half = blockSize / 2;
      const tableStep = size / blockSize;
      for (let start = 0; start < size; start += blockSize) {
        for (let offset = 0; offset < half; offset += 1) {
          const tableIndex = offset * tableStep;
          const cos = cosTable[tableIndex];
          const sin = sinTable[tableIndex];
          const evenIndex = start + offset;
          const oddIndex = evenIndex + half;
          const oddReal = real[oddIndex];
          const oddImag = imag[oddIndex];
          const termReal = oddReal * cos - oddImag * sin;
          const termImag = oddReal * sin + oddImag * cos;
          real[oddIndex] = real[evenIndex] - termReal;
          imag[oddIndex] = imag[evenIndex] - termImag;
          real[evenIndex] += termReal;
          imag[evenIndex] += termImag;
        }
      }
    }
  };
}

function downmix(channels, sampleRate) {
  const sourceLength = channels[0]?.length ?? 0;
  const factor = Math.max(1, Math.round(sampleRate / TARGET_RATE));
  const outputRate = sampleRate / factor;
  const outputLength = Math.floor(sourceLength / factor);
  const mono = new Float32Array(outputLength);
  const channelCount = Math.max(1, channels.length);

  for (let i = 0; i < outputLength; i += 1) {
    let sum = 0;
    const base = i * factor;
    for (let j = 0; j < factor; j += 1) {
      const sampleIndex = base + j;
      for (let c = 0; c < channelCount; c += 1) {
        sum += channels[c][sampleIndex] || 0;
      }
    }
    mono[i] = sum / (factor * channelCount);
  }

  return { mono, sampleRate: outputRate };
}

function percentile(values, ratio) {
  if (!values.length) return 0;
  const copy = Array.from(values);
  copy.sort((a, b) => a - b);
  const index = Math.max(0, Math.min(copy.length - 1, Math.floor((copy.length - 1) * ratio)));
  return copy[index];
}

function normalize(values, highRatio = 0.96, floor = 0.000001) {
  const ceiling = Math.max(floor, percentile(values, highRatio));
  const result = new Float32Array(values.length);
  for (let i = 0; i < values.length; i += 1) {
    result[i] = Math.max(0, Math.min(1, values[i] / ceiling));
  }
  return result;
}

function averageRange(values, startIndex, endIndex) {
  if (endIndex <= startIndex) return 0;
  let sum = 0;
  for (let i = startIndex; i < endIndex; i += 1) sum += values[i] || 0;
  return sum / (endIndex - startIndex);
}

/**
 * Refina un BPM y una fase aproximados usando los picos de onset reales.
 * Ajusta por mínimos cuadrados ponderados la recta tiempo = fase + n·periodo.
 * Esto convierte una estimación tipo 150,75 BPM en el pulso real de la pista.
 */
function refineBeatGrid(onsetNorm, totalFrames, frameRate, roughBpm, roughPhase, latency = 0) {
  let bpm = roughBpm;
  let phase = roughPhase;

  for (let iteration = 0; iteration < 3; iteration += 1) {
    const period = 60 / bpm;
    let sumW = 0;
    let sumN = 0;
    let sumT = 0;
    let sumNN = 0;
    let sumNT = 0;
    let peaks = 0;

    for (let i = 1; i < totalFrames - 1; i += 1) {
      const left = onsetNorm[i - 1];
      const center = onsetNorm[i];
      const right = onsetNorm[i + 1];
      if (center < 0.2 || center < left || center < right) continue;

      const denominator = left - 2 * center + right;
      let delta = 0;
      if (Math.abs(denominator) > 1e-8) {
        delta = (0.5 * (left - right)) / denominator;
        delta = Math.max(-1, Math.min(1, delta));
      }
      const time = (i + delta) / frameRate + latency;
      const beat = Math.round((time - phase) / period);
      if (beat < 0) continue;
      const residual = time - (phase + beat * period);
      if (Math.abs(residual) > period * 0.2) continue;

      const weight = center * center;
      sumW += weight;
      sumN += weight * beat;
      sumT += weight * time;
      sumNN += weight * beat * beat;
      sumNT += weight * beat * time;
      peaks += 1;
    }

    if (peaks < 6) break;
    const regressionDenominator = sumW * sumNN - sumN * sumN;
    if (Math.abs(regressionDenominator) < 1e-9) break;

    const slope = (sumW * sumNT - sumN * sumT) / regressionDenominator;
    if (!Number.isFinite(slope) || slope <= 0) break;
    const candidateBpm = 60 / slope;
    if (candidateBpm < bpm * 0.9 || candidateBpm > bpm * 1.1) break;

    const intercept = (sumT - slope * sumN) / sumW;
    if (!Number.isFinite(intercept)) break;
    bpm = candidateBpm;
    phase = intercept;
  }

  const period = 60 / bpm;
  if (!Number.isFinite(phase)) phase = 0;
  while (phase < 0) phase += period;
  return { bpm, phase };
}

function analyze(data) {
  const { channels, sampleRate, duration } = data;
  const bpmHint = Number(data.bpmHint) || 0;
  const { mono, sampleRate: rate } = downmix(channels, sampleRate);
  const totalFrames = Math.max(1, Math.floor((mono.length - FFT_SIZE) / HOP_SIZE) + 1);
  const frameRate = rate / HOP_SIZE;
  const fft = createFFT(FFT_SIZE);
  const real = new Float32Array(FFT_SIZE);
  const imag = new Float32Array(FFT_SIZE);
  const window = new Float32Array(FFT_SIZE);
  for (let i = 0; i < FFT_SIZE; i += 1) {
    window[i] = 0.5 - 0.5 * Math.cos((TAU * i) / (FFT_SIZE - 1));
  }

  const energy = new Float32Array(totalFrames);
  const flux = new Float32Array(totalFrames);
  const bass = new Float32Array(totalFrames);
  const lowMid = new Float32Array(totalFrames);
  const mid = new Float32Array(totalFrames);
  const high = new Float32Array(totalFrames);
  const air = new Float32Array(totalFrames);
  const bandCount = FFT_SIZE / 2;
  const previousMagnitude = new Float32Array(bandCount);
  const magnitude = new Float32Array(bandCount);

  const binHz = rate / FFT_SIZE;
  const ranges = {
    bass: [Math.floor(24 / binHz), Math.ceil(150 / binHz)],
    lowMid: [Math.ceil(150 / binHz), Math.ceil(420 / binHz)],
    mid: [Math.ceil(420 / binHz), Math.ceil(2200 / binHz)],
    high: [Math.ceil(2200 / binHz), Math.ceil(7200 / binHz)],
    air: [Math.ceil(7200 / binHz), Math.min(bandCount - 1, Math.ceil(13000 / binHz))],
  };

  for (let frame = 0; frame < totalFrames; frame += 1) {
    const offset = frame * HOP_SIZE;
    let rms = 0;
    for (let i = 0; i < FFT_SIZE; i += 1) {
      const sample = mono[offset + i] || 0;
      const windowed = sample * window[i];
      real[i] = windowed;
      imag[i] = 0;
      rms += windowed * windowed;
    }
    fft(real, imag);

    let fluxSum = 0;
    for (let bin = 0; bin < bandCount; bin += 1) {
      const value = Math.hypot(real[bin], imag[bin]);
      magnitude[bin] = value;
      const positive = value - previousMagnitude[bin];
      if (positive > 0) fluxSum += positive;
      previousMagnitude[bin] = value;
    }

    const bandValue = (range) => {
      const start = range[0];
      const end = Math.max(start + 1, range[1]);
      let sum = 0;
      for (let bin = start; bin < end; bin += 1) sum += magnitude[bin];
      return sum / (end - start);
    };

    energy[frame] = Math.sqrt(rms / FFT_SIZE);
    flux[frame] = fluxSum / bandCount;
    bass[frame] = bandValue(ranges.bass);
    lowMid[frame] = bandValue(ranges.lowMid);
    mid[frame] = bandValue(ranges.mid);
    high[frame] = bandValue(ranges.high);
    air[frame] = bandValue(ranges.air);

    if ((frame & 63) === 0) {
      self.postMessage({
        type: 'progress',
        progress: 0.1 + (frame / totalFrames) * 0.52,
        stage: 'Analizando espectro y energía',
      });
    }
  }

  const energyNorm = normalize(energy);
  const fluxNorm = normalize(flux);
  const bassNorm = normalize(bass);
  const lowMidNorm = normalize(lowMid);
  const midNorm = normalize(mid);
  const highNorm = normalize(high);
  const airNorm = normalize(air);

  // Envolvente de onsets: ataques espectrales + incrementos de energía.
  const onset = new Float32Array(totalFrames);
  for (let i = 0; i < totalFrames; i += 1) {
    const energyRise = i > 0 ? Math.max(0, energyNorm[i] - energyNorm[i - 1]) : 0;
    onset[i] = Math.min(1, fluxNorm[i] * 0.72 + energyRise * 0.5);
  }
  const onsetNorm = normalize(onset, 0.98, 0.00001);

  // Envolvente específica para el pulso: prioriza graves y low-mid, donde
  // suelen vivir el bombo y la percusión que marcan el BPM.
  const beatOnset = new Float32Array(totalFrames);
  for (let i = 0; i < totalFrames; i += 1) {
    const previousBass = i > 0 ? bassNorm[i - 1] : 0;
    const previousLowMid = i > 0 ? lowMidNorm[i - 1] : 0;
    const bassRise = Math.max(0, bassNorm[i] - previousBass);
    const lowMidRise = Math.max(0, lowMidNorm[i] - previousLowMid);
    beatOnset[i] = Math.min(1, bassRise * 1.45 + lowMidRise * 0.45 + onsetNorm[i] * 0.32);
  }
  const beatOnsetNorm = normalize(beatOnset, 0.98, 0.00001);

  self.postMessage({ type: 'progress', progress: 0.66, stage: 'Detectando tempo y beats' });

  const minBpm = 68;
  const maxBpm = 194;
  const minLag = Math.max(4, Math.floor((60 / maxBpm) * frameRate));
  const maxLag = Math.min(totalFrames - 2, Math.ceil((60 / minBpm) * frameRate));
  let bestLag = minLag;
  let bestScore = -Infinity;
  const correlations = new Float32Array(maxLag + 2);

  for (let lag = minLag; lag <= maxLag; lag += 1) {
    let sum = 0;
    let count = 0;
    for (let i = 0; i < totalFrames - lag; i += 1) {
      sum += beatOnsetNorm[i] * beatOnsetNorm[i + lag];
      count += 1;
    }
    const score = count > 0 ? sum / count : 0;
    correlations[lag] = score;
    if (score > bestScore) {
      bestScore = score;
      bestLag = lag;
    }
  }

  let refinedLag = bestLag;
  if (bestLag > minLag && bestLag < maxLag) {
    const y0 = correlations[bestLag - 1] || 0;
    const y1 = correlations[bestLag] || 0;
    const y2 = correlations[bestLag + 1] || 0;
    const denominator = y0 - 2 * y1 + y2;
    if (Math.abs(denominator) > 1e-9) {
      const delta = (0.5 * (y0 - y2)) / denominator;
      refinedLag += Math.max(-0.5, Math.min(0.5, delta));
    }
  }

  let bpm = (60 * frameRate) / refinedLag;
  if (!Number.isFinite(bpm) || bpm < 60 || bpm > 220) bpm = 120;
  // Evita tempos absurdamente altos por detección de subdivisiones.
  while (bpm > 190) bpm /= 2;
  while (bpm < 68) bpm *= 2;

  // Las demos generadas conocen su BPM exacto; úsalo como referencia para
  // evitar pequeñas desviaciones de la autocorrelación.
  if (bpmHint >= 60 && bpmHint <= 200) bpm = bpmHint;

  const periodFrames = (60 / bpm) * frameRate;
  let bestPhase = 0;
  let bestPhaseScore = -Infinity;
  const phaseSteps = Math.max(1, Math.round(periodFrames));
  for (let phase = 0; phase < phaseSteps; phase += 1) {
    let score = 0;
    let count = 0;
    for (let index = phase; index < totalFrames; index += periodFrames) {
      const nearest = Math.round(index);
      score += beatOnsetNorm[nearest] || 0;
      count += 1;
    }
    const normalizedScore = count > 0 ? score / count : 0;
    if (normalizedScore > bestPhaseScore) {
      bestPhaseScore = normalizedScore;
      bestPhase = phase;
    }
  }

  const confidence = Math.max(
    0,
    Math.min(1, (bestScore / (bestPhaseScore || 1)) * 0.55 + bestScore * 3.5),
  );
  let beatOffset = bestPhase / frameRate;
  if (!Number.isFinite(beatOffset)) beatOffset = 0;

  // Segunda pasada de precisión sobre los onsets reales. Corrige el error de
  // cuantización de la autocorrelación y fija el BPM con el pulso de la pista.
  // Se compensa también el centro de la ventana FFT para que la fase no vaya
  // adelantada respecto al ataque audible.
  const frameLatency = FFT_SIZE / (2 * rate);
  const refined = refineBeatGrid(
    beatOnsetNorm,
    totalFrames,
    frameRate,
    bpm,
    beatOffset,
    frameLatency,
  );
  bpm = refined.bpm;
  beatOffset = refined.phase;
  const beatPeriod = 60 / bpm;

  const beatTimes = [];
  let beatTime = beatOffset;
  while (beatTime < duration - 0.02) {
    if (beatTime >= 0) beatTimes.push(Number(beatTime.toFixed(5)));
    beatTime += beatPeriod;
  }
  if (beatTimes.length === 0) {
    for (let t = 0; t < duration; t += 0.5) beatTimes.push(t);
  }

  self.postMessage({ type: 'progress', progress: 0.78, stage: 'Construyendo compases y oleadas' });

  const bars = [];
  for (let beatIndex = 0; beatIndex < beatTimes.length; beatIndex += 4) {
    const start = beatTimes[beatIndex];
    const end = beatIndex + 4 < beatTimes.length ? beatTimes[beatIndex + 4] : duration;
    if (end - start < 0.08) continue;
    const startFrame = Math.max(0, Math.floor(start * frameRate));
    const endFrame = Math.min(totalFrames, Math.max(startFrame + 1, Math.ceil(end * frameRate)));

    let onsetHits = 0;
    for (let f = startFrame; f < endFrame; f += 1) {
      if (onsetNorm[f] > 0.48) onsetHits += 1;
    }
    const onsetDensity = Math.min(1, onsetHits / Math.max(1, endFrame - startFrame) * 4.2);

    bars.push({
      index: bars.length,
      start,
      end,
      duration: end - start,
      energy: averageRange(energyNorm, startFrame, endFrame),
      flux: averageRange(fluxNorm, startFrame, endFrame),
      bass: averageRange(bassNorm, startFrame, endFrame),
      lowMid: averageRange(lowMidNorm, startFrame, endFrame),
      mid: averageRange(midNorm, startFrame, endFrame),
      high: averageRange(highNorm, startFrame, endFrame),
      air: averageRange(airNorm, startFrame, endFrame),
      onset: onsetDensity,
    });
  }

  // Curva de intensidad normalizada y suavizada dentro de la propia canción.
  const rawIntensity = bars.map((bar) =>
    Math.min(1, bar.energy * 0.48 + bar.onset * 0.28 + bar.high * 0.12 + bar.mid * 0.12),
  );
  const lowPercentile = percentile(rawIntensity, 0.08);
  const highPercentile = Math.max(lowPercentile + 0.001, percentile(rawIntensity, 0.94));
  for (let i = 0; i < bars.length; i += 1) {
    const normalized = Math.max(0, Math.min(1, (rawIntensity[i] - lowPercentile) / (highPercentile - lowPercentile)));
    const previous = i > 0 ? rawIntensity[i - 1] : normalized;
    const next = i + 1 < rawIntensity.length ? rawIntensity[i + 1] : normalized;
    const smoothed = (previous + normalized * 2 + next) / 4;
    bars[i].intensity = Number(Math.max(0.08, Math.min(1, smoothed)).toFixed(4));
  }

  if (bars.length === 0) {
    bars.push({
      index: 0,
      start: 0,
      end: duration,
      duration,
      energy: 0.5,
      flux: 0.3,
      bass: 0.4,
      lowMid: 0.4,
      mid: 0.4,
      high: 0.4,
      air: 0.3,
      onset: 0.4,
      intensity: 0.45,
    });
  }

  // Secciones: agrupación sencilla a partir de la energía y la posición.
  const sections = [];
  let current = null;
  for (let i = 0; i < bars.length; i += 1) {
    const bar = bars[i];
    let kind = 'build';
    if (bar.start < duration * 0.1) kind = 'intro';
    else if (bar.start > duration * 0.88) kind = 'outro';
    else if (bar.intensity < 0.3) kind = 'break';
    else if (bar.intensity > 0.74) kind = 'peak';
    if (!current || current.kind !== kind) {
      if (current) current.end = bar.start;
      current = { kind, start: bar.start, end: duration, bars: 0 };
      sections.push(current);
    }
    current.bars += 1;
  }
  if (current) current.end = duration;

  // Picos separados para futuras élites o eventos visuales.
  const peaks = [];
  for (let i = 1; i < bars.length - 1; i += 1) {
    if (bars[i].intensity < 0.56) continue;
    if (bars[i].intensity < bars[i - 1].intensity || bars[i].intensity < bars[i + 1].intensity) continue;
    const previousPeak = peaks[peaks.length - 1];
    if (previousPeak && bars[i].start - previousPeak.time < beatPeriod * 8) continue;
    peaks.push({
      time: bars[i].start,
      bar: bars[i].index,
      intensity: bars[i].intensity,
    });
  }
  peaks.sort((a, b) => b.intensity - a.intensity);
  peaks.splice(5);

  self.postMessage({ type: 'progress', progress: 0.96, stage: 'Generando dificultad musical' });

  return {
    duration,
    bpm: Number(bpm.toFixed(2)),
    confidence: Number(confidence.toFixed(3)),
    beatPeriod: Number(beatPeriod.toFixed(5)),
    offset: Number(beatOffset.toFixed(5)),
    beatTimes,
    bars,
    sections,
    peaks: peaks.sort((a, b) => a.time - b.time),
    frameRate: Number(frameRate.toFixed(3)),
    analysisRate: Number(rate.toFixed(1)),
  };
}

self.onmessage = function (event) {
  const data = event.data;
  if (!data || data.type !== 'analyze') return;
  try {
    const analysis = analyze(data);
    self.postMessage({ type: 'result', analysis });
  } catch (error) {
    self.postMessage({
      type: 'error',
      message: error?.message || String(error),
    });
  }
};
