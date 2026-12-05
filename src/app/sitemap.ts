import type { MetadataRoute } from "next";

const SAJT = process.env.NEXT_PUBLIC_SITE_URL ?? "https://cikpogodi.online";

export default function sitemap(): MetadataRoute.Sitemap {
  const sad = new Date();
  return [
    { url: SAJT, lastModified: sad, changeFrequency: "daily", priority: 1 },
    { url: `${SAJT}/igra`, lastModified: sad, changeFrequency: "daily", priority: 0.9 },
    { url: `${SAJT}/rang-lista`, lastModified: sad, changeFrequency: "daily", priority: 0.7 },
    { url: `${SAJT}/registracija`, changeFrequency: "monthly", priority: 0.4 },
    { url: `${SAJT}/pravila-privatnosti`, changeFrequency: "yearly", priority: 0.2 },
    { url: `${SAJT}/uslovi-koriscenja`, changeFrequency: "yearly", priority: 0.2 },
  ];
}
