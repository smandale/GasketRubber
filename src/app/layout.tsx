import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Seals & Gaskets Portal — Smoke Check",
  description: "Phase 0 smoke check for the Seals & Gaskets Intelligent Selection Portal",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
