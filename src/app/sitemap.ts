import type { MetadataRoute } from "next";

/** Buyer routes only. Internal lab routes are omitted on purpose. */
export default function sitemap(): MetadataRoute.Sitemap {
  return [
    {
      url: "https://gasket-rubber.vercel.app/",
      lastModified: new Date(),
      changeFrequency: "weekly",
      priority: 1,
    },
  ];
}
