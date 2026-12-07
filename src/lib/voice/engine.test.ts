import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

type HandlerMap = {
  onresult: ((ev: unknown) => void) | null;
  onerror: ((ev: unknown) => void) | null;
  onend: (() => void) | null;
  onnomatch: (() => void) | null;
};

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

  it("pause shorter than 3 seconds does not stop listening", async () => {
    const { BrowserSpeechEngine } = await import("./engine");
    const engine = new BrowserSpeechEngine();
    engine.start("en-IN", {});
    instances[0]?.onresult?.({
      resultIndex: 0,
      results: [{ isFinal: false, 0: { transcript: "oil" } }],
    });
    vi.advanceTimersByTime(2900);
    expect(engine.isListening()).toBe(true);
    expect(instances[0]?.stop).not.toHaveBeenCalled();
  });

  it("3 seconds of silence stops listening", async () => {
    const { BrowserSpeechEngine } = await import("./engine");
    const engine = new BrowserSpeechEngine();
    const onEnd = vi.fn();
    engine.start("en-IN", { onEnd });
    instances[0]?.onresult?.({
      resultIndex: 0,
      results: [{ isFinal: true, 0: { transcript: "oil seal" } }],
    });
    vi.advanceTimersByTime(3000);
    expect(instances[0]?.stop).toHaveBeenCalled();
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

  it("onend without final stop restarts once and keeps transcript", async () => {
    const { BrowserSpeechEngine } = await import("./engine");
    const engine = new BrowserSpeechEngine();
    const onFinal = vi.fn();
    const onEnd = vi.fn();
    engine.start("en-IN", { onFinal, onEnd });
    instances[0]?.onresult?.({
      resultIndex: 0,
      results: [{ isFinal: true, length: 1, 0: { transcript: "thirty five" } }],
    });
    expect(onFinal).toHaveBeenCalledWith("thirty five");
    // browser ends early
    instances[0]?.onend?.();
    expect(engine.isListening()).toBe(true);
    expect(instances).toHaveLength(2);
    expect(onEnd).not.toHaveBeenCalled();
    // new speech after restart appends
    instances[1]?.onresult?.({
      resultIndex: 0,
      results: [{ isFinal: true, length: 1, 0: { transcript: "by fifty five" } }],
    });
    expect(onFinal).toHaveBeenLastCalledWith("thirty five by fifty five");
    // second onend finally stops
    instances[1]?.onend?.();
    // silence/max still running — second spontaneous onend with restartUsed finishes
    expect(engine.isListening()).toBe(false);
    expect(onEnd).toHaveBeenCalled();
  });

  it("20-second max limit stops listening", async () => {
    const { BrowserSpeechEngine } = await import("./engine");
    const engine = new BrowserSpeechEngine();
    engine.start("en-IN", { onInterim: () => undefined });
    instances[0]?.onresult?.({
      resultIndex: 0,
      results: [{ isFinal: false, 0: { transcript: "hello" } }],
    });
    vi.advanceTimersByTime(20_000);
    expect(instances[0]?.stop).toHaveBeenCalled();
    expect(engine.isListening()).toBe(false);
  });

  it("second start while listening is ignored", async () => {
    const { BrowserSpeechEngine } = await import("./engine");
    const engine = new BrowserSpeechEngine();
    engine.start("mr-IN", {});
    engine.start("mr-IN", {});
    expect(instances).toHaveLength(1);
    expect(instances[0]?.start).toHaveBeenCalledTimes(1);
  });

  it("error maps permission and returns idle via onend", async () => {
    const { BrowserSpeechEngine } = await import("./engine");
    const engine = new BrowserSpeechEngine();
    const onError = vi.fn();
    const onEnd = vi.fn();
    engine.start("en-IN", { onError, onEnd });
    instances[0]?.onerror?.({ error: "not-allowed" });
    instances[0]?.onend?.();
    expect(onError).toHaveBeenCalledWith("permission_denied");
    expect(engine.isListening()).toBe(false);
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
      results: [
        { isFinal: true, length: 1, 0: { transcript: "thirty" } },
        { isFinal: true, length: 1, 0: { transcript: "five" } },
      ],
    });
    // Android-style: later event repeats earlier finals starting at resultIndex
    instances[0]?.onresult?.({
      resultIndex: 1,
      results: [
        { isFinal: true, length: 1, 0: { transcript: "thirty" } },
        { isFinal: true, length: 1, 0: { transcript: "five by" } },
      ],
    });
    expect(onFinal).toHaveBeenLastCalledWith("thirty five by");
  });
});
