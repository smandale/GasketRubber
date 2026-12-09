import { describe, expect, it } from "vitest";
import { matchText } from "./matcher";

describe("matchText four states (demo catalogue)", () => {
  it("returns ask when a dimension is missing", () => {
    const res = matchText("oil seal 35x55");
    expect(res.type).toBe("ask");
    if (res.type === "ask") {
      expect(res.missing_fields).toContain("width_mm");
      expect(res.messages.some((m) => m.key === "ask.please_give_width")).toBe(true);
    }
  });

  it("oil seal 35 x 55 x 7 → EX-0001 NBR and EX-0005 FKM exact; checklist; not substitute", () => {
    const res = matchText("oil seal 35 x 55 x 7");
    expect(res.type).toBe("results");
    if (res.type !== "results") return;
    expect(res.state).toBe("exact_dimensional_match");
    const ids = res.results.map((r) => r.product_id);
    expect(ids).toContain("EX-0001");
    expect(ids).toContain("EX-0005");
    const pair = res.results.filter((r) => r.product_id === "EX-0001" || r.product_id === "EX-0005");
    expect(pair).toHaveLength(2);
    for (const r of pair) {
      expect(r.verification_checklist.length).toBeGreaterThan(0);
      expect(r.label_key).toBeUndefined();
      expect(r.data_origin).toBe("DEMO_SYNTHETIC");
      expect(r.image_label).toContain("Illustration");
      expect(r.missing_fields).toEqual(
        expect.arrayContaining(["temperature", "fluid", "speed", "pressure"]),
      );
    }
  });

  it("oil seal 35 x 55 x 6 → candidate for review, NOT a confirmed fit", () => {
    const res = matchText("oil seal 35 x 55 x 6");
    expect(res.type).toBe("results");
    if (res.type !== "results") return;
    expect(res.state).toBe("candidate_for_review");
    expect(res.results.every((r) => r.label_key === "result.not_confirmed_fit")).toBe(true);
  });

  it("no size → ask", () => {
    const res = matchText("I need an oil seal please");
    expect(res.type).toBe("ask");
  });

  it("size not in data → no confirmed match", () => {
    const res = matchText("99x98x97");
    expect(res.type).toBe("results");
    if (res.type === "results") {
      expect(res.state).toBe("no_confirmed_match");
      expect(res.results).toEqual([]);
    }
  });

  it("Mujhe Hinglish → Hindi ask for width; ID 35 OD 557", () => {
    const res = matchText("Mujhe Oil seal de do bus 35 Mein 557");
    expect(res.type).toBe("ask");
    if (res.type === "ask") {
      expect(res.detected_language).toBe("hi");
      expect(res.query).toMatchObject({ id_mm: 35, od_mm: 557, width_mm: null });
      expect(res.missing_fields).toEqual(["width_mm"]);
      expect(res.messages[0]?.key).toBe("ask.please_give_width");
    }
  });
});
