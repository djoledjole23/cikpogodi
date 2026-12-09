"use client";

import Link from "next/link";
import { useEffect, useSyncExternalStore } from "react";

/** Ime igrača koje browser pamti (upisuje ga lib api posle svakog odgovora servera i strana /nalog). */
export const KLJUC_IMENA = "cp_ime";
const PROMENA = "cp-nalog";

/** Javi zaglavlju da se ime promenilo (prijava, odjava, novo korisničko ime). */
export function zapamtiIme(ime: string | null) {
  try {
    if (ime) window.localStorage.setItem(KLJUC_IMENA, ime);
    else window.localStorage.removeItem(KLJUC_IMENA);
  } catch {
    // privatni režim: zaglavlje će pisati „Moj nalog”
  }
  window.dispatchEvent(new Event(PROMENA));
}

function pretplata(javi: () => void) {
  window.addEventListener("storage", javi);
  window.addEventListener(PROMENA, javi);
  window.addEventListener("focus", javi);
  return () => {
    window.removeEventListener("storage", javi);
    window.removeEventListener(PROMENA, javi);
    window.removeEventListener("focus", javi);
  };
}

/** "" = nije prijavljen; inače ime (ili "Moj nalog"). Supabase čuva sesiju u kolačiću koji browser vidi. */
function stanje(): string {
  const prijavljen = /(?:^|;\s*)sb-[^=]+-auth-token(?:\.\d+)?=/.test(document.cookie);
  if (!prijavljen) return "";
  try {
    return window.localStorage.getItem(KLJUC_IMENA) || "Moj nalog";
  } catch {
    return "Moj nalog";
  }
}

/**
 * Link „Prijavi se” / ime igrača u zaglavlju. Računa se u browseru, a ne na serveru:
 * tako su sve strane (pravila, igra, prijava…) gotove unapred i ne troše server na svakoj poseti.
 */
export function NalogLink() {
  const ime = useSyncExternalStore(pretplata, stanje, () => null);
  // Posle odjave zaboravi staro ime, da se sledećem igraču na istom uređaju ne prikaže tuđe.
  useEffect(() => {
    if (ime !== "") return;
    try {
      window.localStorage.removeItem(KLJUC_IMENA);
    } catch {}
  }, [ime]);
  if (ime === null) return null;
  if (!ime) {
    return (
      <Link href="/prijava" className="nav-link" prefetch={false}>
        Prijavi se
      </Link>
    );
  }
  return (
    <Link href="/nalog" className="nav-link nav-link-nalog" prefetch={false}>
      {ime}
    </Link>
  );
}

/** Na strani /nalog: server zna tačno ime, pa ga browser zapamti za zaglavlje. */
export function ZapamtiIme({ ime }: { ime: string | null }) {
  useEffect(() => zapamtiIme(ime), [ime]);
  return null;
}
