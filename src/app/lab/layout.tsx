import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Internal voice lab",
  description: "Internal Shruti test page — not for buyers",
  robots: {
    index: false,
    follow: false,
    nocache: true,
    googleBot: {
      index: false,
      follow: false,
      noimageindex: true,
    },
  },
};

export default function LabLayout({ children }: { children: React.ReactNode }) {
  return children;
}
