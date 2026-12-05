import type { MetadataRoute } from "next";

const SAJT = process.env.NEXT_PUBLIC_SITE_URL ?? "https://cikpogodi.online";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/api/", "/auth/", "/nalog", "/nova-sifra"] },
    sitemap: `${SAJT}/sitemap.xml`,
    host: SAJT,
  };
}
