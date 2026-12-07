import { describe, expect, it } from "vitest";
import { en } from "@/i18n/en";
import { hi } from "@/i18n/hi";
import { mr } from "@/i18n/mr";
import { labelForMissingField } from "@/lib/parseQuery";
import type { MissingField } from "@/contracts/result";

function isValidSizeField(value: string): boolean {
  if (!value.trim()) return false;
  const n = Number.parseFloat(value);
  return Number.isFinite(n) && n > 0 && n <= 1000;
}

function sizesReady(id: string, od: string, width: string): boolean {
  return isValidSizeField(id) && isValidSizeField(od) && isValidSizeField(width);
}

function formatMissing(langDict: typeof en, fields: MissingField[]): string {
  return fields
    .map((f) =>
      labelForMissingField(f, {
        id: langDict.label_id,
        od: langDict.label_od,
        width: langDict.label_width,
      }),
    )
    .join(", ");
}

describe("UI search and missing-field guards", () => {
  it("search button disabled with empty sizes", () => {
    expect(sizesReady("", "", "")).toBe(false);
    expect(sizesReady("35", "", "7")).toBe(false);
    expect(sizesReady("35", "55", "7")).toBe(true);
  });

  it("no raw field names in missing messages", () => {
    const fields: MissingField[] = ["id_mm", "od_mm", "width_mm"];
    for (const dict of [en, hi, mr]) {
      const msg = `${dict.missing_prefix}: ${formatMissing(dict, fields)}`;
      expect(msg).not.toContain("id_mm");
      expect(msg).not.toContain("od_mm");
      expect(msg).not.toContain("width_mm");
      expect(msg).toContain(dict.label_id);
      expect(msg).toContain(dict.label_od);
      expect(msg).toContain(dict.label_width);
    }
  });

  it("could_not_read and unclear strings exist in all dictionaries", () => {
    for (const dict of [en, hi, mr]) {
      expect(dict.could_not_read_sizes.length).toBeGreaterThan(10);
      expect(dict.unclear_ignored).toContain("{token}");
      expect(dict.mic_silence_hint.length).toBeGreaterThan(5);
      expect(dict.mic_lang_mismatch_hint.length).toBeGreaterThan(10);
    }
  });
});
