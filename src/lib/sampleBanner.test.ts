import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { filterCatalogueForBuyer, SAMPLE_BANNER_ACTIVE } from "./sampleBanner";

describe("sample banner catalogue gate", () => {
  it("banner on does not filter the working catalogue", () => {
    const rows = [
      { product_id: "EX-1", data_origin: "DEMO_SYNTHETIC" },
      { product_id: "REAL-1", data_origin: "SUPPLIER" },
      { product_id: "SAMPLE-1", data_origin: "SAMPLE" },
    ];
    const out = filterCatalogueForBuyer(rows, true);
    expect(out.map((r) => r.product_id)).toEqual([
      "EX-1",
      "REAL-1",
      "SAMPLE-1",
    ]);
  });

  it("banner off still returns the working catalogue (filter is pass-through)", () => {
    const rows = [
      { product_id: "EX-1", data_origin: "DEMO_SYNTHETIC" },
      { product_id: "REAL-1", data_origin: "SUPPLIER" },
    ];
    const out = filterCatalogueForBuyer(rows, false);
    expect(out.map((r) => r.product_id)).toEqual(["EX-1", "REAL-1"]);
  });

  it("buyer page shows sample banner only when SAMPLE_BANNER_ACTIVE", () => {
    expect(SAMPLE_BANNER_ACTIVE).toBe(true);
    const page = readFileSync(resolve(__dirname, "../app/page.tsx"), "utf8");
    expect(page).toContain("SAMPLE_BANNER_ACTIVE");
    expect(page).toContain("sample_banner");
  });
});

describe("catalogue seed / remove (static)", () => {
  it("shared seed lib uses SUPABASE_* with DEMO_* aliases and tags DEMO_SYNTHETIC", () => {
    const lib = readFileSync(
      resolve(__dirname, "demo/seedDemoCatalogue.ts"),
      "utf8",
    );
    expect(lib).toContain("SUPABASE_URL");
    expect(lib).toContain("DEMO_SUPABASE_URL");
    expect(lib).toContain('CATALOGUE_DATA_ORIGIN = "DEMO_SYNTHETIC"');
    expect(lib).not.toContain("DEMO_ALLOW_SAME_PROJECT");
  });

  it("API seed-catalogue route is disabled for browser (CLI only)", () => {
    const route = readFileSync(
      resolve(__dirname, "../app/api/seed-catalogue/route.ts"),
      "utf8",
    );
    expect(route).toContain("browser_seed_disabled");
    expect(route).toContain("410");
    expect(route).not.toContain("runDemoSeed");
    expect(route).not.toContain("createDemoSeedClient");
  });

  it("CLI seed script uses shared lib", () => {
    const src = readFileSync(
      resolve(__dirname, "../../scripts/seed-demo.ts"),
      "utf8",
    );
    expect(src).toContain("runDemoSeed");
    expect(src).toContain("SUPABASE_URL");
  });

  it("remove-demo requires DEMO_CONFIRM_REMOVE and is not auto-run", () => {
    const src = readFileSync(
      resolve(__dirname, "../../scripts/remove-demo.ts"),
      "utf8",
    );
    expect(src).toContain("DEMO_CONFIRM_REMOVE");
    expect(src).toContain('data_origin", "DEMO_SYNTHETIC"');
    expect(src).toContain("SUPABASE_URL");
    const pkg = JSON.parse(
      readFileSync(resolve(__dirname, "../../package.json"), "utf8"),
    ) as { scripts: Record<string, string> };
    expect(pkg.scripts["remove:demo"]).toBe("tsx scripts/remove-demo.ts");
  });
});
