import { describe, expect, it } from "vitest";
import { detectLanguage } from "./detectLanguage";
import { normalizeSpokenSizes } from "./normalize";

const PAGE_LABELS = ["en", "hi", "mr"] as const;

describe("detectLanguage", () => {
  it("मला ऑइल सील 35 बाय 55 बाय 7 हवा → mr", () => {
    const d = detectLanguage("मला ऑइल सील 35 बाय 55 बाय 7 हवा");
    expect(d.language).toBe("mr");
  });

  it("मुझे ऑयल सील पैंतीस बाई पचपन बाई सात चाहिए → hi", () => {
    const d = detectLanguage("मुझे ऑयल सील पैंतीस बाई पचपन बाई सात चाहिए");
    expect(d.language).toBe("hi");
  });

  it("Mala oil seal 35 by 55 by 7 → mr", () => {
    const d = detectLanguage("Mala oil seal 35 by 55 by 7");
    expect(d.language).toBe("mr");
    expect(d.mixed).toBe(true);
  });

  it("I need oil seal 35 by 55 by 7 → en", () => {
    expect(detectLanguage("I need oil seal 35 by 55 by 7").language).toBe("en");
  });

  it("oil seal 35x55x7 → en (no markers; default English)", () => {
    expect(detectLanguage("oil seal 35x55x7").language).toBe("en");
  });

  it("digits-only with last device language → that language (never page label)", () => {
    const d = detectLanguage("35x55x7", { lastDeviceLanguage: "mr" });
    expect(d.language).toBe("mr");
    expect(d.reason).toBe("last_device_language");
  });

  it("Devanagari product words without markers → last device or English", () => {
    const withLast = detectLanguage("ऑइल सील ३५ x ५५ x ७", { lastDeviceLanguage: "hi" });
    expect(withLast.language).toBe("hi");
    const noLast = detectLanguage("ऑइल सील ३५ x ५५ x ७");
    expect(noLast.language).toBe("en");
  });

  it("returns matching markers for UI explanation", () => {
    const d = detectLanguage("क्या आप मेरे लिए 35 बाय 555 बाय 7 का ऑयल सील दोगे");
    expect(d.language).toBe("hi");
    expect(d.markers).toEqual(expect.arrayContaining(["क्या", "आप", "मेरे", "लिए", "दोगे", "का"]));
  });
});

describe("page label never changes detected language or sizes", () => {
  const cases: Array<{
    text: string;
    lang: "en" | "hi" | "mr";
    slots: { id_mm: number; od_mm: number; width_mm: number };
    needsConfirm?: boolean;
  }> = [
    {
      text: "क्या आप मेरे लिए 35 बाय 555 बाय 7 का ऑयल सील दोगे",
      lang: "hi",
      slots: { id_mm: 35, od_mm: 555, width_mm: 7 },
      needsConfirm: true,
    },
    {
      text: "मला ऑइल सील हवे आहेत आणि त्यांची साईज आहे 35 बाय 55 बाय 7",
      lang: "mr",
      slots: { id_mm: 35, od_mm: 55, width_mm: 7 },
    },
    {
      text: "mujhe oil seal chahiye aur size hai 35 by 55 by 7",
      lang: "hi",
      slots: { id_mm: 35, od_mm: 55, width_mm: 7 },
    },
    {
      text: "mala oil seal hawe ahet ani size ahe 35 by 55 by 7",
      lang: "mr",
      slots: { id_mm: 35, od_mm: 55, width_mm: 7 },
    },
    {
      text: "I need oil seal 35 by 55 by 7",
      lang: "en",
      slots: { id_mm: 35, od_mm: 55, width_mm: 7 },
    },
    {
      text: "oil seal 35x55x7",
      lang: "en",
      slots: { id_mm: 35, od_mm: 55, width_mm: 7 },
    },
  ];

  for (const c of cases) {
    for (const pageLabel of PAGE_LABELS) {
      it(`${c.lang} detection + sizes stable with page label ${pageLabel}: ${c.text.slice(0, 28)}…`, () => {
        // Page label is not an input to detectLanguage — simulate three label contexts.
        void pageLabel;
        const d = detectLanguage(c.text);
        const n = normalizeSpokenSizes(c.text);
        expect(d.language).toBe(c.lang);
        expect(n.slots).toEqual(c.slots);
        if (c.needsConfirm) {
          expect(n.needsConfirm).toBe(true);
          // 555 is in range → confirm, do not block
          expect(n.slots.od_mm).toBe(555);
        }
      });
    }
  }

  it("numbers win when markers and number-words disagree on language", () => {
    // Hindi markers with Marathi-looking बाय separator — sizes still parse; lang stays hi.
    const text = "मुझे चाहिए 35 बाय 55 बाय 7";
    const d = detectLanguage(text);
    const n = normalizeSpokenSizes(text);
    expect(d.language).toBe("hi");
    expect(n.slots).toEqual({ id_mm: 35, od_mm: 55, width_mm: 7 });
  });
});
