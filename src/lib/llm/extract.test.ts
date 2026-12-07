import { afterEach, describe, expect, it, vi } from "vitest";
import { _resetRateLimitForTests } from "./rateLimit";
import { stripPersonalData } from "./sanitize";
import { isTraceableSize } from "./traceable";
import { validateAiPayload } from "./extract";

afterEach(() => {
  _resetRateLimitForTests();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("stripPersonalData", () => {
  it("removes emails and long digit runs", () => {
    const out = stripPersonalData("oil seal 35 by 55 by 7 call 9876543210 email a@b.com ref 123456789");
    expect(out).not.toMatch(/a@b\.com/i);
    expect(out).not.toContain("123456789");
    expect(out).toContain("35");
    expect(out).toContain("55");
  });
});

describe("isTraceableSize", () => {
  it("accepts digits and dictionary words present in the sentence", () => {
    expect(isTraceableSize("oil seal 35 by 55 by 7", 35)).toBe(true);
    expect(isTraceableSize("pastis by panchawan by saat", 55)).toBe(true);
    expect(isTraceableSize("oil seal 35 by 55 by 7", 99)).toBe(false);
  });
});

describe("validateAiPayload", () => {
  it("rejects an invented number not present in the sentence", () => {
    const { aiSlots } = validateAiPayload(
      "oil seal 35 by 55 by 7",
      {
        id_mm: 35,
        od_mm: 55,
        width_mm: 99,
        product_type: null,
        material: null,
        unclear: [],
      },
      { id_mm: null, od_mm: null, width_mm: null },
    );
    expect(aiSlots.width_mm).toBeNull();
    expect(aiSlots.id_mm).toBe(35);
  });

  it("rejects an out-of-range size", () => {
    const { aiSlots } = validateAiPayload(
      "oil seal 5000 by 55 by 7",
      {
        id_mm: 5000,
        od_mm: 55,
        width_mm: 7,
        product_type: null,
        material: null,
        unclear: [],
      },
      { id_mm: null, od_mm: 55, width_mm: 7 },
    );
    expect(aiSlots.id_mm).toBeNull();
    expect(aiSlots.od_mm).toBe(55);
  });

  it("flags conflict when AI disagrees with rules", () => {
    const { conflict, aiSlots } = validateAiPayload(
      "oil seal 35 by 55 by 7",
      {
        id_mm: 40,
        od_mm: 55,
        width_mm: 7,
        product_type: null,
        material: null,
        unclear: [],
      },
      { id_mm: 35, od_mm: 55, width_mm: 7 },
    );
    // 40 is not in the sentence → sanitized to null, so no numeric conflict
    expect(aiSlots.id_mm).toBeNull();
    // Force a present-but-conflicting case using digits that appear
    const again = validateAiPayload(
      "sizes 35 and also 40 by 55 by 7",
      {
        id_mm: 40,
        od_mm: 55,
        width_mm: 7,
        product_type: null,
        material: null,
        unclear: [],
      },
      { id_mm: 35, od_mm: 55, width_mm: 7 },
    );
    expect(again.conflict).toBe(true);
  });
});

describe("extractSizes with mocked Gemini", () => {
  const prev = { ...process.env };

  afterEach(() => {
    process.env.LLM_FALLBACK_ENABLED = prev.LLM_FALLBACK_ENABLED;
    process.env.GEMINI_API_KEY = prev.GEMINI_API_KEY;
    process.env.GEMINI_MODEL = prev.GEMINI_MODEL;
  });

  it("falls back to manual boxes on timeout / error", async () => {
    process.env.LLM_FALLBACK_ENABLED = "true";
    process.env.GEMINI_API_KEY = "test-key-not-real";
    process.env.GEMINI_MODEL = "test-model";
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        throw new Error("network");
      }),
    );
    vi.resetModules();
    const { extractSizes } = await import("./extract");
    const out = await extractSizes("mala oil seal something unclear", { ip: "1.1.1.1" });
    expect(out.aiAssisted).toBe(false);
    expect(out.source).toBe("manual");
    expect(out.skippedReason).toBe("provider_error");
  });

  it("skips silently when fallback is off", async () => {
    process.env.LLM_FALLBACK_ENABLED = "false";
    delete process.env.GEMINI_API_KEY;
    delete process.env.GEMINI_MODEL;
    vi.resetModules();
    const { extractSizes } = await import("./extract");
    const out = await extractSizes("hello world", { ip: "2.2.2.2" });
    expect(out.source).toBe("manual");
    expect(out.skippedReason).toBe("fallback_off");
  });
});
