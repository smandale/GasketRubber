import { describe, expect, it } from "vitest";
import { matchText } from "./matcher";
import { normalizeSpokenSizes, pickBestTranscript } from "./normalize";
import { parseQuery } from "./parseQuery";

function dims(raw: string) {
  const n = normalizeSpokenSizes(raw);
  return { ...n.slots, normalize: n };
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

  it("inch conversion is visible when in range", () => {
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

  it('"Mala Oil seal 35257 inch" → no dimensions, 35257 unclear, no inch conversion', () => {
    const n = normalizeSpokenSizes("Mala Oil seal 35257 inch");
    const q = parseQuery(n.text);
    expect(n.unclear).toContain("35257");
    expect(n.conversions).toHaveLength(0);
    expect(q.id_mm).toBeNull();
    expect(q.od_mm).toBeNull();
    expect(q.width_mm).toBeNull();
  });

  it('"Mala oil seal 35 by 55 by 7" → ID 35, OD 55, width 7', () => {
    expect(dims("Mala oil seal 35 by 55 by 7")).toMatchObject({
      id_mm: 35,
      od_mm: 55,
      width_mm: 7,
    });
  });

  it('"oil seal 35 buy 55 buy 7" → 35, 55, 7', () => {
    expect(dims("oil seal 35 buy 55 buy 7")).toMatchObject({
      id_mm: 35,
      od_mm: 55,
      width_mm: 7,
    });
  });

  it('"oil seal 35 bye 55 bye 7" → 35, 55, 7', () => {
    expect(dims("oil seal 35 bye 55 bye 7")).toMatchObject({
      id_mm: 35,
      od_mm: 55,
      width_mm: 7,
    });
  });

  it('"3 inch by 4 inch by 1 inch" → 76.2, 101.6, 25.4 with conversion shown', () => {
    const n = normalizeSpokenSizes("3 inch by 4 inch by 1 inch");
    const q = parseQuery(n.text);
    expect(q).toMatchObject({ id_mm: 76.2, od_mm: 101.6, width_mm: 25.4 });
    expect(n.conversions.length).toBeGreaterThanOrEqual(3);
    expect(n.conversions.some((c) => c.mm === 76.2)).toBe(true);
  });

  it('"5000 by 55 by 7" → 5000 unclear, 55 and 7 kept, ID missing', () => {
    const n = normalizeSpokenSizes("5000 by 55 by 7");
    const q = parseQuery(n.text);
    expect(n.unclear).toContain("5000");
    expect(q.id_mm).toBeNull();
    expect(q.od_mm).toBe(55);
    expect(q.width_mm).toBe(7);
  });

  it("misheard Marathi keeps Width=7; ID/OD unknown; unclear listed", () => {
    const n = normalizeSpokenSizes("मला oil sell बसतेस बाहेर पचवत बाहेर सात");
    expect(n.slots).toEqual({ id_mm: null, od_mm: null, width_mm: 7 });
    expect(n.unclear).toEqual(["बसतेस", "पचवत"]);
  });

  it("pickBestTranscript prefers alternative with three valid slots", () => {
    const picked = pickBestTranscript([
      "मला oil sell बसतेस बाहेर पचवत बाहेर सात",
      "मला oil seal 35 बाय 55 बाय 7",
    ]);
    expect(picked.index).toBe(1);
    expect(picked.result.slots).toEqual({ id_mm: 35, od_mm: 55, width_mm: 7 });
  });

  it('"35 by 55 by unclear" → ID 35, OD 55, Width unknown', () => {
    const n = normalizeSpokenSizes("35 by 55 by unclear");
    expect(n.slots).toEqual({ id_mm: 35, od_mm: 55, width_mm: null });
    expect(n.unclear).toContain("unclear");
  });

  it("बाहेर in a normal sentence with no number pattern is ignored", () => {
    const n = normalizeSpokenSizes("मला बाहेर जायचे");
    expect(n.slots).toEqual({ id_mm: null, od_mm: null, width_mm: null });
    expect(n.unclear).not.toContain("बाहेर");
  });
});
