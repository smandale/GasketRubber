/**
 * Shared DEMO catalogue seed (CLI + POST /api/demo/seed).
 * Never logs or returns secret values.
 */
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import * as XLSX from "xlsx";

export type DemoSeedCounts = {
  upserted_products: number;
  products_total: number | null;
  demo_synthetic: number | null;
  with_image_id: number | null;
};

export type DemoSeedEnvError =
  | "missing_DEMO_SUPABASE_URL"
  | "missing_DEMO_SUPABASE_SERVICE_ROLE_KEY"
  | "missing_DEMO_ALLOW_SAME_PROJECT"
  | "refusing_live_url_without_allow"
  | "only_SUPABASE_URL_set";

export type DemoSeedEnv = {
  demoUrl: string;
  demoKey: string;
  allowSame: boolean;
  sameAsLive: boolean;
};

const DATA_ORIGIN = "DEMO_SYNTHETIC";
const SOURCE_DOCUMENT = "Synthetic demo entry - no real datasheet";
const MANUFACTURER = "DEMO Manufacturer - replace with real supplier";

export function resolveDemoSeedEnv(options?: {
  /** API one-shot path requires DEMO_ALLOW_SAME_PROJECT=true always. */
  requireAllowSame?: boolean;
}): { ok: true; env: DemoSeedEnv } | { ok: false; error: DemoSeedEnvError } {
  const demoUrl = (process.env.DEMO_SUPABASE_URL ?? "").trim();
  const demoKey = (process.env.DEMO_SUPABASE_SERVICE_ROLE_KEY ?? "").trim();
  const liveUrl = (process.env.SUPABASE_URL ?? "").trim();
  const allowSame =
    (process.env.DEMO_ALLOW_SAME_PROJECT ?? "").trim().toLowerCase() === "true";

  if (!demoUrl && liveUrl) {
    return { ok: false, error: "only_SUPABASE_URL_set" };
  }
  if (!demoUrl) return { ok: false, error: "missing_DEMO_SUPABASE_URL" };
  if (!demoKey) {
    return { ok: false, error: "missing_DEMO_SUPABASE_SERVICE_ROLE_KEY" };
  }
  if (options?.requireAllowSame && !allowSame) {
    return { ok: false, error: "missing_DEMO_ALLOW_SAME_PROJECT" };
  }

  const sameAsLive = Boolean(liveUrl && demoUrl === liveUrl);
  if (sameAsLive && !allowSame) {
    return { ok: false, error: "refusing_live_url_without_allow" };
  }

  return {
    ok: true,
    env: { demoUrl, demoKey, allowSame, sameAsLive },
  };
}

export function createDemoSeedClient(env: DemoSeedEnv): SupabaseClient {
  return createClient(env.demoUrl, env.demoKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

function imageIdsFromMap(): string[] {
  const mapPath = resolve(
    process.cwd(),
    "public/samples/Industrial_Seals_Image_Library/Product_Image_Mapping.csv",
  );
  if (!existsSync(mapPath)) return [];
  return readFileSync(mapPath, "utf8")
    .trim()
    .split(/\r?\n/)
    .slice(1)
    .map((line) => line.split(",")[0]?.trim())
    .filter((id): id is string => Boolean(id));
}

function imageIdForIndex(imageIds: string[], i: number): string | null {
  if (!imageIds.length) return null;
  return imageIds[i % imageIds.length] ?? null;
}

function loadWorkbook() {
  const xlsxPath = resolve(process.cwd(), "data/seed/demo-catalogue.xlsx");
  if (!existsSync(xlsxPath)) {
    throw new Error("Missing data/seed/demo-catalogue.xlsx");
  }
  return XLSX.read(readFileSync(xlsxPath));
}

function buildProducts(
  catalog: Array<Record<string, unknown>>,
  imageIds: string[],
) {
  return catalog.map((r, i) => ({
    record_id: String(r.Record_ID),
    product_family: r.Product_Family != null ? String(r.Product_Family) : null,
    product_type: r.Product_Type != null ? String(r.Product_Type) : null,
    seal_design: r.Seal_Design != null ? String(r.Seal_Design) : null,
    id_mm: r.Inner_Diameter_mm != null ? Number(r.Inner_Diameter_mm) : null,
    od_mm: r.Outer_Diameter_mm != null ? Number(r.Outer_Diameter_mm) : null,
    width_mm:
      r.Width_or_Cross_Section_mm != null
        ? Number(r.Width_or_Cross_Section_mm)
        : null,
    dimension_format:
      r.Dimension_Format != null ? String(r.Dimension_Format) : null,
    material_code: r.Material != null ? String(r.Material) : null,
    material_grade: r.Material_Grade != null ? String(r.Material_Grade) : null,
    hardness_shore_a:
      r.Hardness_Shore_A != null ? String(r.Hardness_Shore_A) : null,
    application: r.Application != null ? String(r.Application) : null,
    equipment_type: r.Equipment_Type != null ? String(r.Equipment_Type) : null,
    fluid_medium: r.Fluid_Medium != null ? String(r.Fluid_Medium) : null,
    min_temp_c: r.Min_Temperature_C != null ? Number(r.Min_Temperature_C) : null,
    max_temp_c: r.Max_Temperature_C != null ? Number(r.Max_Temperature_C) : null,
    max_pressure_bar:
      r.Max_Pressure_bar != null ? Number(r.Max_Pressure_bar) : null,
    max_surface_speed_m_s:
      r.Max_Surface_Speed_m_s != null ? Number(r.Max_Surface_Speed_m_s) : null,
    motion: r.Rotation_or_Motion != null ? String(r.Rotation_or_Motion) : null,
    lip_or_profile: r.Lip_or_Profile != null ? String(r.Lip_or_Profile) : null,
    reinforcement:
      r.Reinforcement_or_Spring != null
        ? String(r.Reinforcement_or_Spring)
        : null,
    standard:
      r.Standard_or_Specification != null
        ? String(r.Standard_or_Specification)
        : null,
    manufacturer: MANUFACTURER,
    manufacturer_part_no:
      r.Manufacturer_Part_No != null ? String(r.Manufacturer_Part_No) : null,
    stock_status: r.Stock_Status != null ? String(r.Stock_Status) : null,
    source_document: SOURCE_DOCUMENT,
    compatibility_status:
      r.Compatibility_Status != null ? String(r.Compatibility_Status) : null,
    engineering_notes:
      r.Engineering_Notes != null ? String(r.Engineering_Notes) : null,
    data_origin: DATA_ORIGIN,
    example_record: r.Example_Record != null ? String(r.Example_Record) : null,
    image_id: imageIdForIndex(imageIds, i),
  }));
}

async function upsertChunk(
  client: SupabaseClient,
  table: string,
  rows: Record<string, unknown>[],
  onConflict: string,
): Promise<number> {
  if (!rows.length) return 0;
  const { error, count } = await client.from(table).upsert(rows, {
    onConflict,
    count: "exact",
  });
  if (error) throw new Error(`${table} upsert failed: ${error.message}`);
  return count ?? rows.length;
}

export async function countDemoProducts(
  client: SupabaseClient,
): Promise<Omit<DemoSeedCounts, "upserted_products">> {
  const { count: total } = await client
    .from("products")
    .select("*", { count: "exact", head: true });
  const { count: synth } = await client
    .from("products")
    .select("*", { count: "exact", head: true })
    .eq("data_origin", DATA_ORIGIN);
  const { count: withImage } = await client
    .from("products")
    .select("*", { count: "exact", head: true })
    .not("image_id", "is", null);
  return {
    products_total: total ?? null,
    demo_synthetic: synth ?? null,
    with_image_id: withImage ?? null,
  };
}

/** Run full DEMO_SYNTHETIC upsert from the workbook. Returns counts only. */
export async function runDemoSeed(
  client: SupabaseClient,
): Promise<DemoSeedCounts> {
  const wb = loadWorkbook();
  const imageIds = imageIdsFromMap();
  const catalog = XLSX.utils.sheet_to_json(wb.Sheets["Product_Catalog"]!, {
    defval: null,
  }) as Array<Record<string, unknown>>;

  const products = buildProducts(catalog, imageIds);
  // Hard guard: every product row must be DEMO_SYNTHETIC
  if (products.some((p) => p.data_origin !== DATA_ORIGIN)) {
    throw new Error("Refusing seed: non-DEMO_SYNTHETIC product rows");
  }

  const upserted = await upsertChunk(client, "products", products, "record_id");

  const materials = XLSX.utils.sheet_to_json(wb.Sheets["Material_Guide"]!, {
    defval: null,
  }) as Array<Record<string, unknown>>;
  await upsertChunk(
    client,
    "product_materials",
    materials.map((r) => ({
      material_code: String(r.Material_Code),
      material_name: r.Material_Name != null ? String(r.Material_Name) : null,
      typical_strengths:
        r.Typical_Strengths != null ? String(r.Typical_Strengths) : null,
      common_limitations:
        r.Common_Limitations_or_Cautions != null
          ? String(r.Common_Limitations_or_Cautions)
          : null,
      typical_use_cases:
        r.Typical_Use_Cases != null ? String(r.Typical_Use_Cases) : null,
      ai_rule: r.AI_Rule != null ? String(r.AI_Rule) : null,
      data_origin: DATA_ORIGIN,
    })),
    "material_code",
  );

  const types = XLSX.utils.sheet_to_json(wb.Sheets["Product_Type_Guide"]!, {
    defval: null,
  }) as Array<Record<string, unknown>>;
  await upsertChunk(
    client,
    "product_type_guide",
    types.map((r) => ({
      product_type: String(r.Product_Type),
      key_dimensions: r.Key_Dimensions != null ? String(r.Key_Dimensions) : null,
      motion: r.Motion != null ? String(r.Motion) : null,
      typical_design_fields:
        r.Typical_Design_Fields != null ? String(r.Typical_Design_Fields) : null,
      important_selection_inputs:
        r.Important_Selection_Inputs != null
          ? String(r.Important_Selection_Inputs)
          : null,
      data_origin: DATA_ORIGIN,
    })),
    "product_type",
  );

  const ops = XLSX.utils.sheet_to_json(wb.Sheets["Operating_Conditions"]!, {
    defval: null,
  }) as Array<Record<string, unknown>>;
  await upsertChunk(
    client,
    "operating_conditions",
    ops.map((r) => ({
      field_name: String(r.Field),
      meaning: r.Meaning != null ? String(r.Meaning) : null,
      expected_unit_or_format:
        r.Expected_Unit_or_Format != null
          ? String(r.Expected_Unit_or_Format)
          : null,
      required_for: r.Required_for != null ? String(r.Required_for) : null,
      validation_or_ai_behaviour:
        r.Validation_or_AI_Behaviour != null
          ? String(r.Validation_or_AI_Behaviour)
          : null,
      data_origin: DATA_ORIGIN,
    })),
    "field_name",
  );

  const compat = XLSX.utils.sheet_to_json(wb.Sheets["Compatibility_Matrix"]!, {
    defval: null,
  }) as Array<Record<string, unknown>>;
  const { error: cErr } = await client.from("compatibility_entries").upsert(
    compat.map((r) => ({
      material_code: r.Material_Code != null ? String(r.Material_Code) : null,
      fluid_or_media: r.Fluid_or_Media != null ? String(r.Fluid_or_Media) : null,
      temperature_min_c:
        r.Temperature_Min_C != null ? Number(r.Temperature_Min_C) : null,
      temperature_max_c:
        r.Temperature_Max_C != null ? Number(r.Temperature_Max_C) : null,
      compatibility: r.Compatibility != null ? String(r.Compatibility) : null,
      evidence_source:
        r.Evidence_Source != null ? String(r.Evidence_Source) : null,
      compound_grade: r.Compound_Grade != null ? String(r.Compound_Grade) : null,
      last_reviewed: r.Last_Reviewed != null ? String(r.Last_Reviewed) : null,
      notes: r.Notes != null ? String(r.Notes) : null,
      data_origin: DATA_ORIGIN,
    })),
  );
  if (cErr) throw new Error(`compatibility_entries failed: ${cErr.message}`);

  const examples = XLSX.utils.sheet_to_json(wb.Sheets["AI_Search_Training"]!, {
    defval: null,
  }) as Array<Record<string, unknown>>;
  await upsertChunk(
    client,
    "search_examples",
    examples.map((r) => ({
      training_id: r.Training_ID != null ? String(r.Training_ID) : null,
      customer_query:
        r.Customer_Query != null ? String(r.Customer_Query) : null,
      parsed_product_type:
        r.Parsed_Product_Type != null ? String(r.Parsed_Product_Type) : null,
      parsed_dimensions:
        r.Parsed_Dimensions != null ? String(r.Parsed_Dimensions) : null,
      parsed_material:
        r.Parsed_Material != null ? String(r.Parsed_Material) : null,
      parsed_application:
        r.Parsed_Application != null ? String(r.Parsed_Application) : null,
      parsed_fluid: r.Parsed_Fluid != null ? String(r.Parsed_Fluid) : null,
      parsed_temperature_c:
        r.Parsed_Temperature_C != null ? String(r.Parsed_Temperature_C) : null,
      parsed_pressure_bar:
        r.Parsed_Pressure_bar != null ? String(r.Parsed_Pressure_bar) : null,
      expected_ai_action:
        r.Expected_AI_Action != null ? String(r.Expected_AI_Action) : null,
      expected_response_or_followup:
        r.Expected_Response_or_Followup != null
          ? String(r.Expected_Response_or_Followup)
          : null,
      match_class: r.Match_Class != null ? String(r.Match_Class) : null,
      data_origin: DATA_ORIGIN,
    })),
    "training_id",
  );

  const counts = await countDemoProducts(client);
  return { upserted_products: upserted, ...counts };
}
