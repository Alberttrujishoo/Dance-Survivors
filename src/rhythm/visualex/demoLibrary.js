/* ============================================================
   Dance Survivors — biblioteca de demos originales
   Genera pistas deep house, trance y eurodance en el navegador.
   Cada pista se sintetiza como WAV mono de ~3 minutos y se cachea.
   ============================================================ */
(function () {
  "use strict";

  const V = (window.VisualEX = window.VisualEX || {});
  const TAU = Math.PI * 2;
  const SAMPLE_RATE = 22050;
  const cache = new Map();

  const TRACKS = [
    {
      id: "midnightDeep",
      title: "MIDNIGHT DEEP",
      genre: "Deep House",
      bpm: 122,
      duration: 180,
      root: 45,
      style: "deep",
      seed: 0x1a2b3c4d,
      chords: [
        [0, 3, 7, 10],
        [-4, 0, 3, 7],
        [-7, -3, 0, 3],
        [-5, -1, 2, 5],
      ],
    },
    {
      id: "velvetBasement",
      title: "VELVET BASEMENT",
      genre: "Deep House",
      bpm: 124,
      duration: 185,
      root: 43,
      style: "deep",
      seed: 0x51a7c3e9,
      chords: [
        [0, 3, 7, 10],
        [-2, 2, 5, 9],
        [-5, -1, 2, 5],
        [-7, -3, 0, 3],
      ],
    },
    {
      id: "neonAscension",
      title: "NEON ASCENSION",
      genre: "Trance",
      bpm: 138,
      duration: 190,
      root: 45,
      style: "trance",
      seed: 0x7f4a1c2d,
      chords: [
        [0, 3, 7, 10],
        [-4, 0, 3, 7],
        [-7, -3, 0, 3],
        [-5, -1, 2, 5],
      ],
    },
    {
      id: "euphoriaCircuit",
      title: "EUPHORIA CIRCUIT",
      genre: "Trance",
      bpm: 140,
      duration: 180,
      root: 48,
      style: "trance",
      seed: 0x2c9e6b41,
      chords: [
        [0, 4, 7, 11],
        [-3, 0, 4, 7],
        [-5, -1, 2, 7],
        [-7, -3, 0, 5],
      ],
    },
    {
      id: "euroHearts",
      title: "EURO HEARTS",
      genre: "Eurodance",
      bpm: 132,
      duration: 185,
      root: 50,
      style: "euro",
      seed: 0x6d3b8f21,
      chords: [
        [0, 4, 7, 11],
        [-2, 2, 5, 9],
        [-4, 0, 3, 7],
        [-5, -1, 2, 7],
      ],
    },
  ];

  function midiToHz(note) {
    return 440 * Math.pow(2, (note - 69) / 12);
  }

  function fract(value) {
    return value - Math.floor(value);
  }

  function mod(value, divisor) {
    return ((value % divisor) + divisor) % divisor;
  }

  function smoothstep(edge0, edge1, value) {
    const t = Math.max(0, Math.min(1, (value - edge0) / (edge1 - edge0)));
    return t * t * (3 - 2 * t);
  }

  function encodeWav(pcm, sampleRate) {
    const buffer = new ArrayBuffer(44 + pcm.length * 2);
    const view = new DataView(buffer);
    const write = (offset, text) => {
      for (let i = 0; i < text.length; i += 1) view.setUint8(offset + i, text.charCodeAt(i));
    };
    write(0, "RIFF");
    view.setUint32(4, 36 + pcm.length * 2, true);
    write(8, "WAVE");
    write(12, "fmt ");
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true);
    view.setUint16(22, 1, true);
    view.setUint32(24, sampleRate, true);
    view.setUint32(28, sampleRate * 2, true);
    view.setUint16(32, 2, true);
    view.setUint16(34, 16, true);
    write(36, "data");
    view.setUint32(40, pcm.length * 2, true);
    new Int16Array(buffer, 44, pcm.length).set(pcm);
    return buffer;
  }

  function generatePcm(track) {
    const total = Math.ceil(track.duration * SAMPLE_RATE);
    const pcm = new Int16Array(total);
    const beatDur = 60 / track.bpm;
    const totalBeats = track.duration / beatDur;
    const isDeep = track.style === "deep";
    const isTrance = track.style === "trance";
    const isEuro = track.style === "euro";
    const mainStart = isDeep ? 8 : 12;
    const outroStart = totalBeats - 12;
    const breakdownStart = isTrance ? 24 : 28;
    const breakdownLength = 8;
    const leadPattern = [0, 4, 7, 4, 2, 5, 9, 5, 7, 11, 9, 7, 4, 2, 0, 2];

    const chords = track.chords.map((offsets) => {
      const rootMidi = track.root + offsets[0];
      return {
        root: midiToHz(rootMidi - 12),
        sub: midiToHz(rootMidi - 24),
        pad: offsets.map((offset) => midiToHz(track.root + offset + 12)),
        arp: offsets.map((offset) => midiToHz(track.root + offset + 24)),
        lead: offsets.map((offset) => midiToHz(track.root + offset + 12)),
      };
    });

    let noiseState = track.seed >>> 0;
    function noise() {
      noiseState = (Math.imul(noiseState, 1664525) + 1013904223) >>> 0;
      return (noiseState / 4294967296) * 2 - 1;
    }

    for (let i = 0; i < total; i += 1) {
      const t = i / SAMPLE_RATE;
      const beat = (t - 0.05) / beatDur;
      const beatPhase = fract(beat);
      const beatInBar = mod(Math.floor(beat), 4);
      const bar = Math.floor(beat / 4);
      const barPhase = fract(beat / 4);
      const chord = chords[mod(Math.floor(bar / 2), chords.length)];
      const inIntro = beat < mainStart;
      const inOutro = beat >= outroStart;
      const inMain = beat >= mainStart && beat < outroStart;
      const inBreakdown =
        inMain &&
        bar % 32 >= breakdownStart &&
        bar % 32 < breakdownStart + breakdownLength;
      const masterFade = Math.min(1, t / 1.4) * Math.min(1, (track.duration - t) / 2.4);

      let v = 0;
      let kickEnv = 0;
      const padGain = inIntro || inOutro
        ? 0.052
        : inBreakdown
          ? 0.062
          : isDeep ? 0.028 : 0.034;
      const padEnv = Math.pow(Math.sin(Math.PI * barPhase), isDeep ? 0.8 : 0.58);
      for (let p = 0; p < chord.pad.length; p += 1) {
        const detune = 1 + (p - 1) * (isTrance ? 0.0028 : 0.0016);
        v += Math.sin(TAU * chord.pad[p] * detune * t + p * 0.8) * padGain * padEnv;
      }

      // Supersaw layer for trance.
      if (isTrance && (inMain || inIntro)) {
        const sawGain = inBreakdown ? 0.03 : 0.018;
        for (let p = 0; p < chord.pad.length; p += 1) {
          const hz = chord.pad[p];
          v += Math.sin(TAU * hz * t) * sawGain;
          v += Math.sin(TAU * hz * 2.01 * t) * sawGain * 0.32;
          v += Math.sin(TAU * hz * 0.5 * t) * sawGain * 0.22;
        }
      }

      // Sub root.
      v += Math.sin(TAU * chord.sub * t) * (inMain ? 0.044 : 0.028);

      // Kick. Four on the floor through almost the whole track.
      if (beat >= 4 && beat < outroStart + 0.2 && (!inBreakdown || bar % 32 < breakdownStart + 2)) {
        const local = beatPhase * beatDur;
        const amp = inIntro ? 0.28 : inMain ? 0.62 : 0.4;
        kickEnv = Math.exp(-local * 18);
        v += Math.sin(TAU * 49 * local) * kickEnv * amp;
        v += Math.sin(TAU * 145 * local) * Math.exp(-local * 58) * amp * 0.13;
        if (beatPhase < 0.06) v += noise() * Math.exp(-local * 95) * amp * 0.05;
      }
      const duck = 1 - kickEnv * (isDeep ? 0.32 : 0.42);

      // Bass patterns.
      if (inMain && !inBreakdown) {
        const stepPos = beat * (isDeep ? 2 : 4);
        const stepPhase = fract(stepPos);
        const stepIndex = Math.floor(stepPos);
        let gate = Math.min(1, stepPhase / 0.045) * Math.exp(-stepPhase * (isDeep ? 3.4 : 4.8));
        if (isDeep && stepIndex % 2 === 0) gate *= 0.18;
        const octave = isEuro && stepIndex % 4 === 2 ? 2 : 1;
        const hz = chord.root * octave;
        v += Math.sin(TAU * hz * t) * gate * (isDeep ? 0.2 : 0.16) * duck;
        v += Math.sin(TAU * hz * 2 * t) * gate * 0.03 * duck;
      }

      // Arpeggio / pluck.
      if (inMain && !inBreakdown) {
        const arpSpeed = isTrance ? 4 : isEuro ? 4 : 2;
        const arpPos = beat * arpSpeed;
        const arpPhase = fract(arpPos);
        const arpStep = Math.floor(arpPos);
        const note = chord.arp[leadPattern[mod(arpStep, leadPattern.length)] % chord.arp.length];
        const gate = Math.min(1, arpPhase / 0.035) * Math.exp(-arpPhase * (isTrance ? 5.8 : 6.5));
        v += Math.sin(TAU * note * t) * gate * (isTrance ? 0.055 : 0.036);
        if (isTrance) v += Math.sin(TAU * note * 2 * t) * gate * 0.016;
      }

      // Eurodance lead on the second half of each 8-bar phrase.
      if (isEuro && inMain && !inBreakdown && bar % 16 >= 8) {
        const leadPos = beat * 2;
        const leadPhase = fract(leadPos);
        const leadStep = Math.floor(leadPos);
        const note = chord.lead[leadPattern[mod(leadStep, leadPattern.length)] % chord.lead.length] * 2;
        const gate = Math.min(1, leadPhase / 0.05) * Math.exp(-leadPhase * 3.2);
        v += Math.sin(TAU * note * t) * gate * 0.055;
        v += Math.sin(TAU * note * 2 * t) * gate * 0.018;
      }

      // Hi-hats.
      if (inMain || (inIntro && beat > 4)) {
        const hatPos = beat * (isDeep ? 2 : 4);
        const hatPhase = fract(hatPos);
        const openHat = isDeep ? mod(Math.floor(hatPos), 4) === 2 : mod(Math.floor(hatPos), 2) === 1;
        const hatLocal = hatPhase * (beatDur / (isDeep ? 2 : 4));
        v += noise() * Math.exp(-hatLocal * (openHat ? 32 : 96)) * (openHat ? 0.034 : 0.018);
      }

      // Clap / snare on 2 and 4.
      if ((inMain || inIntro) && (beatInBar === 1 || beatInBar === 3)) {
        const clapLocal = beatPhase * beatDur;
        const clapGain = inIntro ? 0.035 : isTrance ? 0.095 : 0.075;
        v += noise() * Math.exp(-clapLocal * 26) * clapGain;
        v += Math.sin(TAU * 178 * clapLocal) * Math.exp(-clapLocal * 34) * clapGain * 0.35;
      }

      // Trance / euro riser at section boundaries.
      if ((isTrance || isEuro) && inIntro && beat >= mainStart - 8 && beat < mainStart) {
        const rise = smoothstep(mainStart - 8, mainStart, beat);
        v += noise() * Math.pow(rise, 2) * 0.05;
        v += Math.sin(TAU * (160 + rise * 540) * t) * Math.pow(rise, 2) * 0.02;
      }

      // Crash at phrase starts.
      if (inMain && beatPhase < 0.28 && mod(Math.floor(beat), isDeep ? 16 : 8) === 0) {
        v += noise() * Math.exp(-beatPhase * beatDur * 6) * 0.05;
      }

      v *= masterFade * (isDeep ? 0.88 : 0.92);
      v = Math.tanh(v * 1.22);
      pcm[i] = Math.max(-32767, Math.min(32767, Math.round(v * 32767)));
    }

    return pcm;
  }

  function createGeneratedTrack(track) {
    if (cache.has(track.id)) return cache.get(track.id);
    const pcm = generatePcm(track);
    const wav = encodeWav(pcm, SAMPLE_RATE);
    const audioFile = new File(
      [wav],
      `dance_survivors_${track.id}.wav`,
      { type: "audio/wav", lastModified: Date.now() },
    );
    const result = {
      ...track,
      artist: `${track.genre} · Dance Survivors Demo`,
      sampleRate: SAMPLE_RATE,
      audioFile,
    };
    cache.set(track.id, result);
    return result;
  }

  function createSystemRave() {
    if (cache.has("systemRave")) return cache.get("systemRave");
    const demo = V.DemoTrack;
    if (!demo?.createFiles) return null;
    const files = demo.createFiles();
    const result = {
      id: "systemRave",
      title: files.title,
      genre: "Hyper Techno",
      bpm: files.bpm,
      duration: files.duration,
      artist: files.artist,
      audioFile: files.audioFile,
    };
    cache.set("systemRave", result);
    return result;
  }

  const libraryTracks = [
    {
      id: "systemRave",
      title: "SYSTEM RAVE",
      genre: "Hyper Techno",
      bpm: 150,
      duration: 36,
    },
    ...TRACKS.map((track) => ({
      id: track.id,
      title: track.title,
      genre: track.genre,
      bpm: track.bpm,
      duration: track.duration,
    })),
  ];

  V.DemoLibrary = {
    tracks: libraryTracks,
    createFile(id) {
      if (id === "systemRave") return createSystemRave();
      const track = TRACKS.find((item) => item.id === id);
      if (!track) return null;
      return createGeneratedTrack(track);
    },
  };
})();
