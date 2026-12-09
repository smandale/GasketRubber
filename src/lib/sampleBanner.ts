/**
 * Buyer sample-data banner gate (TC-23 AMENDED / TC-25).
 * When true, buyer-facing match returns only data_origin=DEMO_SYNTHETIC rows.
 * When false, demo rows are excluded from buyer queries.
 */
export const SAMPLE_BANNER_ACTIVE = true;

export function filterCatalogueForBuyer<
  T extends { data_origin?: string | null },
>(rows: T[], sampleBannerOn: boolean = SAMPLE_BANNER_ACTIVE): T[] {
  if (sampleBannerOn) {
    return rows.filter((r) => r.data_origin === "DEMO_SYNTHETIC");
  }
  return rows.filter((r) => r.data_origin !== "DEMO_SYNTHETIC");
}
