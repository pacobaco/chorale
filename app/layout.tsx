import type { Metadata, Viewport } from "next";
import { Cormorant_Garamond, Source_Sans_3 } from "next/font/google";
import "./globals.css";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { Analytics } from "@vercel/analytics/next";

const display = Cormorant_Garamond({ subsets: ["latin"], weight: ["500", "600", "700"], variable: "--font-cormorant" });
const ui = Source_Sans_3({ subsets: ["latin"], weight: ["400", "600"], variable: "--font-source" });

const title = "Chorale — harmony and ear training with Bach’s chorales";
const description =
  "Name chords, hear cadences, dictate the bass line and explore the voice leading of 331 J. S. Bach four-part chorales, with Roman-numeral analysis under every score.";

export const metadata: Metadata = {
  metadataBase: new URL("https://chorale.sagadoglabs.com"),
  title: { default: title, template: "%s · Chorale" },
  description,
  openGraph: {
    type: "website",
    siteName: "Chorale",
    url: "/",
    title,
    description,
    images: [{ url: "/og.jpg", width: 1200, height: 630, alt: "Chorale — harmony and ear training with Bach · chorale.sagadoglabs.com" }],
  },
  twitter: { card: "summary_large_image", title, description, images: ["/og.jpg"] },
};

export const viewport: Viewport = { themeColor: "#3a0d18" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${ui.variable}`}>
      <body>
        <SiteHeader />
        <main>{children}</main>
        <SiteFooter />
        <Analytics />
      </body>
    </html>
  );
}
