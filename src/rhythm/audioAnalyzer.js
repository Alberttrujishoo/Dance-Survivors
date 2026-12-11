/**
 * Puente entre el audio decodificado y el Web Worker de análisis.
 * El audio nunca sale del navegador.
 */
export class AudioAnalyzer {
  constructor() {
    this.worker = null;
    this.settled = null;
    this.cancelled = false;
  }

  /**
   * Decodifica un File/Blob y analiza toda la canción.
   * @param {File|Blob} file
   * @param {AudioContext} audioContext
   * @param {(progress:number, stage:string) => void} onProgress
   */
  async analyzeFile(file, audioContext, onProgress = () => {}, options = {}) {
    const arrayBuffer = await file.arrayBuffer();
    if (this.cancelled) throw new DOMException('Análisis cancelado', 'AbortError');
    onProgress(0.03, 'Decodificando audio');
    const audioBuffer = await new Promise((resolve, reject) => {
      const promise = audioContext.decodeAudioData(
        arrayBuffer.slice(0),
        resolve,
        reject,
      );
      if (promise && typeof promise.then === 'function') {
        promise.then(resolve).catch(reject);
      }
    });
    if (this.cancelled) throw new DOMException('Análisis cancelado', 'AbortError');
    return this.analyzeBuffer(audioBuffer, onProgress, options);
  }

  async analyzeBuffer(audioBuffer, onProgress = () => {}, options = {}) {
    this.cancelled = false;
    const channels = [];
    for (let channel = 0; channel < audioBuffer.numberOfChannels; channel += 1) {
      const source = audioBuffer.getChannelData(channel);
      const copy = new Float32Array(source.length);
      copy.set(source);
      channels.push(copy);
    }

    return new Promise((resolve, reject) => {
      let settled = false;
      const worker = new Worker(new URL('./analysisWorker.js', import.meta.url), {
        type: 'module',
      });
      this.worker = worker;
      this.settled = { resolve, reject };

      const finish = (callback, value) => {
        if (settled) return;
        settled = true;
        this.worker = null;
        this.settled = null;
        worker.terminate();
        callback(value);
      };

      worker.onmessage = (event) => {
        const data = event.data;
        if (!data) return;
        if (data.type === 'progress') {
          if (this.cancelled) {
            finish(reject, new DOMException('Análisis cancelado', 'AbortError'));
            return;
          }
          onProgress(data.progress, data.stage);
        } else if (data.type === 'result') {
          onProgress(1, 'Análisis completado');
          finish(resolve, data.analysis);
        } else if (data.type === 'error') {
          finish(reject, new Error(data.message || 'Error analizando el audio.'));
        }
      };

      worker.onerror = (error) => {
        finish(reject, new Error(error.message || 'Error en el worker de análisis.'));
      };

      worker.postMessage(
        {
          type: 'analyze',
          channels,
          sampleRate: audioBuffer.sampleRate,
          duration: audioBuffer.duration,
          bpmHint: Number(options.bpmHint) || 0,
        },
        channels.map((channel) => channel.buffer),
      );
    });
  }

  cancel() {
    this.cancelled = true;
    if (this.worker) {
      this.worker.terminate();
      this.worker = null;
    }
    if (this.settled) {
      const { reject } = this.settled;
      this.settled = null;
      reject(new DOMException('Análisis cancelado', 'AbortError'));
    }
  }
}
