import type { Metadata } from "next";
import { IBM_Plex_Sans, Noto_Sans_Devanagari, Source_Serif_4 } from "next/font/google";
import "./globals.css";

const display = Source_Serif_4({
  subsets: ["latin"],
  variable: "--font-display-loaded",
});

const body = IBM_Plex_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-body-loaded",
});

const deavanagari = Noto_Sans_Devanagari({
  subsets: ["devanagari"],
  weight: ["400", "600"],
  variable: "--font-deva-loaded",
});

export const metadata: Metadata = {
  title: "Seals & Gaskets Intelligent Selection Portal",
  description: "Sample-data seal finder (UI-first)",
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
