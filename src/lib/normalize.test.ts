import { describe, expect, it } from "vitest";
import { matchText } from "./matcher";
import { normalizeSpokenSizes } from "./normalize";
import { parseQuery } from "./parseQuery";

function dims(raw: string) {
  const n = normalizeSpokenSizes(raw);
  return parseQuery(n.text);
}

describe("normalizeSpokenSizes + parseQuery", () => {
  it("english thirty five by fifty five by seven → 35 55 7", () => {
    expect(dims("thirty five by fifty five by seven")).toMatchObject({
      id_mm: 35,
      od_mm: 55,
      width_mm: 7,
    });
  });

  it("hindi पैंतीस बाई पचपन बाई सात → 35 55 7", () => {
    expect(dims("पैंतीस बाई पचपन बाई सात")).toMatchObject({
      id_mm: 35,
      od_mm: 55,
      width_mm: 7,
    });
  });

  it("marathi पस्तीस गुणिले पंचावन्न गुणिले सात → 35 55 7", () => {
    expect(dims("पस्तीस गुणिले पंचावन्न गुणिले सात")).toMatchObject({
      id_mm: 35,
      od_mm: 55,
      width_mm: 7,
    });
  });

  it("devanagari digits ३५ x ५५ x ७ → 35 55 7", () => {
    expect(dims("३५ x ५५ x ७")).toMatchObject({ id_mm: 35, od_mm: 55, width_mm: 7 });
  });

  it("mixed 35 बाई 55 बाई 7 → 35 55 7", () => {
    expect(dims("35 बाई 55 बाई 7")).toMatchObject({ id_mm: 35, od_mm: 55, width_mm: 7 });
  });

  it("साढ़े सात → 7.5", () => {
    const n = normalizeSpokenSizes("साढ़े सात");
    expect(n.text).toContain("7.5");
  });

  it("inch conversion is visible", () => {
    const n = normalizeSpokenSizes("two inch");
    expect(n.conversions[0]?.mm).toBe(50.8);
    expect(n.conversions[0]?.note).toContain("25.4");
  });

  it("matcher accepts spoken english sizes", () => {
    const res = matchText("thirty five by fifty five by seven");
    expect(res.type).toBe("results");
    if (res.type === "results") expect(res.state).toBe("exact_dimensional_match");
  });

  it("strips Marathi/Hindi/English fillers and parses sizes", () => {
    const phrases = [
      "मला ऑइल सील 35 बाय 55 बाय 7 हवा",
      "मला oil seal 35 by 55 by 7 हवा",
      "मला ऑइल सील पस्तीस बाय पंचावन्न बाय सात पाहिजे",
      "मुझे ऑयल सील पैंतीस बाई पचपन बाई सात चाहिए",
      "I need oil seal 35 by 55 by 7",
    ];
    for (const phrase of phrases) {
      expect(dims(phrase), phrase).toMatchObject({ id_mm: 35, od_mm: 55, width_mm: 7 });
    }
  });
});
