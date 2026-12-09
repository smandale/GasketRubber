import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Keep workbook + image map available to the serverless seed route.
  outputFileTracingIncludes: {
    "/api/demo/seed": [
      "./data/seed/demo-catalogue.xlsx",
      "./public/samples/Industrial_Seals_Image_Library/Product_Image_Mapping.csv",
    ],
  },
};

export default nextConfig;
