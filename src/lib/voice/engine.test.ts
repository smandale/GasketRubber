import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

type HandlerMap = {
  onresult: ((ev: unknown) => void) | null;
  onerror: ((ev: unknown) => void) | null;
  onend: (() => void) | null;
  onnomatch: (() => void) | null;
  onstart: (() => void) | null;
  onaudiostart: (() => void) | null;
  onsoundstart: (() => void) | null;
  onspeechstart: (() => void) | null;
  onspeechend: (() => void) | null;
  onsoundend: (() => void) | null;
  onaudioend: (() => void) | null;
};

function finalResult(text: string, confidence = 0.9) {
  return {
    isFinal: true,
    length: 1,
    0: { transcript: text, confidence },
  };
}

function interimResult(text: string) {
  return {
    isFinal: false,
    length: 1,
    0: { transcript: text, confidence: 0.5 },
  };
}

describe("BrowserSpeechEngine continuous listening", () => {
  let instances: Array<
    HandlerMap & {
      start: ReturnType<typeof vi.fn>;
      stop: ReturnType<typeof vi.fn>;
      abort: ReturnType<typeof vi.fn>;
      lang: string;
      continuous: boolean;
      interimResults: boolean;
    }
  >;

  beforeEach(() => {
    vi.useFakeTimers();
    vi.resetModules();
    instances = [];
    class MockRec {
      lang = "";
      continuous = false;
      interimResults = false;
      maxAlternatives = 1;
      onresult: HandlerMap["onresult"] = null;
      onerror: HandlerMap["onerror"] = null;
      onend: HandlerMap["onend"] = null;
      onnomatch: HandlerMap["onnomatch"] = null;
      onstart: HandlerMap["onstart"] = null;
      onaudiostart: HandlerMap["onaudiostart"] = null;
      onsoundstart: HandlerMap["onsoundstart"] = null;
      onspeechstart: HandlerMap["onspeechstart"] = null;
      onspeechend: HandlerMap["onspeechend"] = null;
      onsoundend: HandlerMap["onsoundend"] = null;
      onaudioend: HandlerMap["onaudioend"] = null;
      start = vi.fn();
      stop = vi.fn(function (this: MockRec) {
        this.onend?.();
      });
      abort = vi.fn(function (this: MockRec) {
        this.onend?.();
      });
      constructor() {
        instances.push(this as never);
      }
    }
    vi.stubGlobal("window", {
      webkitSpeechRecognition: MockRec,
    } as unknown as Window);
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("uses continuous, interimResults, and maxAlternatives=5", async () => {
    const { BrowserSpeechEngine } = await import("./engine");
    const engine = new BrowserSpeechEngine();
    engine.start("en-IN", {});
    expect(instances[0]?.continuous).toBe(true);
    expect(instances[0]?.interimResults).toBe(true);
    expect((instances[0] as { maxAlternatives?: number }).maxAlternatives).toBe(5);
  });

  it("speechLangForUi follows page label languages", async () => {
    const { speechLangForUi } = await import("./engine");
    expect(speechLangForUi("en")).toBe("en-IN");
    expect(speechLangForUi("hi")).toBe("hi-IN");
    expect(speechLangForUi("mr")).toBe("mr-IN");
  });

  it("picks the alternative that parses into three valid slots", async () => {
    const { BrowserSpeechEngine } = await import("./engine");
    const engine = new BrowserSpeechEngine();
    const onFinal = vi.fn();
    const onAlternatives = vi.fn();
    engine.start("en-IN", { onFinal, onAlternatives });
    const result = {
      isFinal: true,
      length: 2,
      0: { transcript: "मला oil sell बसतेस बाहेर पचवत बाहेर सात" },
      1: { transcript: "मला oil seal 35 बाय 55 बाय 7" },
    };
    instances[0]?.onresult?.({
      resultIndex: 0,
      results: [result],
    });
    expect(onAlternatives).toHaveBeenCalled();
    expect(onFinal).toHaveBeenCalledWith("मला oil seal 35 बाय 55 बाय 7");
  });

  it("captures three result segments with 3.5s gaps (silence limit 5s)", async () => {
    const { BrowserSpeechEngine } = await import("./engine");
    const engine = new BrowserSpeechEngine();
    const onFinal = vi.fn();
    const onInterim = vi.fn();
    engine.start("en-IN", { onFinal, onInterim });
    instances[0]?.onresult?.({
      resultIndex: 0,
      results: [finalResult("mala oil seal")],
    });
    vi.advanceTimersByTime(3500);
    expect(engine.isListening()).toBe(true);
    instances[0]?.onresult?.({
      resultIndex: 1,
      results: [finalResult("mala oil seal"), finalResult("hawe ahet ani size ahe")],
    });
    vi.advanceTimersByTime(3500);
    expect(engine.isListening()).toBe(true);
    instances[0]?.onresult?.({
      resultIndex: 2,
      results: [
        finalResult("mala oil seal"),
        finalResult("hawe ahet ani size ahe"),
        finalResult("35 by 55 by 7"),
      ],
    });
    expect(onFinal).toHaveBeenLastCalledWith(
      "mala oil seal hawe ahet ani size ahe 35 by 55 by 7",
    );
    expect(engine.isListening()).toBe(true);
  });

  it("pause shorter than 5 seconds does not stop listening", async () => {
    const { BrowserSpeechEngine } = await import("./engine");
    const engine = new BrowserSpeechEngine();
    engine.start("en-IN", {});
    instances[0]?.onresult?.({
      resultIndex: 0,
      results: [interimResult("oil")],
    });
    vi.advanceTimersByTime(4900);
    expect(engine.isListening()).toBe(true);
    expect(instances[0]?.stop).not.toHaveBeenCalled();
  });

  it("5 seconds of silence stops listening and keeps text so far", async () => {
    const { BrowserSpeechEngine } = await import("./engine");
    const engine = new BrowserSpeechEngine();
    const onEnd = vi.fn();
    const onFinal = vi.fn();
    engine.start("en-IN", { onEnd, onFinal });
    instances[0]?.onresult?.({
      resultIndex: 0,
      results: [finalResult("oil seal")],
    });
    expect(onFinal).toHaveBeenCalledWith("oil seal");
    vi.advanceTimersByTime(5000);
    expect(instances[0]?.stop).toHaveBeenCalled();
    expect(engine.isListening()).toBe(false);
    expect(onEnd).toHaveBeenCalledWith(true);
  });

  it("speechstart and soundstart reset the silence timer", async () => {
    const { BrowserSpeechEngine } = await import("./engine");
    const engine = new BrowserSpeechEngine();
    engine.start("en-IN", {});
    vi.advanceTimersByTime(4000);
    instances[0]?.onspeechstart?.();
    vi.advanceTimersByTime(4000);
    expect(engine.isListening()).toBe(true);
    instances[0]?.onsoundstart?.();
    vi.advanceTimersByTime(4000);
    expect(engine.isListening()).toBe(true);
    vi.advanceTimersByTime(1000);
    expect(engine.isListening()).toBe(false);
  });

  it("Stop button stops listening and returns idle", async () => {
    const { BrowserSpeechEngine } = await import("./engine");
    const engine = new BrowserSpeechEngine();
    const onEnd = vi.fn();
    engine.start("en-IN", { onEnd });
    engine.stop();
    expect(instances[0]?.stop).toHaveBeenCalled();
    expect(engine.isListening()).toBe(false);
    expect(onEnd).toHaveBeenCalled();
  });

  it("onend mid-session restarts, keeps text, and does not duplicate", async () => {
    const { BrowserSpeechEngine } = await import("./engine");
    const engine = new BrowserSpeechEngine();
    const onFinal = vi.fn();
    const onEnd = vi.fn();
    const onTimeline = vi.fn();
    engine.start("en-IN", { onFinal, onEnd, onTimeline });
    instances[0]?.onresult?.({
      resultIndex: 0,
      results: [finalResult("thirty five")],
    });
    expect(onFinal).toHaveBeenCalledWith("thirty five");
    instances[0]?.onend?.();
    expect(engine.isListening()).toBe(true);
    expect(instances).toHaveLength(2);
    expect(onEnd).not.toHaveBeenCalled();
    expect(onTimeline.mock.calls.some((c) => c[0].type === "restart")).toBe(true);
    instances[1]?.onresult?.({
      resultIndex: 0,
      results: [finalResult("by fifty five")],
    });
    expect(onFinal).toHaveBeenLastCalledWith("thirty five by fifty five");
    // another spontaneous onend still restarts (multi-restart)
    instances[1]?.onend?.();
    expect(engine.isListening()).toBe(true);
    expect(instances).toHaveLength(3);
    expect(onEnd).not.toHaveBeenCalled();
  });

  it("no speech yet and onend restarts until silence limit", async () => {
    const { BrowserSpeechEngine } = await import("./engine");
    const engine = new BrowserSpeechEngine();
    const onEnd = vi.fn();
    engine.start("en-IN", { onEnd });
    instances[0]?.onend?.();
    expect(engine.isListening()).toBe(true);
    expect(instances).toHaveLength(2);
    instances[1]?.onend?.();
    expect(engine.isListening()).toBe(true);
    expect(instances).toHaveLength(3);
    vi.advanceTimersByTime(5000);
    expect(engine.isListening()).toBe(false);
    expect(onEnd).toHaveBeenCalledWith(false);
  });

  it("30-second max limit stops listening", async () => {
    const { BrowserSpeechEngine } = await import("./engine");
    const engine = new BrowserSpeechEngine();
    engine.start("en-IN", { onInterim: () => undefined });
    // Keep activity so silence does not fire before the max limit
    for (let i = 0; i < 7; i += 1) {
      instances[0]?.onresult?.({
        resultIndex: 0,
        results: [interimResult(`hello ${i}`)],
      });
      vi.advanceTimersByTime(4000);
      expect(engine.isListening()).toBe(true);
    }
    vi.advanceTimersByTime(2000);
    expect(instances[0]?.stop).toHaveBeenCalled();
    expect(engine.isListening()).toBe(false);
  });

  it("fatal errors return to idle without restart", async () => {
    const { BrowserSpeechEngine } = await import("./engine");
    for (const err of ["not-allowed", "audio-capture", "language-not-supported"] as const) {
      vi.resetModules();
      instances = [];
      class MockRec {
        lang = "";
        continuous = false;
        interimResults = false;
        maxAlternatives = 1;
        onresult: HandlerMap["onresult"] = null;
        onerror: HandlerMap["onerror"] = null;
        onend: HandlerMap["onend"] = null;
        onnomatch: HandlerMap["onnomatch"] = null;
        onstart: HandlerMap["onstart"] = null;
        onaudiostart: HandlerMap["onaudiostart"] = null;
        onsoundstart: HandlerMap["onsoundstart"] = null;
        onspeechstart: HandlerMap["onspeechstart"] = null;
        onspeechend: HandlerMap["onspeechend"] = null;
        onsoundend: HandlerMap["onsoundend"] = null;
        onaudioend: HandlerMap["onaudioend"] = null;
        start = vi.fn();
        stop = vi.fn(function (this: MockRec) {
          this.onend?.();
        });
        abort = vi.fn(function (this: MockRec) {
          this.onend?.();
        });
        constructor() {
          instances.push(this as never);
        }
      }
      vi.stubGlobal("window", {
        webkitSpeechRecognition: MockRec,
      } as unknown as Window);
      const { BrowserSpeechEngine: Eng } = await import("./engine");
      const engine = new Eng();
      const onError = vi.fn();
      const onEnd = vi.fn();
      engine.start("en-IN", { onError, onEnd });
      instances[0]?.onerror?.({ error: err });
      instances[0]?.onend?.();
      expect(onError).toHaveBeenCalled();
      expect(engine.isListening()).toBe(false);
      expect(instances).toHaveLength(1);
    }
  });

  it("second start while listening is ignored", async () => {
    const { BrowserSpeechEngine } = await import("./engine");
    const engine = new BrowserSpeechEngine();
    engine.start("mr-IN", {});
    engine.start("mr-IN", {});
    expect(instances).toHaveLength(1);
    expect(instances[0]?.start).toHaveBeenCalledTimes(1);
  });

  it("stop falls back to abort after 2 seconds if still listening", async () => {
    const { BrowserSpeechEngine } = await import("./engine");
    const engine = new BrowserSpeechEngine();
    engine.start("en-IN", {});
    instances[0]!.stop = vi.fn();
    engine.stop();
    expect(instances[0]?.stop).toHaveBeenCalled();
    vi.advanceTimersByTime(2000);
    expect(instances[0]?.abort).toHaveBeenCalled();
  });

  it("builds transcript from result index segments in order", async () => {
    const { BrowserSpeechEngine } = await import("./engine");
    const engine = new BrowserSpeechEngine();
    const onFinal = vi.fn();
    engine.start("en-IN", { onFinal });
    instances[0]?.onresult?.({
      resultIndex: 0,
      results: [finalResult("thirty"), finalResult("five")],
    });
    instances[0]?.onresult?.({
      resultIndex: 1,
      results: [finalResult("thirty"), finalResult("five by")],
    });
    expect(onFinal).toHaveBeenLastCalledWith("thirty five by");
  });

  it("shows live interim words while listening", async () => {
    const { BrowserSpeechEngine } = await import("./engine");
    const engine = new BrowserSpeechEngine();
    const onInterim = vi.fn();
    engine.start("en-IN", { onInterim });
    instances[0]?.onresult?.({
      resultIndex: 0,
      results: [finalResult("mala oil")],
    });
    instances[0]?.onresult?.({
      resultIndex: 1,
      results: [finalResult("mala oil"), interimResult("seal hawe")],
    });
    expect(onInterim).toHaveBeenLastCalledWith("mala oil seal hawe");
  });
});
