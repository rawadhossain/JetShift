import type { Metadata, Viewport } from "next";
import { Martian_Mono, Mona_Sans } from "next/font/google";
import { Nav } from "@/components/Nav";
import { Footer } from "@/components/Footer";
import { SITE } from "@/site";
import "./globals.css";

// next/font downloads these at build time and serves them from the site itself.
const mona = Mona_Sans({ subsets: ["latin"], axes: ["wdth"], variable: "--font-mona", display: "swap" });
const martian = Martian_Mono({ subsets: ["latin"], axes: ["wdth"], variable: "--font-martian", display: "swap", preload: false }); // nothing above the fold is mono, so let the display font load first

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: 'JetShift',
  description: SITE.description,
  openGraph: { type: "website", siteName: SITE.name, images: [{ url: "/og.png", width: 1200, height: 630 }] },
  twitter: { card: "summary_large_image" },
  authors: [{ name: SITE.author }],
};

export const viewport: Viewport = { themeColor: "#0a0c11" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    // Browser extensions (spell checkers, password managers) add attributes to <html> and <body>
    // before React loads; this silences that one mismatch on these two elements only.
    <html lang="en" className={`${mona.variable} ${martian.variable}`} suppressHydrationWarning>
      <body className="min-h-dvh font-sans text-fg antialiased" suppressHydrationWarning>
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-accent focus:px-4 focus:py-2 focus:text-bg">
          Skip to content
        </a>
        <Nav />
        <main id="main">{children}</main>
        <Footer />
      </body>
    </html>
  );
}
