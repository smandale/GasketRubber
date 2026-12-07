import { describe, expect, it } from "vitest";
import { matchText } from "./matcher";

describe("matchText four states", () => {
  it("returns ask when a dimension is missing", () => {
    const res = matchText("oil seal 35x55");
    expect(res.type).toBe("ask");
    if (res.type === "ask") {
      expect(res.missing_fields).toContain("width_mm");
    }
  });

  it("returns exact dimensional match", () => {
    const res = matchText("oil seal 35x55x7");
    expect(res.type).toBe("results");
    if (res.type === "results") {
      expect(res.state).toBe("exact_dimensional_match");
      expect(res.results.length).toBeGreaterThan(0);
      expect(res.results.every((r) => r.product_id.startsWith("SAMPLE-"))).toBe(true);
    }
  });

  it("returns verified alternative when near-size has evidence", () => {
    // SAMPLE-ROS-004 is 35x55x8 with cross_reference + datasheet
    const near = matchText("35x55x7");
    // that is exact for 001; use width off-by-1 against 004 only path:
    const res = matchText("35x55x9");
    expect(res.type).toBe("results");
    if (res.type === "results") {
      expect(res.state).toBe("verified_alternative");
      expect(
        res.results.every((r) => r.evidence.cross_reference_id || r.evidence.datasheet_id),
      ).toBe(true);
      expect(res.results.every((r) => r.differences.length > 0)).toBe(true);
    }
  });

  it("labels near-size without evidence as candidate, not a substitute", () => {
    // SAMPLE-ROS-003 is 35x56x7 (1 mm OD) with no evidence
    const res = matchText("35x55x7");
    // exact exists for 001; query a size near 003 only:
    const near = matchText("35x56x7");
    expect(near.type).toBe("results");
    if (near.type === "results") {
      // 35x56x7 is exact for 003
      expect(near.state).toBe("exact_dimensional_match");
    }
    const candidateQuery = matchText("35x57x7");
    expect(candidateQuery.type).toBe("results");
    if (candidateQuery.type === "results") {
      expect(candidateQuery.state).toBe("candidate_for_review");
      expect(
        candidateQuery.results.every((r) => r.label_key === "result.not_confirmed_fit"),
      ).toBe(true);
      expect(
        candidateQuery.results.every((r) => r.allowed_actions.includes("technical_review")),
      ).toBe(true);
    }
  });

  it("keeps null material as missing_fields (null stays null)", () => {
    const res = matchText("50x70x10");
    expect(res.type).toBe("results");
    if (res.type === "results") {
      expect(res.state).toBe("exact_dimensional_match");
      const row = res.results.find((r) => r.product_id === "SAMPLE-ROS-005");
      expect(row?.missing_fields).toContain("material");
    }
  });

  it("returns no confirmed match when nothing is near", () => {
    const res = matchText("99x98x97");
    expect(res.type).toBe("results");
    if (res.type === "results") {
      expect(res.state).toBe("no_confirmed_match");
      expect(res.results).toEqual([]);
    }
  });
});
