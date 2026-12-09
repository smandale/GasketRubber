import { describe, expect, it } from "vitest";
import { detectLanguage } from "./detectLanguage";
import { matchText } from "./matcher";
import { normalizeSpokenSizes } from "./normalize";

describe("any-format size input", () => {
  it('"Oil seal by panchawan" → one unlabelled 55; ask which; no slots', () => {
    const n = normalizeSpokenSizes("Oil seal by panchawan");
    expect(n.slots).toEqual({ id_mm: null, od_mm: null, width_mm: null });
    expect(n.unassigned).toEqual([{ value: 55, raw: "panchawan" }]);
    expect(n.askWhich).toBe(true);
  });

  it('"oil seal 35 x 55 x 7" → order 35/55/7 with please confirm', () => {
    const n = normalizeSpokenSizes("oil seal 35 x 55 x 7");
    expect(n.slots).toEqual({ id_mm: 35, od_mm: 55, width_mm: 7 });
    expect(n.needsConfirm).toBe(true);
    expect(n.slotMeta.id.sourceLabel).toContain("please confirm");
  });

  it('"35 55 7" → order with please confirm', () => {
    const n = normalizeSpokenSizes("35 55 7");
    expect(n.slots).toEqual({ id_mm: 35, od_mm: 55, width_mm: 7 });
    expect(n.needsConfirm).toBe(true);
  });

  it('"width 7 ID 35 OD 55" → labels; no confirm', () => {
    const n = normalizeSpokenSizes("width 7 ID 35 OD 55");
    expect(n.slots).toEqual({ id_mm: 35, od_mm: 55, width_mm: 7 });
    expect(n.needsConfirm).toBe(false);
    expect(n.slotMeta.id.source).toBe("label");
  });

  it('"आयडी ३५ ओडी ५५ रुंदी ७" → labeled 35/55/7', () => {
    const n = normalizeSpokenSizes("आयडी ३५ ओडी ५५ रुंदी ७");
    expect(n.slots).toEqual({ id_mm: 35, od_mm: 55, width_mm: 7 });
    expect(n.slotMeta.id.source).toBe("label");
  });

  it('"पस्तीस बाय पंचावन्न बाय सात" → 35/55/7', () => {
    expect(normalizeSpokenSizes("पस्तीस बाय पंचावन्न बाय सात").slots).toEqual({
      id_mm: 35,
      od_mm: 55,
      width_mm: 7,
    });
  });

  it('"paintis by panchawan by saat" → 35/55/7', () => {
    expect(normalizeSpokenSizes("paintis by panchawan by saat").slots).toEqual({
      id_mm: 35,
      od_mm: 55,
      width_mm: 7,
    });
  });

  it('STT noisy "thirty fie by fifty five by seven" → 35/55/7 (not shifted 55/7)', () => {
    const n = normalizeSpokenSizes("oil seal thirty fie by fifty five by seven");
    expect(n.slots).toEqual({ id_mm: 35, od_mm: 55, width_mm: 7 });
    expect(n.askWhich).toBe(false);
  });

  it('STT noisy "pastish by panchavan by sat" → 35/55/7 (not shifted 55/7)', () => {
    const n = normalizeSpokenSizes("bhai pastish by panchavan by sat wala");
    expect(n.slots).toEqual({ id_mm: 35, od_mm: 55, width_mm: 7 });
    expect(n.askWhich).toBe(false);
  });

  it('"sade sat" → 7.5', () => {
    const n = normalizeSpokenSizes("sade sat");
    expect(n.unassigned.some((u) => u.value === 7.5)).toBe(true);
    expect(n.text).toContain("7.5");
  });

  it('"35.5 by 55 by 7 mm" → 35.5/55/7', () => {
    expect(normalizeSpokenSizes("35.5 by 55 by 7 mm").slots).toEqual({
      id_mm: 35.5,
      od_mm: 55,
      width_mm: 7,
    });
  });

  it('"2 inch by 3 inch by 0.5 inch" → conversion in range', () => {
    const n = normalizeSpokenSizes("2 inch by 3 inch by 0.5 inch");
    expect(n.slots).toEqual({ id_mm: 50.8, od_mm: 76.2, width_mm: 12.7 });
    expect(n.conversions.length).toBeGreaterThanOrEqual(3);
  });

  it('"5000 by 55 by 7" → ID unknown, OD 55, width 7, order ask', () => {
    const n = normalizeSpokenSizes("5000 by 55 by 7");
    expect(n.slots).toEqual({ id_mm: null, od_mm: 55, width_mm: 7 });
    expect(n.unclear).toContain("5000");
    expect(n.needsConfirm).toBe(true);
  });

  it('"oil seal NBR 35 by 55 by 7" → sizes + material extra', () => {
    const n = normalizeSpokenSizes("oil seal NBR 35 by 55 by 7");
    expect(n.slots).toEqual({ id_mm: 35, od_mm: 55, width_mm: 7 });
    expect(n.extras.material).toContain("NBR");
  });

  it('"xyzzy 35 by 55 by 7" → outside word ignored (grey); sizes ok', () => {
    const n = normalizeSpokenSizes("xyzzy 35 by 55 by 7");
    expect(n.slots).toEqual({ id_mm: 35, od_mm: 55, width_mm: 7 });
    expect(n.ignored).toContain("xyzzy");
    expect(n.unknowns).not.toContain("xyzzy");
  });

  it('language for "Oil seal by panchawan" uses Marathi markers', () => {
    const d = detectLanguage("Oil seal by panchawan");
    expect(d.language).toBe("mr");
    const n = normalizeSpokenSizes("Oil seal by panchawan");
    expect(n.tokenLanguage).toBe("mr");
  });

  it("matcher asks when only panchawan is known", () => {
    const res = matchText("Oil seal by panchawan");
    expect(res.type).toBe("ask");
    if (res.type === "ask") {
      expect(res.query).toMatchObject({ id_mm: null, od_mm: null, width_mm: null });
    }
  });

  it("matcher finds exact for oil seal 35 x 55 x 7", () => {
    const res = matchText("oil seal 35 x 55 x 7");
    expect(res.type).toBe("results");
    if (res.type === "results") {
      expect(res.state).toBe("exact_dimensional_match");
      expect(res.query).toMatchObject({ id_mm: 35, od_mm: 55, width_mm: 7 });
    }
  });
});
