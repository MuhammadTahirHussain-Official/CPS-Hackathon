import type { Metadata, Viewport } from "next";
import { Figtree, Noto_Nastaliq_Urdu, Noto_Sans_Devanagari } from "next/font/google";
import "./globals.css";

const latin = Figtree({ subsets: ["latin", "latin-ext"], variable: "--latin" });
const urdu = Noto_Nastaliq_Urdu({ subsets: ["arabic"], variable: "--urdu", preload: false });
const hindi = Noto_Sans_Devanagari({ subsets: ["devanagari"], variable: "--hindi", preload: false });

export const metadata: Metadata = {
  title: "SayBack",
  manifest: `${process.env.NEXT_PUBLIC_BASE ?? ""}/manifest.webmanifest`,
  description: "Checks that patients understood their medicine before they leave.",
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#E8ECF6" };

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${latin.variable} ${urdu.variable} ${hindi.variable}`}>
      <body>{children}</body>
    </html>
  );
}
