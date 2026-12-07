import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/lab", "/lab/"],
      },
    ],
    sitemap: "https://gasket-rubber.vercel.app/sitemap.xml",
  };
}
