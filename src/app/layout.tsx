import type { Metadata, Viewport } from "next";
import { IBM_Plex_Sans, Noto_Sans_Devanagari, Source_Serif_4 } from "next/font/google";
import "./globals.css";

const display = Source_Serif_4({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-display-loaded",
  adjustFontFallback: true,
});

const body = IBM_Plex_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  display: "swap",
  variable: "--font-body-loaded",
  adjustFontFallback: true,
});

const deavanagari = Noto_Sans_Devanagari({
  subsets: ["devanagari"],
  weight: ["400", "600"],
  display: "swap",
  variable: "--font-deva-loaded",
  adjustFontFallback: true,
});

export const metadata: Metadata = {
  title: "Seals & Gaskets Intelligent Selection Portal",
  description: "Sample-data seal finder (UI-first)",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={`${display.variable} ${body.variable} ${deavanagari.variable}`}>
        {children}
      </body>
    </html>
  );
}
