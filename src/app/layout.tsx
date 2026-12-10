import type { Metadata, Viewport } from "next";
import Script from "next/script";
// Fontovi su u paketu (bez zahteva ka Google-u): Baloo 2 za naslove, Nunito za tekst.
import "@fontsource/baloo-2/800.css";
import "@fontsource/nunito/600.css";
import "@fontsource/nunito/700.css";
import "@fontsource/nunito/800.css";
import "./globals.css";
import { CookieBanner } from "@/components/CookieBanner";
import { Praznici } from "@/components/Praznici";

const SAJT = process.env.NEXT_PUBLIC_SITE_URL ?? "https://cikpogodi.online";

export const metadata: Metadata = {
  metadataBase: new URL(SAJT),
  title: {
    // „Cikpogodi” (bez kvačice, spojeno) je ono što ljudi kucaju u Gugl, pa mora da stoji u naslovu.
    default: "Čik Pogodi – Cikpogodi dnevni kviz",
    template: "%s · Čik Pogodi!",
  },
  description:
    "Cikpogodi – dnevni kviz za Srbiju: pet mini igara, jedan pokušaj dnevno. Pogodi pesmu, cenu, šta se više gugla i domaći film, pa vidi gde si na rang listi.",
  applicationName: "Čik Pogodi!",
  keywords: ["cikpogodi", "čik pogodi", "cik pogodi", "dnevni kviz", "kviz", "pogodi pesmu", "pogodi cenu", "domaći filmovi kviz", "online kviz Srbija"],
  openGraph: {
    type: "website",
    locale: "sr_RS",
    siteName: "Čik Pogodi!",
    title: "Čik Pogodi! – dnevni kviz",
    description: "Pet mini igara, jedan pokušaj dnevno. Svi dobijaju ista pitanja.",
    images: [{ url: "/og.png", width: 1200, height: 630, alt: "Čik Pogodi! – dnevni kviz" }],
  },
  twitter: { card: "summary_large_image", images: ["/og.png"] },
  // Kad Search Console da kod za potvrdu (metoda „HTML tag”), upiše se u Vercel kao GOOGLE_SITE_VERIFICATION.
  verification: process.env.GOOGLE_SITE_VERIFICATION ? { google: process.env.GOOGLE_SITE_VERIFICATION } : undefined,
  appleWebApp: { capable: true, title: "Čik Pogodi!", statusBarStyle: "black-translucent" },
};

export const viewport: Viewport = {
  themeColor: "#1b1311",
  colorScheme: "dark",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="sr-Latn">
      <body>
        {/* Novogodišnji izgled: pali se i gasi sam po datumu (1.12. – 14.1.). */}
        <Praznici />
        {children}
        <CookieBanner />
        {/* Brojanje poseta: Cloudflare Web Analytics, besplatno, bez kolačića i bez praćenja pojedinačnog
            igrača. Zahtev ide ka Cloudflare-u, ne ka našem serveru, pa ne troši naše zahteve. */}
        <Script
          src="https://static.cloudflareinsights.com/beacon.min.js"
          data-cf-beacon='{"token": "3ef849623dd345579b3ed4265001fc90"}'
          strategy="afterInteractive"
        />
      </body>
    </html>
  );
}
