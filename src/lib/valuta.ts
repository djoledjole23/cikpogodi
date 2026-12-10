"use client";

import { useSyncExternalStore } from "react";

/**
 * Valuta za „Pogodi cenu”. Cene u bazi su i dalje u dinarima; igrač iz BiH, Hrvatske ili
 * Makedonije samo kuca i gleda iznose u svojoj valuti. Pre slanja se unos pretvara u dinare,
 * pa server, poeni i rang lista ostaju isti za sve (poeni se ionako računaju u procentima).
 *
 * Kurs: zvanični srednji kurs Narodne banke Srbije (dinara za 1 jedinicu valute).
 * Evro, marka i denar su vezani za evro, pa se kurs menja za stoti deo procenta mesečno;
 * dovoljno je osvežiti ga povremeno.
 */
export const KURS_DATUM = "9.12.2026.";

export type SifraValute = "RSD" | "EUR" | "BAM" | "MKD";

export type Valuta = {
  sifra: SifraValute;
  /** Kratko, na dugmetu i uz iznos. */
  oznaka: string;
  /** Pun naziv, za čitač ekrana i objašnjenje. */
  naziv: string;
  /** Koliko dinara vredi 1 jedinica. */
  kurs: number;
  /** Koliko decimala se prikazuje. */
  decimale: number;
};

export const VALUTE: Record<SifraValute, Valuta> = {
  RSD: { sifra: "RSD", oznaka: "din", naziv: "dinar", kurs: 1, decimale: 0 },
  EUR: { sifra: "EUR", oznaka: "€", naziv: "evro", kurs: 117.6541, decimale: 2 },
  BAM: { sifra: "BAM", oznaka: "KM", naziv: "konvertibilna marka", kurs: 60.1556, decimale: 2 },
  MKD: { sifra: "MKD", oznaka: "den", naziv: "makedonski denar", kurs: 1.8931, decimale: 0 },
};

export const REDOSLED: SifraValute[] = ["RSD", "EUR", "BAM", "MKD"];

const KLJUC = "cp_valuta";
const PROMENA = "cp-valuta";

function procitaj(): SifraValute {
  try {
    const s = window.localStorage.getItem(KLJUC);
    if (s && s in VALUTE) return s as SifraValute;
  } catch {}
  return "RSD";
}

function pretplata(javi: () => void) {
  window.addEventListener("storage", javi);
  window.addEventListener(PROMENA, javi);
  return () => {
    window.removeEventListener("storage", javi);
    window.removeEventListener(PROMENA, javi);
  };
}

/** Izabrana valuta (zapamćena na uređaju). Na serveru i pre učitavanja: dinar. */
export function useValuta(): Valuta {
  const sifra = useSyncExternalStore(pretplata, procitaj, () => "RSD" as SifraValute);
  return VALUTE[sifra];
}

export function izaberiValutu(sifra: SifraValute) {
  try {
    window.localStorage.setItem(KLJUC, sifra);
  } catch {}
  window.dispatchEvent(new Event(PROMENA));
}

/** Unos u izabranoj valuti → dinari (koje server očekuje). */
export function uDinare(iznos: number, v: Valuta): number {
  return iznos * v.kurs;
}

/** Dinari → „2,49 €”, „4,85 KM”, „152 den”, „1.104 din”. */
export function iznos(dinara: number, v: Valuta): string {
  const vrednost = dinara / v.kurs;
  const [ceo, dec] = vrednost.toFixed(v.decimale).split(".");
  const tacke = ceo.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  const broj = dec ? `${tacke},${dec}` : tacke;
  return v.sifra === "EUR" ? `${broj} €` : `${broj} ${v.oznaka}`;
}

/** „1 € = 117,65 din” */
export function opisKursa(v: Valuta): string {
  const k = v.kurs >= 10 ? v.kurs.toFixed(2) : v.kurs.toFixed(4);
  return `1 ${v.oznaka} = ${k.replace(".", ",")} din`;
}
