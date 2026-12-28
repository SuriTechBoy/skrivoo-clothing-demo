import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { DemoProvider } from "@/components/DemoProvider";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { CustomerAiWidget } from "@/components/CustomerAiWidget";

const barlowCondensed = localFont({
  src: [
    { path: "./fonts/BarlowCondensed_700Bold_Italic.ttf", weight: "700", style: "italic" },
    { path: "./fonts/BarlowCondensed_700Bold.ttf", weight: "700", style: "normal" },
  ],
  variable: "--font-barlow-condensed",
  display: "swap",
});

const manrope = localFont({
  src: [
    { path: "./fonts/Manrope_400Regular.ttf", weight: "400", style: "normal" },
    { path: "./fonts/Manrope_700Bold.ttf", weight: "700", style: "normal" },
  ],
  variable: "--font-manrope",
  display: "swap",
});

export const metadata: Metadata = {
  title: "SKRIVOO — Public Client Demonstration | Powered by STIF.AI",
  description: "Interactive public demonstration of SKRIVOO CLOTHING (Tirupati Flagship + Pan-India Online Delivery). Runs locally in your browser with sample data.",
  icons: { icon: [{ url: "/icon.svg", type: "image/svg+xml" }, { url: "/favicon-32.png", sizes: "32x32", type: "image/png" }] },
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${barlowCondensed.variable} ${manrope.variable}`}>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link
          href="https://fonts.googleapis.com/css2?family=Anton&family=Inter:wght@400;500;600;700&family=Noto+Sans+Devanagari:wght@400;600&family=Noto+Sans+Telugu:wght@400;600&family=Outfit:wght@500;600;700;800&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-screen flex flex-col bg-white text-[#111318] selection:bg-[#D90429] selection:text-white">
        <DemoProvider>
          <SiteHeader />
          <main className="flex-1">{children}</main>
          <SiteFooter />
          <CustomerAiWidget />
        </DemoProvider>
      </body>
    </html>
  );
}
