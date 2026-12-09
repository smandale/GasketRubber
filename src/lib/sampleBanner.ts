/**
 * Soft SAMPLE DATA banner (synthetic catalogue until go-live).
 * Banner is UI-only — it does not filter the working buyer catalogue.
 * Rows keep data_origin=DEMO_SYNTHETIC for later cleanup (TC-25).
 */
export const SAMPLE_BANNER_ACTIVE = true;

/** Pass-through: loaded rows are the working catalogue. */
export function filterCatalogueForBuyer<
  T extends { data_origin?: string | null },
>(rows: T[], _sampleBannerOn: boolean = SAMPLE_BANNER_ACTIVE): T[] {
  return rows;
}
