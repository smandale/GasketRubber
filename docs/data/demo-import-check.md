# Demo catalogue import check

Source: `data/seed/demo-catalogue.xlsx` (owner synthetic workbook).  
Images: `public/samples/Industrial_Seals_Image_Library/` from owner zip.

## Rows per sheet

| Sheet | Rows | Notes |
| --- | ---: | --- |
| Product_Catalog | 84 | Expected 84 |
| Material_Guide | 6 | → `product_materials` |
| Product_Type_Guide | 8 | → `product_type_guide` |
| Operating_Conditions | 11 | → `operating_conditions` |
| Compatibility_Matrix | 5 | → `compatibility_entries` |
| AI_Search_Training | 7 | Expected 7 → `search_examples` |
| Dropdown_Values | 8 | Reference only (not loaded) |
| Data_Dictionary | 10 | Reference only (not loaded) |

## Product_Catalog quality

| Check | Result |
| --- | --- |
| Duplicate `Record_ID` | None |
| Missing ID / OD / width | None |
| ID ≥ OD | None |
| Manufacturer | All `DEMO Manufacturer - replace with real supplier` |
| Source | All `Synthetic demo entry - no real datasheet` |
| Price / GST / supplier columns | None present — **no STOP** |
| Same-size different materials | Present; includes **EX-0001 NBR** and **EX-0005 FKM** at **35 × 55 × 7** (plus other materials at that size) |

## Images

- 15 PNGs + mapping CSV + README.
- Mapping labels images as AI-generated illustrative thumbnails (not manufacturer photos).

## Verdict

Workbook is safe to load as working catalogue (rows marked `DEMO_SYNTHETIC` for later cleanup) after migration + seed (`SUPABASE_*` or `DEMO_*` aliases).
