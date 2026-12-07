import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

type HandlerMap = {
  onresult: ((ev: unknown) => void) | null;
  onerror: ((ev: unknown) => void) | null;
  onend: (() => void) | null;
  onnomatch: (() => void) | null;
};

describe("BrowserSpeechEngine mic toggle and limits", () => {
  let instances: Array<
    HandlerMap & {
      start: ReturnType<typeof vi.fn>;
      stop: ReturnType<typeof vi.fn>;
      abort: ReturnType<typeof vi.fn>;
      lang: string;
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

  it("start then onend with no result returns to not listening", async () => {
    const { BrowserSpeechEngine } = await import("./engine");
    const engine = new BrowserSpeechEngine();
    const onEnd = vi.fn();
    engine.start("en-IN", { onEnd });
    expect(engine.isListening()).toBe(true);
    instances[0]?.onend?.();
    expect(engine.isListening()).toBe(false);
    expect(onEnd).toHaveBeenCalledWith(false);
  });

  it("second click while listening calls stop, never start twice", async () => {
    const { BrowserSpeechEngine } = await import("./engine");
    const engine = new BrowserSpeechEngine();
    engine.start("mr-IN", {});
    expect(instances[0]?.start).toHaveBeenCalledTimes(1);
    engine.start("mr-IN", {});
    expect(instances).toHaveLength(1);
    expect(instances[0]?.start).toHaveBeenCalledTimes(1);
    engine.stop();
    expect(instances[0]?.stop).toHaveBeenCalled();
  });

  it("error returns to idle via onend path and maps permission", async () => {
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

  it("8-second no-speech limit stops listening", async () => {
    const { BrowserSpeechEngine } = await import("./engine");
    const engine = new BrowserSpeechEngine();
    engine.start("en-IN", {});
    expect(engine.isListening()).toBe(true);
    vi.advanceTimersByTime(8000);
    expect(instances[0]?.stop).toHaveBeenCalled();
  });

  it("20-second max limit stops listening", async () => {
    const { BrowserSpeechEngine } = await import("./engine");
    const engine = new BrowserSpeechEngine();
    engine.start("en-IN", {
      onInterim: () => undefined,
    });
    // simulate speech so 8s no-speech does not fire first
    instances[0]?.onresult?.({
      resultIndex: 0,
      results: [{ isFinal: false, 0: { transcript: "hello" } }],
    });
    vi.advanceTimersByTime(20_000);
    expect(instances[0]?.stop).toHaveBeenCalled();
  });

  it("stop falls back to abort after 2 seconds if still listening", async () => {
    const { BrowserSpeechEngine } = await import("./engine");
    const engine = new BrowserSpeechEngine();
    engine.start("en-IN", {});
    // make stop not end immediately
    instances[0]!.stop = vi.fn();
    engine.stop();
    expect(instances[0]?.stop).toHaveBeenCalled();
    vi.advanceTimersByTime(2000);
    expect(instances[0]?.abort).toHaveBeenCalled();
  });
});
