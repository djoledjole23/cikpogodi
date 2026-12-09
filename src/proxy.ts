import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL, supabasePodesen } from "@/lib/supabase/env";

/** Supabase čuva sesiju u kolačiću `sb-<projekat>-auth-token` (ponekad podeljenom na .0, .1…). */
const imaSesiju = (request: NextRequest) => request.cookies.getAll().some((k) => /^sb-.+-auth-token(\.\d+)?$/.test(k.name));

/**
 * Osvežava Supabase sesiju pre nego što se strana iscrta.
 * Gost (bez kolačića sesije) nema šta da osvežava, pa se odmah propušta: to je većina poseta,
 * a svaki poziv ovde je pokretanje servera na Vercelu.
 */
export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });
  if (!supabasePodesen() || !imaSesiju(request)) return response;

  const supabase = createServerClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet, headers) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        Object.entries(headers ?? {}).forEach(([key, value]) => response.headers.set(key, value));
      },
    },
  });

  // Ne stavljaj ništa između pravljenja klijenta i ovog poziva.
  await supabase.auth.getClaims();
  return response;
}

export const config = {
  matcher: [
    // API rute same osvežavaju sesiju (route handler sme da upiše kolačić), a robots/sitemap/statične
    // strane je ne trebaju — zato ne prolaze kroz proxy.
    "/((?!api/|_next/static|_next/image|favicon.ico|icons/|manifest.webmanifest|robots.txt|sitemap.xml|pravila-privatnosti|uslovi-koriscenja|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|woff2?)$).*)",
  ],
};
