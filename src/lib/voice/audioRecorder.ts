/**
 * Browser MediaRecorder helper for tester Gemini audio path (TC-21).
 * Client-only. Start only after a user tap (iPhone Safari requires that).
 * Lazy-load this module from the buyer page — do not static-import the class.
 */

import { pickRecorderMimeType } from "@/lib/voice/capabilities";

export {
  isAudioRecordingSupported,
  isBrowserSpeechSupported,
  pickRecorderMimeType,
} from "@/lib/voice/capabilities";

export const AUDIO_RECORD_MAX_MS = 20_000;
export const AUDIO_SILENCE_AFTER_SPEECH_MS = 2_000;

export type AudioRecorderHandlers = {
  onLevel?: (level: number) => void;
  onStop?: (blob: Blob, mimeType: string) => void;
  onError?: (code: "unsupported" | "permission_denied" | "unknown") => void;
};

export class ClipAudioRecorder {
  private mediaStream: MediaStream | null = null;
  private mediaRecorder: MediaRecorder | null = null;
  private audioContext: AudioContext | null = null;
  private analyser: AnalyserNode | null = null;
  private sourceNode: MediaStreamAudioSourceNode | null = null;
  private chunks: BlobPart[] = [];
  private mimeType = "audio/webm";
  private listening = false;
  private speechStarted = false;
  private silenceStartedAt: number | null = null;
  private raf = 0;
  private maxTimer: ReturnType<typeof setTimeout> | null = null;
  private handlers: AudioRecorderHandlers | null = null;
  private stopped = false;

  isListening(): boolean {
    return this.listening;
  }

  async start(handlers: AudioRecorderHandlers): Promise<void> {
    if (this.listening) return;
    this.handlers = handlers;
    this.chunks = [];
    this.speechStarted = false;
    this.silenceStartedAt = null;
    this.stopped = false;

    const mime = pickRecorderMimeType();
    if (mime === null) {
      handlers.onError?.("unsupported");
      return;
    }
    this.mimeType = mime || "audio/webm";

    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch (err) {
      const name = String((err as DOMException)?.name || "");
      handlers.onError?.(name === "NotAllowedError" ? "permission_denied" : "unknown");
      return;
    }

    this.mediaStream = stream;
    const recorder = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined);
    this.mediaRecorder = recorder;
    this.mimeType = recorder.mimeType || this.mimeType;

    recorder.ondataavailable = (ev) => {
      if (ev.data && ev.data.size > 0) this.chunks.push(ev.data);
    };
    recorder.onerror = () => {
      handlers.onError?.("unknown");
    };
    recorder.onstop = () => {
      const blob = new Blob(this.chunks, { type: this.mimeType });
      this.cleanupMedia();
      this.listening = false;
      handlers.onStop?.(blob, this.mimeType);
    };

    // AudioContext only after user tap (this start() is always tap-driven).
    try {
      const Ctx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (Ctx) {
        this.audioContext = new Ctx();
        if (this.audioContext.state === "suspended") {
          await this.audioContext.resume().catch(() => undefined);
        }
        this.analyser = this.audioContext.createAnalyser();
        this.analyser.fftSize = 2048;
        this.sourceNode = this.audioContext.createMediaStreamSource(stream);
        this.sourceNode.connect(this.analyser);
        this.tickLevel();
      }
    } catch {
      // Level meter optional; recording still works.
    }

    recorder.start(250);
    this.listening = true;
    this.maxTimer = setTimeout(() => this.stop(), AUDIO_RECORD_MAX_MS);
  }

  stop(): void {
    if (!this.listening || this.stopped) return;
    this.stopped = true;
    if (this.maxTimer) clearTimeout(this.maxTimer);
    this.maxTimer = null;
    if (this.raf) cancelAnimationFrame(this.raf);
    this.raf = 0;
    try {
      if (this.mediaRecorder && this.mediaRecorder.state !== "inactive") {
        this.mediaRecorder.stop();
      } else {
        this.cleanupMedia();
        this.listening = false;
        const blob = new Blob(this.chunks, { type: this.mimeType });
        this.handlers?.onStop?.(blob, this.mimeType);
      }
    } catch {
      this.cleanupMedia();
      this.listening = false;
      this.handlers?.onError?.("unknown");
    }
  }

  /** Stop listening but keep any partial text already shown by the caller. */
  release(): void {
    this.stopped = true;
    if (this.maxTimer) clearTimeout(this.maxTimer);
    this.maxTimer = null;
    if (this.raf) cancelAnimationFrame(this.raf);
    this.raf = 0;
    try {
      if (this.mediaRecorder && this.mediaRecorder.state !== "inactive") {
        this.mediaRecorder.onstop = null;
        this.mediaRecorder.stop();
      }
    } catch {
      // ignore
    }
    this.cleanupMedia();
    this.listening = false;
  }

  abort(): void {
    this.release();
  }

  private tickLevel() {
    if (!this.analyser || !this.listening) return;
    const data = new Uint8Array(this.analyser.fftSize);
    this.analyser.getByteTimeDomainData(data);
    let sum = 0;
    for (let i = 0; i < data.length; i += 1) {
      const v = (data[i]! - 128) / 128;
      sum += v * v;
    }
    const rms = Math.sqrt(sum / data.length);
    const level = Math.min(1, rms * 4);
    this.handlers?.onLevel?.(level);

    const speaking = rms > 0.04;
    const now = performance.now();
    if (speaking) {
      this.speechStarted = true;
      this.silenceStartedAt = null;
    } else if (this.speechStarted) {
      if (this.silenceStartedAt === null) this.silenceStartedAt = now;
      else if (now - this.silenceStartedAt >= AUDIO_SILENCE_AFTER_SPEECH_MS) {
        this.stop();
        return;
      }
    }

    this.raf = requestAnimationFrame(() => this.tickLevel());
  }

  private cleanupMedia() {
    if (this.sourceNode) {
      try {
        this.sourceNode.disconnect();
      } catch {
        // ignore
      }
    }
    this.sourceNode = null;
    this.analyser = null;
    if (this.audioContext) {
      void this.audioContext.close().catch(() => undefined);
    }
    this.audioContext = null;
    if (this.mediaStream) {
      for (const track of this.mediaStream.getTracks()) track.stop();
    }
    this.mediaStream = null;
    this.mediaRecorder = null;
  }
}
