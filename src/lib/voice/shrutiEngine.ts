import { preferTranscriptByMarkers } from "@/lib/detectLanguage";
import type { VoiceEngine, VoiceEngineErrorCode, VoiceEngineHandlers } from "@/lib/voice/engine";
import {
  SHRUTI_CAPTURE_WORKLET_URL,
  SHRUTI_MODELS,
  SHRUTI_TOTAL_BYTES,
  SHRUTI_WORKER_URL,
  type ShrutiModelSpec,
} from "@/lib/voice/shrutiModels";

const SR = 16_000;
const SILENCE_MS = 3_000;
const MAX_MS = 20_000;
const SILENCE_RMS = 0.01;

type WorkerResult = {
  type: "result";
  id: number;
  text: string;
  language?: string;
  seconds: number;
  ms: number;
};

type ProgressMsg = { type: "progress"; loaded: number; total: number };
type ReadyMsg = { type: "ready"; source: string; saved: boolean };
type ErrorMsg = { type: "error"; stage?: string; id?: number; message: string };

type WorkerMsg = WorkerResult | ProgressMsg | ReadyMsg | ErrorMsg;

function isBrowserCapable(): boolean {
  if (typeof window === "undefined") return false;
  if (typeof Worker === "undefined") return false;
  if (typeof WebAssembly !== "object") return false;
  if (!window.isSecureContext) return false;
  if (!navigator.mediaDevices?.getUserMedia) return false;
  if (!(window.AudioContext || (window as unknown as { webkitAudioContext?: unknown }).webkitAudioContext)) {
    return false;
  }
  return true;
}

class ShrutiModelWorker {
  private worker: Worker | null = null;
  private ready = false;
  private nextId = 1;
  private waiting = new Map<
    number,
    { resolve: (r: WorkerResult) => void; reject: (e: Error) => void }
  >();
  private progressLoaded = 0;
  readonly spec: ShrutiModelSpec;
  private onProgress: ((loaded: number, total: number) => void) | null = null;

  constructor(spec: ShrutiModelSpec) {
    this.spec = spec;
  }

  setProgressHandler(fn: ((loaded: number, total: number) => void) | null) {
    this.onProgress = fn;
  }

  get loadedBytes() {
    return this.progressLoaded;
  }

  async init(): Promise<void> {
    if (this.ready) return;
    await new Promise<void>((resolve, reject) => {
      const worker = new Worker(SHRUTI_WORKER_URL);
      this.worker = worker;
      worker.onerror = (e) => {
        reject(new Error(e.message || "Shruti worker failed to start"));
      };
      worker.onmessage = (e: MessageEvent<WorkerMsg>) => {
        const m = e.data;
        if (m.type === "progress") {
          this.progressLoaded = m.loaded;
          this.onProgress?.(m.loaded, m.total || this.spec.bytes);
        } else if (m.type === "ready") {
          this.ready = true;
          this.progressLoaded = this.spec.bytes;
          resolve();
        } else if (m.type === "error" && !m.id) {
          reject(new Error(m.message));
        } else if (m.type === "result" || (m.type === "error" && m.id != null)) {
          const w = this.waiting.get(m.id!);
          if (!w) return;
          this.waiting.delete(m.id!);
          if (m.type === "result") w.resolve(m);
          else w.reject(new Error(m.message));
        }
      };
      worker.postMessage({
        type: "init",
        url: this.spec.url,
        sha256: this.spec.sha256,
        bytes: this.spec.bytes,
      });
    });
  }

  async transcribe(pcm: Float32Array): Promise<string> {
    if (!this.worker || !this.ready) throw new Error("Shruti model not ready");
    const copy = pcm.slice();
    return new Promise((resolve, reject) => {
      const id = this.nextId++;
      this.waiting.set(id, {
        resolve: (r) => resolve((r.text || "").trim()),
        reject,
      });
      this.worker!.postMessage({ type: "transcribe", id, pcm: copy, language: null }, [
        copy.buffer,
      ]);
    });
  }

  terminate() {
    this.worker?.terminate();
    this.worker = null;
    this.ready = false;
    this.waiting.clear();
  }
}

type MicSession = {
  stop: () => Promise<{ pcm: Float32Array; rate: number }>;
};

/**
 * On-device Shruti (Hindi + Marathi). Audio never leaves the device.
 * Falls outside this class when createVoiceEngine switches to browser speech.
 */
export class ShrutiSpeechEngine implements VoiceEngine {
  private listening = false;
  private handlers: VoiceEngineHandlers | null = null;
  private hi = new ShrutiModelWorker(SHRUTI_MODELS[0]!);
  private mr = new ShrutiModelWorker(SHRUTI_MODELS[1]!);
  private modelsReady = false;
  private mic: MicSession | null = null;
  private silenceTimer: ReturnType<typeof setTimeout> | null = null;
  private maxTimer: ReturnType<typeof setTimeout> | null = null;
  private energyTimer: ReturnType<typeof setInterval> | null = null;
  private lastSpeechAt = 0;
  private userStopped = false;
  private analyser: AnalyserNode | null = null;

  static isSupported(): boolean {
    return isBrowserCapable();
  }

  isSupported(): boolean {
    return ShrutiSpeechEngine.isSupported();
  }

  isListening(): boolean {
    return this.listening;
  }

  async ensureLoaded(onProgress?: (loaded: number, total: number) => void): Promise<void> {
    if (this.modelsReady) return;
    const report = () => {
      const loaded = this.hi.loadedBytes + this.mr.loadedBytes;
      onProgress?.(loaded, SHRUTI_TOTAL_BYTES);
    };
    this.hi.setProgressHandler(() => report());
    this.mr.setProgressHandler(() => report());
    await Promise.all([this.hi.init(), this.mr.init()]);
    this.modelsReady = true;
    onProgress?.(SHRUTI_TOTAL_BYTES, SHRUTI_TOTAL_BYTES);
  }

  start(langCode: string, handlers: VoiceEngineHandlers): void {
    void langCode;
    if (this.listening) return;
    this.handlers = handlers;
    this.userStopped = false;
    void this.begin(handlers);
  }

  private async begin(handlers: VoiceEngineHandlers) {
    try {
      await this.ensureLoaded(handlers.onProgress);
    } catch {
      handlers.onError?.("unknown");
      handlers.onEnd?.(false);
      return;
    }

    try {
      this.mic = await this.openMic();
      this.listening = true;
      this.lastSpeechAt = Date.now();
      this.resetSilenceTimer();
      this.maxTimer = setTimeout(() => {
        this.userStopped = true;
        this.stop();
      }, MAX_MS);
    } catch (e) {
      const err = e as { name?: string };
      let code: VoiceEngineErrorCode = "audio_capture";
      if (err?.name === "NotAllowedError") code = "permission_denied";
      handlers.onError?.(code);
      handlers.onEnd?.(false);
    }
  }

  stop(): void {
    this.userStopped = true;
    if (!this.listening || !this.mic) {
      this.listening = false;
      return;
    }
    void this.finishRecording();
  }

  abort(): void {
    this.userStopped = true;
    this.clearTimers();
    if (this.mic) {
      void this.mic.stop().catch(() => undefined);
      this.mic = null;
    }
    this.listening = false;
    this.handlers?.onEnd?.(false);
  }

  private async finishRecording() {
    const handlers = this.handlers;
    const mic = this.mic;
    this.mic = null;
    this.clearTimers();
    this.listening = false;
    if (!mic || !handlers) {
      handlers?.onEnd?.(false);
      return;
    }
    try {
      const { pcm, rate } = await mic.stop();
      const pcm16 = await decodeTo16k(wav(pcm, rate));
      if (pcm16.length < 0.3 * SR) {
        handlers.onError?.("no_speech");
        handlers.onEnd?.(false);
        return;
      }
      handlers.onInterim?.("…");
      const [hiText, mrText] = await Promise.all([
        this.hi.transcribe(pcm16),
        this.mr.transcribe(pcm16.slice()),
      ]);
      const picked = preferTranscriptByMarkers(
        { text: hiText, tag: "hi" },
        { text: mrText, tag: "mr" },
      );
      const text = picked.text.trim();
      const alts = [hiText, mrText, text]
        .map((s) => s.trim())
        .filter(Boolean)
        .filter((s, i, arr) => arr.indexOf(s) === i)
        .slice(0, 5);
      while (alts.length < 5) alts.push("");
      handlers.onAlternatives?.(alts);
      if (!text) {
        handlers.onError?.("no_speech");
        handlers.onEnd?.(false);
        return;
      }
      // If both unclear, still return text so UI can ask language.
      handlers.onFinal?.(text);
      handlers.onInterim?.(text);
      handlers.onEnd?.(true);
    } catch {
      handlers.onError?.("unknown");
      handlers.onEnd?.(false);
    }
  }

  private async openMic(): Promise<MicSession> {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new AudioCtx();
    await ctx.resume();
    let media: MediaStream;
    try {
      media = await navigator.mediaDevices.getUserMedia({
        audio: {
          channelCount: 1,
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });
    } catch (e) {
      await ctx.close();
      throw e;
    }
    await ctx.audioWorklet.addModule(SHRUTI_CAPTURE_WORKLET_URL);
    const node = new AudioWorkletNode(ctx, "shruti-capture");
    const blocks: Float32Array[] = [];
    node.port.onmessage = (e: MessageEvent<Float32Array>) => {
      blocks.push(e.data);
    };
    const source = ctx.createMediaStreamSource(media);
    const mute = ctx.createGain();
    mute.gain.value = 0;
    const analyser = ctx.createAnalyser();
    analyser.fftSize = 2048;
    this.analyser = analyser;
    source.connect(analyser);
    source.connect(node);
    node.connect(mute);
    mute.connect(ctx.destination);

    this.energyTimer = setInterval(() => {
      if (!this.analyser) return;
      const data = new Uint8Array(this.analyser.fftSize);
      this.analyser.getByteTimeDomainData(data);
      let sum = 0;
      for (let i = 0; i < data.length; i += 1) {
        const v = (data[i]! - 128) / 128;
        sum += v * v;
      }
      const rms = Math.sqrt(sum / data.length);
      if (rms > SILENCE_RMS) {
        this.lastSpeechAt = Date.now();
        this.resetSilenceTimer();
      }
    }, 200);

    const rate = ctx.sampleRate;
    return {
      stop: async () => {
        if (this.energyTimer) clearInterval(this.energyTimer);
        this.energyTimer = null;
        node.port.postMessage("stop");
        await new Promise((r) => setTimeout(r, 60));
        source.disconnect();
        node.disconnect();
        media.getTracks().forEach((t) => t.stop());
        await ctx.close();
        this.analyser = null;
        const pcm = new Float32Array(blocks.reduce((n, b) => n + b.length, 0));
        let at = 0;
        for (const b of blocks) {
          pcm.set(b, at);
          at += b.length;
        }
        return { pcm, rate };
      },
    };
  }

  private resetSilenceTimer() {
    if (this.silenceTimer) clearTimeout(this.silenceTimer);
    this.silenceTimer = setTimeout(() => {
      if (this.listening && Date.now() - this.lastSpeechAt >= SILENCE_MS - 50) {
        this.userStopped = true;
        this.stop();
      }
    }, SILENCE_MS);
  }

  private clearTimers() {
    if (this.silenceTimer) clearTimeout(this.silenceTimer);
    if (this.maxTimer) clearTimeout(this.maxTimer);
    if (this.energyTimer) clearInterval(this.energyTimer);
    this.silenceTimer = null;
    this.maxTimer = null;
    this.energyTimer = null;
  }

  dispose() {
    this.abort();
    this.hi.terminate();
    this.mr.terminate();
    this.modelsReady = false;
  }
}

function wav(pcm: Float32Array, rate: number): ArrayBuffer {
  const v = new DataView(new ArrayBuffer(44 + pcm.length * 2));
  const text = (at: number, s: string) => {
    for (let i = 0; i < s.length; i += 1) v.setUint8(at + i, s.charCodeAt(i));
  };
  text(0, "RIFF");
  v.setUint32(4, 36 + pcm.length * 2, true);
  text(8, "WAVE");
  text(12, "fmt ");
  v.setUint32(16, 16, true);
  v.setUint16(20, 1, true);
  v.setUint16(22, 1, true);
  v.setUint32(24, rate, true);
  v.setUint32(28, rate * 2, true);
  v.setUint16(32, 2, true);
  v.setUint16(34, 16, true);
  text(36, "data");
  v.setUint32(40, pcm.length * 2, true);
  for (let i = 0; i < pcm.length; i += 1) {
    v.setInt16(44 + i * 2, Math.max(-1, Math.min(1, pcm[i]!)) * 0x7fff, true);
  }
  return v.buffer;
}

async function decodeTo16k(data: ArrayBuffer): Promise<Float32Array> {
  const Offline =
    window.OfflineAudioContext ||
    (window as unknown as { webkitOfflineAudioContext: typeof OfflineAudioContext }).webkitOfflineAudioContext;
  const audio = await new Offline(1, 1, SR).decodeAudioData(data.slice(0));
  const out = new Float32Array(audio.length);
  for (let c = 0; c < audio.numberOfChannels; c += 1) {
    const d = audio.getChannelData(c);
    for (let i = 0; i < d.length; i += 1) out[i]! += d[i]! / audio.numberOfChannels;
  }
  return out;
}
