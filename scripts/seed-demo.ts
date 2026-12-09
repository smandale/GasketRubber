/**
 * Seed DEMO Supabase from data/seed/demo-catalogue.xlsx.
 * Requires DEMO_SUPABASE_URL + DEMO_SUPABASE_SERVICE_ROLE_KEY.
 * Refuses SUPABASE_URL / live project. Prints counts only — never keys.
 */
import { createClient } from "@supabase/supabase-js";
import { readFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";
import * as XLSX from "xlsx";

function loadEnvLocal(): void {
  const path = resolve(process.cwd(), ".env.local");
  if (!existsSync(path)) return;
  const text = readFileSync(path, "utf8");
  for (const line of text.split(/\r?\n/)) {
    const m = line.match(/^([A-Z0-9_]+)=(.*)$/);
    if (!m) continue;
    const key = m[1]!;
    let val = m[2] ?? "";
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    if (process.env[key] === undefined) process.env[key] = val;
  }
}

loadEnvLocal();

const DEMO_URL = process.env.DEMO_SUPABASE_URL?.trim() ?? "";
const DEMO_KEY = process.env.DEMO_SUPABASE_SERVICE_ROLE_KEY?.trim() ?? "";
const LIVE_URL = process.env.SUPABASE_URL?.trim() ?? "";
const ALLOW_SAME =
  (process.env.DEMO_ALLOW_SAME_PROJECT ?? "").trim().toLowerCase() === "true";

function die(msg: string): never {
  console.error(msg);
  process.exit(1);
}

if (!DEMO_URL) die("Missing env name: DEMO_SUPABASE_URL");
if (!DEMO_KEY) die("Missing env name: DEMO_SUPABASE_SERVICE_ROLE_KEY");
if (!process.env.DEMO_SUPABASE_URL && process.env.SUPABASE_URL) {
  die("Refusing: only SUPABASE_URL is set. Demo seed requires DEMO_SUPABASE_URL.");
}
if (LIVE_URL && DEMO_URL === LIVE_URL && !ALLOW_SAME) {
  die(
    "Refusing: DEMO_SUPABASE_URL equals SUPABASE_URL. Set DEMO_ALLOW_SAME_PROJECT=true to allow (demo rows use data_origin=DEMO_SYNTHETIC).",
  );
}
if (LIVE_URL && DEMO_URL === LIVE_URL && ALLOW_SAME) {
  console.log(
    JSON.stringify({
      notice:
        "DEMO_ALLOW_SAME_PROJECT=true: seeding DEMO_SYNTHETIC rows into the same project URL",
    }),
  );
}

const xlsxPath = resolve(process.cwd(), "data/seed/demo-catalogue.xlsx");
if (!existsSync(xlsxPath)) die("Missing data/seed/demo-catalogue.xlsx");

const wb = XLSX.read(readFileSync(xlsxPath));
const catalog = XLSX.utils.sheet_to_json(wb.Sheets["Product_Catalog"]!, {
  defval: null,
}) as Array<Record<string, unknown>>;

const mapPath = resolve(
  process.cwd(),
  "public/samples/Industrial_Seals_Image_Library/Product_Image_Mapping.csv",
);
const imageIds = existsSync(mapPath)
  ? readFileSync(mapPath, "utf8")
      .trim()
      .split(/\r?\n/)
      .slice(1)
      .map((line) => line.split(",")[0]?.trim())
      .filter(Boolean)
  : [];

function imageIdForIndex(i: number): string | null {
  if (!imageIds.length) return null;
  return imageIds[i % imageIds.length] ?? null;
}

const products = catalog.map((r, i) => ({
  record_id: String(r.Record_ID),
  product_family: r.Product_Family != null ? String(r.Product_Family) : null,
  product_type: r.Product_Type != null ? String(r.Product_Type) : null,
  seal_design: r.Seal_Design != null ? String(r.Seal_Design) : null,
  id_mm: r.Inner_Diameter_mm != null ? Number(r.Inner_Diameter_mm) : null,
  od_mm: r.Outer_Diameter_mm != null ? Number(r.Outer_Diameter_mm) : null,
  width_mm:
    r.Width_or_Cross_Section_mm != null ? Number(r.Width_or_Cross_Section_mm) : null,
  dimension_format: r.Dimension_Format != null ? String(r.Dimension_Format) : null,
  material_code: r.Material != null ? String(r.Material) : null,
  material_grade: r.Material_Grade != null ? String(r.Material_Grade) : null,
  hardness_shore_a: r.Hardness_Shore_A != null ? String(r.Hardness_Shore_A) : null,
  application: r.Application != null ? String(r.Application) : null,
  equipment_type: r.Equipment_Type != null ? String(r.Equipment_Type) : null,
  fluid_medium: r.Fluid_Medium != null ? String(r.Fluid_Medium) : null,
  min_temp_c: r.Min_Temperature_C != null ? Number(r.Min_Temperature_C) : null,
  max_temp_c: r.Max_Temperature_C != null ? Number(r.Max_Temperature_C) : null,
  max_pressure_bar: r.Max_Pressure_bar != null ? Number(r.Max_Pressure_bar) : null,
  max_surface_speed_m_s:
    r.Max_Surface_Speed_m_s != null ? Number(r.Max_Surface_Speed_m_s) : null,
  motion: r.Rotation_or_Motion != null ? String(r.Rotation_or_Motion) : null,
  lip_or_profile: r.Lip_or_Profile != null ? String(r.Lip_or_Profile) : null,
  reinforcement:
    r.Reinforcement_or_Spring != null ? String(r.Reinforcement_or_Spring) : null,
  standard:
    r.Standard_or_Specification != null ? String(r.Standard_or_Specification) : null,
  manufacturer: "DEMO Manufacturer - replace with real supplier",
  manufacturer_part_no:
    r.Manufacturer_Part_No != null ? String(r.Manufacturer_Part_No) : null,
  stock_status: r.Stock_Status != null ? String(r.Stock_Status) : null,
  source_document: "Synthetic demo entry - no real datasheet",
  compatibility_status:
    r.Compatibility_Status != null ? String(r.Compatibility_Status) : null,
  engineering_notes: r.Engineering_Notes != null ? String(r.Engineering_Notes) : null,
  data_origin: "DEMO_SYNTHETIC",
  example_record: r.Example_Record != null ? String(r.Example_Record) : null,
  image_id: imageIdForIndex(i),
}));

const client = createClient(DEMO_URL, DEMO_KEY, {
  auth: { persistSession: false, autoRefreshToken: false },
});

async function upsertChunk(
  table: string,
  rows: Record<string, unknown>[],
  onConflict: string,
): Promise<number> {
  if (!rows.length) return 0;
  const { error, count } = await client.from(table).upsert(rows, {
    onConflict,
    count: "exact",
  });
  if (error) die(`${table} upsert failed: ${error.message}`);
  return count ?? rows.length;
}

async function main() {
  const n = await upsertChunk("products", products, "record_id");

  const materials = XLSX.utils.sheet_to_json(wb.Sheets["Material_Guide"]!, {
    defval: null,
  }) as Array<Record<string, unknown>>;
  await upsertChunk(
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
      data_origin: "DEMO_SYNTHETIC",
    })),
    "material_code",
  );

  const types = XLSX.utils.sheet_to_json(wb.Sheets["Product_Type_Guide"]!, {
    defval: null,
  }) as Array<Record<string, unknown>>;
  await upsertChunk(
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
      data_origin: "DEMO_SYNTHETIC",
    })),
    "product_type",
  );

  const ops = XLSX.utils.sheet_to_json(wb.Sheets["Operating_Conditions"]!, {
    defval: null,
  }) as Array<Record<string, unknown>>;
  await upsertChunk(
    "operating_conditions",
    ops.map((r) => ({
      field_name: String(r.Field),
      meaning: r.Meaning != null ? String(r.Meaning) : null,
      expected_unit_or_format:
        r.Expected_Unit_or_Format != null ? String(r.Expected_Unit_or_Format) : null,
      required_for: r.Required_for != null ? String(r.Required_for) : null,
      validation_or_ai_behaviour:
        r.Validation_or_AI_Behaviour != null
          ? String(r.Validation_or_AI_Behaviour)
          : null,
      data_origin: "DEMO_SYNTHETIC",
    })),
    "field_name",
  );

  const compat = XLSX.utils.sheet_to_json(wb.Sheets["Compatibility_Matrix"]!, {
    defval: null,
  }) as Array<Record<string, unknown>>;
  // no unique key — delete+insert not used; upsert by synthetic key skipped; insert once
  const { error: cErr } = await client.from("compatibility_entries").upsert(
    compat.map((r) => ({
      material_code: r.Material_Code != null ? String(r.Material_Code) : null,
      fluid_or_media: r.Fluid_or_Media != null ? String(r.Fluid_or_Media) : null,
      temperature_min_c:
        r.Temperature_Min_C != null ? Number(r.Temperature_Min_C) : null,
      temperature_max_c:
        r.Temperature_Max_C != null ? Number(r.Temperature_Max_C) : null,
      compatibility: r.Compatibility != null ? String(r.Compatibility) : null,
      evidence_source: r.Evidence_Source != null ? String(r.Evidence_Source) : null,
      compound_grade: r.Compound_Grade != null ? String(r.Compound_Grade) : null,
      last_reviewed: r.Last_Reviewed != null ? String(r.Last_Reviewed) : null,
      notes: r.Notes != null ? String(r.Notes) : null,
      data_origin: "DEMO_SYNTHETIC",
    })),
  );
  if (cErr) die(`compatibility_entries failed: ${cErr.message}`);

  const examples = XLSX.utils.sheet_to_json(wb.Sheets["AI_Search_Training"]!, {
    defval: null,
  }) as Array<Record<string, unknown>>;
  await upsertChunk(
    "search_examples",
    examples.map((r) => ({
      training_id: r.Training_ID != null ? String(r.Training_ID) : null,
      customer_query: r.Customer_Query != null ? String(r.Customer_Query) : null,
      parsed_product_type:
        r.Parsed_Product_Type != null ? String(r.Parsed_Product_Type) : null,
      parsed_dimensions:
        r.Parsed_Dimensions != null ? String(r.Parsed_Dimensions) : null,
      parsed_material: r.Parsed_Material != null ? String(r.Parsed_Material) : null,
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
      data_origin: "DEMO_SYNTHETIC",
    })),
    "training_id",
  );

  const { count: total } = await client
    .from("products")
    .select("*", { count: "exact", head: true });
  const { count: synth } = await client
    .from("products")
    .select("*", { count: "exact", head: true })
    .eq("data_origin", "DEMO_SYNTHETIC");
  const { count: withImage } = await client
    .from("products")
    .select("*", { count: "exact", head: true })
    .not("image_id", "is", null);

  console.log(
    JSON.stringify({
      upserted_products: n,
      products_total: total,
      demo_synthetic: synth,
      with_image_id: withImage,
    }),
  );
}

main().catch((err) => {
  console.error(String((err as Error)?.message || err));
  process.exit(1);
});
