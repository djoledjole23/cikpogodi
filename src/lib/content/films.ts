/**
 * Čitanje data/films.json: kadrovi za „Pogodi domaći film/seriju”.
 *
 * Svaki naslov ima težinu (laka, srednja, teška: po popularnosti) i 3 kadra. Svakog dana igra
 * 1 lak, 1 srednji i 1 težak naslov. Od dana `pocetak` ide krug od 40 dana u kome svaki naslov
 * dođe jednom sa 1. kadrom, pa krug sa 2. kadrom, pa sa 3. kadrom, i ispočetka. Redosled u krugu
 * je redosled naslova iste težine u fajlu. Adresa fotografije ne sme da odaje naslov.
 */
import { normalizuj } from "@/lib/match";
import { dodajDane } from "@/lib/time";

export type Film = {
  naslov: string;
  /** Kraći ili drugačiji oblici naslova koji se takođe priznaju („Maratonci”). */
  alias: string[];
  /** Adresa kadra na sajtu, npr. /kadrovi/9f2c….webp */
  slika: string;
};

export const TEZINE = ["laka", "srednja", "teska"] as const;
export type Tezina = (typeof TEZINE)[number];

export type Naslov = { naslov: string; alias: string[]; tezina: Tezina; kadrovi: string[] };

export type UcitaniFilmovi = {
  /** Od kog dana važi raspored (YYYY-MM-DD). */
  pocetak: string;
  naslovi: Naslov[];
  /** Svi kadrovi kao zasebne stavke (za upis u bazu): isti naslov se javlja jednom po kadru. */
  filmovi: Film[];
  /** Kadrovi iz ranijih dana: ne idu u nova pitanja, ali fajl mora da ostane zbog starih rezultata. */
  arhiva: string[];
  izbaceni: { naziv: string; razlog: string }[];
};

const KADROVA = 3;
const jeTekst = (x: unknown): x is string => typeof x === "string" && x.trim().length > 0;

function proveriAdresu(naslov: string, slika: string) {
  // Ime fajla ne sme da sadrži naslov (ni deo naslova duži od 3 slova): igrač vidi adresu slike.
  const ime = normalizuj(slika.split("/").pop() ?? "");
  if (normalizuj(naslov).split(" ").some((rec) => rec.length > 3 && ime.includes(rec))) {
    throw new Error(`films.json: adresa fotografije za „${naslov}” odaje naslov.`);
  }
}

/** `postojeceSlike`: adrese fajlova koji stvarno postoje u public/ (ako se prosledi, naslov bez svih kadrova ispada). */
export function ucitajFilmove(json: unknown, postojeceSlike?: ReadonlySet<string>): UcitaniFilmovi {
  const koren = json as { filmovi?: unknown; pocetak?: unknown; arhiva?: unknown };
  if (!koren || !Array.isArray(koren.filmovi)) throw new Error("films.json: fali niz „filmovi”.");
  if (typeof koren.pocetak !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(koren.pocetak)) throw new Error("films.json: fali „pocetak” (YYYY-MM-DD).");

  const naslovi: Naslov[] = [];
  const izbaceni: UcitaniFilmovi["izbaceni"] = [];
  const vidjeni = new Set<string>();
  const slike = new Set<string>();
  for (const red of koren.filmovi as Record<string, unknown>[]) {
    if (!jeTekst(red.naslov)) throw new Error("films.json: film bez naslova.");
    const kljuc = normalizuj(red.naslov);
    if (vidjeni.has(kljuc)) throw new Error(`films.json: „${red.naslov}” se javlja dvaput.`);
    vidjeni.add(kljuc);
    if (!TEZINE.includes(red.tezina as Tezina)) throw new Error(`films.json: „${red.naslov}” nema težinu (laka, srednja, teska).`);
    const kadrovi = Array.isArray(red.kadrovi) ? (red.kadrovi as unknown[]) : [];
    if (kadrovi.length !== KADROVA || !kadrovi.every((k) => jeTekst(k) && k.startsWith("/"))) {
      izbaceni.push({ naziv: red.naslov, razlog: `nema ${KADROVA} kadra` });
      continue;
    }
    for (const k of kadrovi as string[]) {
      proveriAdresu(red.naslov, k);
      if (slike.has(k)) throw new Error(`films.json: kadar ${k} se javlja dvaput.`);
      slike.add(k);
    }
    // Prazan skup = folder se ne vidi (npr. na Cloudflare-u slike nisu na disku): tada se ne proverava.
    if (postojeceSlike?.size && !(kadrovi as string[]).every((k) => postojeceSlike.has(k))) {
      izbaceni.push({ naziv: red.naslov, razlog: "fotografije nema u public/" });
      continue;
    }
    naslovi.push({
      naslov: red.naslov,
      alias: Array.isArray(red.alias) ? (red.alias as unknown[]).filter(jeTekst) : [],
      tezina: red.tezina as Tezina,
      kadrovi: kadrovi as string[],
    });
  }
  for (const t of TEZINE) {
    if (!naslovi.some((n) => n.tezina === t)) throw new Error(`films.json: nema nijednog naslova težine „${t}”.`);
  }
  const filmovi = naslovi.flatMap((n) => n.kadrovi.map((slika) => ({ naslov: n.naslov, alias: n.alias, slika })));
  const arhiva = Array.isArray(koren.arhiva) ? (koren.arhiva as unknown[]).filter(jeTekst) : [];
  return { pocetak: koren.pocetak, naslovi, filmovi, arhiva, izbaceni };
}

/**
 * Tri pitanja za dan: lak, srednji i težak naslov (tim redom). Isti datum uvek daje iste kadrove,
 * pa raspored ne zavisi od toga kad je dan upisan u bazu.
 */
export function filmoviZaDan(u: Pick<UcitaniFilmovi, "pocetak" | "naslovi">, datum: string): Film[] {
  const dan = Math.round((Date.parse(datum) - Date.parse(u.pocetak)) / 86_400_000);
  return TEZINE.map((t) => {
    const grupa = u.naslovi.filter((n) => n.tezina === t);
    // Krug traje koliko ima naslova te težine; posle svakog kruga ide sledeći kadar.
    const krug = Math.floor(dan / grupa.length);
    const mesto = ((dan % grupa.length) + grupa.length) % grupa.length;
    const kadar = ((krug % KADROVA) + KADROVA) % KADROVA;
    const n = grupa[mesto];
    return { naslov: n.naslov, alias: n.alias, slika: n.kadrovi[kadar] };
  });
}

export type DnevniPlanFilmova = { datum: string; filmovi: Film[] };

export function planFilmova(u: Pick<UcitaniFilmovi, "pocetak" | "naslovi">, pocetak: string, dana: number): DnevniPlanFilmova[] {
  return Array.from({ length: dana }, (_, d) => {
    const datum = dodajDane(pocetak, d);
    return { datum, filmovi: filmoviZaDan(u, datum) };
  });
}
