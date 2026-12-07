import { describe, expect, it } from "vitest";
import { detectLanguage } from "./detectLanguage";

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

  it("oil seal 35x55x7 → en", () => {
    expect(detectLanguage("oil seal 35x55x7").language).toBe("en");
  });

  it("ऑइल सील ३५ x ५५ x ७ → unknown (no markers; ask the buyer)", () => {
    const d = detectLanguage("ऑइल सील ३५ x ५५ x ७");
    expect(d.language).toBe("unknown");
    expect(d.reason).toBe("devanagari_no_markers");
  });
});
