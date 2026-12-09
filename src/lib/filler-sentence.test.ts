import { describe, expect, it } from "vitest";
import { detectLanguage } from "./detectLanguage";
import { normalizeSpokenSizes } from "./normalize";

describe("filler sentences: find size run first", () => {
  it("Roman Marathi sentence → 35/55/7, please confirm, ignored words, lang mr", () => {
    const raw = "mala oil seal hawe ahet ani tyanchi size ahe 35 by 55 by 7";
    const n = normalizeSpokenSizes(raw);
    expect(n.slots).toEqual({ id_mm: 35, od_mm: 55, width_mm: 7 });
    expect(n.needsConfirm).toBe(true);
    expect(n.unclear).toEqual([]);
    expect(n.ignored.length).toBeGreaterThan(0);
    expect(n.ignored).toEqual(
      expect.arrayContaining(["mala", "hawe", "ahet", "tyanchi", "size", "ahe"]),
    );
    expect(detectLanguage(raw).language).toBe("mr");
  });

  it("Devanagari Marathi sentence → same sizes, language Marathi", () => {
    const raw = "मला ऑइल सील हवे आहेत आणि त्यांची साईज आहे 35 बाय 55 बाय 7";
    const n = normalizeSpokenSizes(raw);
    expect(n.slots).toEqual({ id_mm: 35, od_mm: 55, width_mm: 7 });
    expect(n.needsConfirm).toBe(true);
    expect(detectLanguage(raw).language).toBe("mr");
  });

  it("Roman Hindi sentence → same sizes, language Hindi", () => {
    const raw = "mujhe oil seal chahiye aur size hai 35 by 55 by 7";
    const n = normalizeSpokenSizes(raw);
    expect(n.slots).toEqual({ id_mm: 35, od_mm: 55, width_mm: 7 });
    expect(detectLanguage(raw).language).toBe("hi");
  });

  it("mala oil seal pahije, size 35 by 55 by 7 → same sizes", () => {
    expect(normalizeSpokenSizes("mala oil seal pahije, size 35 by 55 by 7").slots).toEqual({
      id_mm: 35,
      od_mm: 55,
      width_mm: 7,
    });
  });

  it("numbers in the middle still parse", () => {
    expect(normalizeSpokenSizes("mala 35 by 55 by 7 chi oil seal pahije").slots).toEqual({
      id_mm: 35,
      od_mm: 55,
      width_mm: 7,
    });
  });

  it("labeled with ani before width → labels, no confirm", () => {
    const n = normalizeSpokenSizes("oil seal hawe ahe, ID 35, OD 55 ani width 7");
    expect(n.slots).toEqual({ id_mm: 35, od_mm: 55, width_mm: 7 });
    expect(n.needsConfirm).toBe(false);
    expect(n.slotMeta.id.source).toBe("label");
  });

  it("35 ani 55 ani 7 → ani between numbers is a separator", () => {
    expect(normalizeSpokenSizes("35 ani 55 ani 7").slots).toEqual({
      id_mm: 35,
      od_mm: 55,
      width_mm: 7,
    });
  });

  it("two size runs → ask which; do not pick one", () => {
    const n = normalizeSpokenSizes("35 by 55 by 7 ani 40 by 60 by 8");
    expect(n.multipleRuns).toBe(true);
    expect(n.sizeRuns).toHaveLength(2);
    expect(n.slots).toEqual({ id_mm: null, od_mm: null, width_mm: null });
  });

  it("ani before the numbers is ignored; two-number run", () => {
    const n = normalizeSpokenSizes("mala oil seal hawe ahet ani 35 by 55");
    expect(n.slots).toEqual({ id_mm: 35, od_mm: 55, width_mm: null });
    expect(n.ignored).toEqual(expect.arrayContaining(["ani", "mala", "hawe", "ahet"]));
  });

  it("unknown inside the run is reported, not guessed", () => {
    // "sat" alone is a reviewed dictionary spelling of 7; use a non-entry to assert no guessing
    const n = normalizeSpokenSizes("oil seal 35 by sevn");
    expect(n.slots.id_mm).toBe(35);
    expect(n.slots.od_mm).toBeNull();
    expect(n.unclear).toContain("sevn");
    expect(n.unknowns).toContain("sevn");
  });

  it("Hinglish 'de do' does not become size 2; digits still parse; lang hi", () => {
    const raw = "Mujhe Oil seal de do bus 35 Mein 557";
    const n = normalizeSpokenSizes(raw);
    expect(n.slots).toEqual({ id_mm: null, od_mm: null, width_mm: null });
    expect(n.unassigned.map((u) => u.value).sort((a, b) => a - b)).toEqual([35, 557]);
    expect(n.askWhich).toBe(true);
    expect(n.slots.id_mm).not.toBe(2);
    expect(detectLanguage(raw).language).toBe("hi");
  });

  it("roman 'do' still means 2 when it is in a size run", () => {
    expect(normalizeSpokenSizes("do by 55 by 7").slots).toEqual({
      id_mm: 2,
      od_mm: 55,
      width_mm: 7,
    });
  });

  it("Hinglish with full size run still yields 35/55/7", () => {
    const n = normalizeSpokenSizes("Mujhe Oil seal de do bus 35 by 55 by 7");
    expect(n.slots).toEqual({ id_mm: 35, od_mm: 55, width_mm: 7 });
    expect(detectLanguage("Mujhe Oil seal de do bus 35 by 55 by 7").language).toBe("hi");
  });
});
