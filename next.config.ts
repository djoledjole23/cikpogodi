import type { NextConfig } from "next";

// Cloudflare (OpenNext) još ne podržava Cache Components: tamo se gradi bez njih (strane se tada
// računaju na zahtev ili su statične, igra radi isto). Vercel gradi kao i do sada.
const naCloudflareu = process.env.CP_CLOUDFLARE === "1";

const nextConfig: NextConfig = {
  cacheComponents: !naCloudflareu,
  partialPrefetching: !naCloudflareu,
  // PGlite (lokalna baza za razvoj) nosi WASM fajl: ne pakuj ga, učitaj iz node_modules.
  // postgres: na Cloudflare-u mora da se uzme njegova „workerd” verzija (cloudflare:sockets),
  // jer Node TLS nadogradnja veze tamo ne radi. Zato ga Next ne pakuje, nego OpenNext.
  serverExternalPackages: ["@electric-sql/pglite", ...(naCloudflareu ? ["postgres"] : [])],
  // Dnevni posao koji dopunjava pitanja čita data/ i gleda koje slike postoje u public/,
  // pa ti fajlovi moraju da uđu u paket te funkcije.
  outputFileTracingIncludes: {
    "/api/cron/dopuni": ["./data/**", "./public/artikli/**", "./public/kadrovi/**", "./public/joker/**"],
  },
  // Browser čuva slike i ikonice, pa ih igrač koji se vrati sutra ne traži ponovo
  // (svaki zahtev ka Vercelu se broji u mesečni paket zahteva).
  async headers() {
    const godina = "public, max-age=31536000, immutable";
    return [
      // Ime fajla je otisak sadržaja: nova slika = novo ime, pa sme zauvek.
      { source: "/kadrovi/:fajl*", headers: [{ key: "Cache-Control", value: godina }] },
      { source: "/joker/:fajl*", headers: [{ key: "Cache-Control", value: godina }] },
      // Ime je bar-kod: slika se retko menja, 30 dana.
      { source: "/artikli/:fajl*", headers: [{ key: "Cache-Control", value: "public, max-age=2592000" }] },
      // Ikonice i manifest: nedelju dana.
      { source: "/icons/:fajl*", headers: [{ key: "Cache-Control", value: "public, max-age=604800" }] },
      { source: "/manifest.webmanifest", headers: [{ key: "Cache-Control", value: "public, max-age=604800" }] },
      { source: "/icon.svg", headers: [{ key: "Cache-Control", value: "public, max-age=604800" }] },
      { source: "/apple-icon.png", headers: [{ key: "Cache-Control", value: "public, max-age=604800" }] },
      { source: "/og.png", headers: [{ key: "Cache-Control", value: "public, max-age=604800" }] },
    ];
  },
};

export default nextConfig;
