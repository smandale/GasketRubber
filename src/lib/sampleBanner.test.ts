import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { filterCatalogueForBuyer, SAMPLE_BANNER_ACTIVE } from "./sampleBanner";

describe("sample banner catalogue gate", () => {
  it("with banner on, only DEMO_SYNTHETIC rows are returned", () => {
    const rows = [
      { product_id: "EX-1", data_origin: "DEMO_SYNTHETIC" },
      { product_id: "REAL-1", data_origin: "SUPPLIER" },
      { product_id: "SAMPLE-1", data_origin: "SAMPLE" },
    ];
    const out = filterCatalogueForBuyer(rows, true);
    expect(out.map((r) => r.product_id)).toEqual(["EX-1"]);
  });

  it("with banner off, demo rows are excluded", () => {
    const rows = [
      { product_id: "EX-1", data_origin: "DEMO_SYNTHETIC" },
      { product_id: "REAL-1", data_origin: "SUPPLIER" },
      { product_id: "SAMPLE-1", data_origin: "SAMPLE" },
    ];
    const out = filterCatalogueForBuyer(rows, false);
    expect(out.map((r) => r.product_id).sort()).toEqual(["REAL-1", "SAMPLE-1"]);
  });

  it("buyer page shows sample banner only when SAMPLE_BANNER_ACTIVE", () => {
    expect(SAMPLE_BANNER_ACTIVE).toBe(true);
    const page = readFileSync(resolve(__dirname, "../app/page.tsx"), "utf8");
    expect(page).toContain("SAMPLE_BANNER_ACTIVE");
    expect(page).toContain("sample_banner");
  });
});

describe("demo seed / remove scripts (static)", () => {
  it("shared seed lib tags DEMO_SYNTHETIC and gates same-project", () => {
    const lib = readFileSync(
      resolve(__dirname, "demo/seedDemoCatalogue.ts"),
      "utf8",
    );
    expect(lib).toContain("DEMO_ALLOW_SAME_PROJECT");
    expect(lib).toContain('DATA_ORIGIN = "DEMO_SYNTHETIC"');
    expect(lib).toContain("missing_DEMO_SUPABASE_URL");
  });

  it("API seed route requires header and DEMO_ALLOW_SAME_PROJECT", () => {
    const route = readFileSync(
      resolve(__dirname, "../app/api/demo/seed/route.ts"),
      "utf8",
    );
    expect(route).toContain("x-demo-seed");
    expect(route).toContain("requireAllowSame: true");
    expect(route).toContain("already_seeded");
    expect(route).not.toContain("DEMO_SUPABASE_SERVICE_ROLE_KEY}");
  });

  it("CLI seed script uses shared lib and prints counts only", () => {
    const src = readFileSync(resolve(__dirname, "../../scripts/seed-demo.ts"), "utf8");
    expect(src).toContain("runDemoSeed");
    expect(src).toContain("Missing env name: DEMO_SUPABASE_URL");
  });

  it("remove-demo requires DEMO_CONFIRM_REMOVE and is not auto-run", () => {
    const src = readFileSync(resolve(__dirname, "../../scripts/remove-demo.ts"), "utf8");
    expect(src).toContain("DEMO_CONFIRM_REMOVE");
    expect(src).toContain('data_origin", "DEMO_SYNTHETIC"');
    expect(src).toContain("before");
    expect(src).toContain("after");
    const pkg = JSON.parse(
      readFileSync(resolve(__dirname, "../../package.json"), "utf8"),
    ) as { scripts: Record<string, string> };
    expect(pkg.scripts["remove:demo"]).toBe("tsx scripts/remove-demo.ts");
  });
});
