import { describe, expect, it } from "vitest";
import { missingDimensions, parseQuery } from "./parseQuery";

describe("parseQuery", () => {
  it("parses 35x55x7", () => {
    expect(parseQuery("35x55x7")).toEqual({
      id_mm: 35,
      od_mm: 55,
      width_mm: 7,
      raw_text: "35x55x7",
    });
  });

  it("parses spaced x", () => {
    expect(parseQuery("35 x 55 x 7").width_mm).toBe(7);
  });

  it("parses star separators", () => {
    expect(parseQuery("35*55*7")).toMatchObject({ id_mm: 35, od_mm: 55, width_mm: 7 });
  });

  it("parses by", () => {
    expect(parseQuery("35 by 55 by 7")).toMatchObject({ id_mm: 35, od_mm: 55, width_mm: 7 });
  });

  it("parses labeled ID OD width", () => {
    expect(parseQuery("ID 35 OD 55 width 7")).toMatchObject({
      id_mm: 35,
      od_mm: 55,
      width_mm: 7,
    });
  });

  it("parses Devanagari digits and separators", () => {
    expect(parseQuery("३५ x ५५ x ७")).toMatchObject({ id_mm: 35, od_mm: 55, width_mm: 7 });
    expect(parseQuery("३५ बाई ५५ बाई ७")).toMatchObject({ id_mm: 35, od_mm: 55, width_mm: 7 });
    expect(parseQuery("३५ गुणिले ५५ गुणिले ७")).toMatchObject({
      id_mm: 35,
      od_mm: 55,
      width_mm: 7,
    });
  });

  it("does not assign one or two unlabelled numbers (ask which dimension)", () => {
    const q = parseQuery("oil seal 35x55");
    expect(q).toMatchObject({ id_mm: null, od_mm: null, width_mm: null });
    expect(missingDimensions(q)).toEqual(["id_mm", "od_mm", "width_mm"]);
  });

  it("parses space-separated triple without x", () => {
    expect(parseQuery("oil seal 35 55 7")).toMatchObject({
      id_mm: 35,
      od_mm: 55,
      width_mm: 7,
    });
  });
});
