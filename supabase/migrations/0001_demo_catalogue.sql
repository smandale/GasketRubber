-- Demo catalogue schema (DEMO project only).
-- Apply only to the free DEMO Supabase project, never the live project.
-- RLS: deny by default; no public policies. Service role bypasses RLS for server seed/read.

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------------
-- products
-- ---------------------------------------------------------------------------
create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  record_id text not null unique,
  product_family text,
  product_type text,
  seal_design text,
  id_mm numeric,
  od_mm numeric,
  width_mm numeric,
  dimension_format text,
  material_code text,
  material_grade text,
  hardness_shore_a text,
  application text,
  equipment_type text,
  fluid_medium text,
  min_temp_c numeric,
  max_temp_c numeric,
  max_pressure_bar numeric,
  max_surface_speed_m_s numeric,
  motion text,
  lip_or_profile text,
  reinforcement text,
  standard text,
  manufacturer text,
  manufacturer_part_no text,
  stock_status text,
  source_document text not null default 'Synthetic demo entry - no real datasheet',
  compatibility_status text,
  engineering_notes text,
  data_origin text not null default 'DEMO_SYNTHETIC',
  example_record text,
  image_id text,
  created_at timestamptz not null default now(),
  constraint products_id_positive check (id_mm is null or id_mm > 0),
  constraint products_od_positive check (od_mm is null or od_mm > 0),
  constraint products_width_positive check (width_mm is null or width_mm > 0),
  constraint products_id_max check (id_mm is null or id_mm <= 1000),
  constraint products_od_max check (od_mm is null or od_mm <= 1000),
  constraint products_width_max check (width_mm is null or width_mm <= 1000)
);

create index if not exists products_dims_idx on public.products (id_mm, od_mm, width_mm);
create index if not exists products_data_origin_idx on public.products (data_origin);

alter table public.products enable row level security;
-- No policies: anon/authenticated denied; service_role only.

-- ---------------------------------------------------------------------------
-- product_materials (Material_Guide)
-- ---------------------------------------------------------------------------
create table if not exists public.product_materials (
  id uuid primary key default gen_random_uuid(),
  material_code text not null unique,
  material_name text,
  typical_strengths text,
  common_limitations text,
  typical_use_cases text,
  ai_rule text,
  data_origin text not null default 'DEMO_SYNTHETIC',
  created_at timestamptz not null default now()
);
alter table public.product_materials enable row level security;

-- ---------------------------------------------------------------------------
-- product_type_guide
-- ---------------------------------------------------------------------------
create table if not exists public.product_type_guide (
  id uuid primary key default gen_random_uuid(),
  product_type text not null unique,
  key_dimensions text,
  motion text,
  typical_design_fields text,
  important_selection_inputs text,
  data_origin text not null default 'DEMO_SYNTHETIC',
  created_at timestamptz not null default now()
);
alter table public.product_type_guide enable row level security;

-- ---------------------------------------------------------------------------
-- operating_conditions
-- ---------------------------------------------------------------------------
create table if not exists public.operating_conditions (
  id uuid primary key default gen_random_uuid(),
  field_name text not null unique,
  meaning text,
  expected_unit_or_format text,
  required_for text,
  validation_or_ai_behaviour text,
  data_origin text not null default 'DEMO_SYNTHETIC',
  created_at timestamptz not null default now()
);
alter table public.operating_conditions enable row level security;

-- ---------------------------------------------------------------------------
-- compatibility_entries
-- ---------------------------------------------------------------------------
create table if not exists public.compatibility_entries (
  id uuid primary key default gen_random_uuid(),
  material_code text,
  fluid_or_media text,
  temperature_min_c numeric,
  temperature_max_c numeric,
  compatibility text,
  evidence_source text,
  compound_grade text,
  last_reviewed text,
  notes text,
  data_origin text not null default 'DEMO_SYNTHETIC',
  created_at timestamptz not null default now()
);
alter table public.compatibility_entries enable row level security;

-- ---------------------------------------------------------------------------
-- search_examples (AI_Search_Training)
-- ---------------------------------------------------------------------------
create table if not exists public.search_examples (
  id uuid primary key default gen_random_uuid(),
  training_id text unique,
  customer_query text,
  parsed_product_type text,
  parsed_dimensions text,
  parsed_material text,
  parsed_application text,
  parsed_fluid text,
  parsed_temperature_c text,
  parsed_pressure_bar text,
  expected_ai_action text,
  expected_response_or_followup text,
  match_class text,
  data_origin text not null default 'DEMO_SYNTHETIC',
  created_at timestamptz not null default now()
);
alter table public.search_examples enable row level security;
