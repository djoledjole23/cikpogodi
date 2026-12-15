import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { beforeAll, describe, expect, it } from "vitest";
import { filmoviZaDan, ucitajFilmove } from "@/lib/content/films";
import { ucitajProizvode } from "@/lib/content/products";
import { planFilmova, seedSql } from "@/lib/content/seed";
import { postojeciKadrovi } from "@/lib/content/slike";
import { omotajPglite, SUPABASE_ZAMENA } from "@/lib/db/pglite";
import type { Db } from "@/lib/db/types";
import { odgovori, posaljiPitanje, stanjeIgre, zapocniIgru } from "@/lib/game/engine";
import type { Identitet, PrikazFilm } from "@/lib/game/types";
import { normalizuj } from "@/lib/match";

const koren = join(__dirname, "..");
const json = (ime: string) => JSON.parse(readFileSync(join(koren, "data", ime), "utf8"));
const ucitani = ucitajFilmove(json("films.json"), postojeciKadrovi(koren));
const POCETAK = "2026-11-01";
/** Dan samo sa filmovima, sa poznatim sadržajem. */
const DAN = "2030-04-04";

let pg: PGlite;
let db: Db;
let brojac = 0;
const gost = (): Identitet => ({ userId: null, deviceId: `cccccccc-0000-4000-8000-${String(++brojac).padStart(12, "0")}` });

beforeAll(async () => {
  pg = new PGlite();
  await pg.exec(SUPABASE_ZAMENA);
  for (const f of readdirSync(join(koren, "supabase/migrations")).sort()) {
    await pg.exec(readFileSync(join(koren, "supabase/migrations", f), "utf8"));
  }
  const proizvodi = ucitajProizvode(json("products.json"));
  const seed = seedSql({ proizvodi: proizvodi.proizvodi, datumCenovnika: proizvodi.datumCenovnika, filmovi: ucitani, pocetak: POCETAK, dana: 14 });
  await pg.exec(seed);
  await pg.exec(seed); // drugi put: bez duplikata i bez greške
  const naslovi = ["Maratonci trče počasni krug", "Mrtav 'ladan", "Klan", "Montevideo, Bog te video!", "Balkanski špijun", "Zona Zamfirova", "Toma", "Parada"];
  await pg.exec(`
    insert into public.daily_quiz (quiz_date, status) values ('${DAN}', 'published');
    ${naslovi
      .map(
        (n, i) => `insert into public.daily_quiz_items (quiz_date, segment, position, film_still_id, snapshot)
      select '${DAN}', 4, ${i + 1}, s.id, jsonb_build_object('naslov', f.title, 'alias', to_jsonb(f.aliases), 'slika', s.image_url)
      from public.films f join public.film_stills s on s.film_id = f.id where f.title = '${n.replace(/'/g, "''")}' order by s.id limit 1;`,
      )
      .join("\n")}
  `);
  db = omotajPglite(pg);
});

describe("films.json i raspored", () => {
  it("120 naslova po 3 kadra (40 lakih, 40 srednjih, 40 teških): fajl postoji, a adresa ne odaje naslov", () => {
    expect(ucitani.naslovi.length).toBe(120);
    expect(ucitani.filmovi.length).toBe(360);
    expect(ucitani.izbaceni).toEqual([]);
    for (const t of ["laka", "srednja", "teska"]) expect(ucitani.naslovi.filter((n) => n.tezina === t).length).toBe(40);
    expect(new Set(ucitani.filmovi.map((f) => f.slika)).size).toBe(360);
    for (const f of [...ucitani.filmovi.map((x) => x.slika), ...ucitani.arhiva]) {
      expect(existsSync(join(koren, "public", f)), f).toBe(true);
      expect(f).toMatch(/^\/kadrovi\/[0-9a-f]{14}\.webp$/);
    }
    // u folderu nema ničega osim tih kadrova i arhive (da ne ostane fajl sa naslovom u imenu)
    expect(readdirSync(join(koren, "public/kadrovi")).sort()).toEqual(
      [...ucitani.filmovi.map((f) => f.slika), ...ucitani.arhiva].map((s) => s.replace("/kadrovi/", "")).sort(),
    );
  });

  it("odbija adresu koja odaje naslov, dupli naslov i naslov bez težine; izbacuje naslov bez 3 kadra", () => {
    const k = (...x: string[]) => x.map((i) => `/kadrovi/${i}.webp`);
    const sve = (dodatak: object[]) => ({
      pocetak: "2026-12-16",
      filmovi: [
        { naslov: "A film", tezina: "laka", kadrovi: k("a1", "a2", "a3") },
        { naslov: "B film", tezina: "srednja", kadrovi: k("b1", "b2", "b3") },
        { naslov: "C film", tezina: "teska", kadrovi: k("c1", "c2", "c3") },
        ...dodatak,
      ],
    });
    expect(() => ucitajFilmove(sve([{ naslov: "Ko to tamo peva", tezina: "laka", kadrovi: ["/kadrovi/ko-to-tamo-peva.jpg", ...k("x", "y")] }]))).toThrow();
    expect(() => ucitajFilmove(sve([{ naslov: "a FILM", tezina: "laka", kadrovi: k("d1", "d2", "d3") }]))).toThrow();
    expect(() => ucitajFilmove(sve([{ naslov: "D film", kadrovi: k("d1", "d2", "d3") }]))).toThrow();
    expect(() => ucitajFilmove({ filmovi: [] })).toThrow();
    const u = ucitajFilmove(sve([{ naslov: "D film", tezina: "laka", kadrovi: k("d1", "d2") }]));
    expect(u.naslovi.map((f) => f.naslov)).toEqual(["A film", "B film", "C film"]);
    expect(u.izbaceni.map((x) => x.razlog)).toEqual(["nema 3 kadra"]);
  });

  it("svakog dana lak, srednji i težak naslov; krug od 40 dana, pa sledeći kadar", () => {
    const p = ucitani.pocetak;
    const prvi = planFilmova(ucitani, p, 120);
    const po = (t: string) => ucitani.naslovi.filter((n) => n.tezina === t);
    prvi.forEach((dan) => {
      expect(dan.filmovi.length).toBe(3);
      ["laka", "srednja", "teska"].forEach((t, i) => expect(po(t).some((n) => n.naslov === dan.filmovi[i].naslov), `${dan.datum} ${t}`).toBe(true));
    });
    // 120 dana = svaki od 360 kadrova tačno jednom
    expect(new Set(prvi.flatMap((d) => d.filmovi.map((f) => f.slika))).size).toBe(360);
    // u krugu od 40 dana svaki naslov tačno jednom, i to sa istim kadrom
    for (let krug = 0; krug < 3; krug++) {
      const dani = prvi.slice(krug * 40, krug * 40 + 40).flatMap((d) => d.filmovi);
      expect(new Set(dani.map((f) => f.naslov)).size).toBe(120);
      for (const f of dani) expect(ucitani.naslovi.find((n) => n.naslov === f.naslov)!.kadrovi[krug]).toBe(f.slika);
    }
    // isti naslov se vraća posle tačno 40 dana, sa sledećim kadrom; posle 120 dana ponovo prvi kadar
    expect(filmoviZaDan(ucitani, "2027-01-25")[0].naslov).toBe(prvi[0].filmovi[0].naslov);
    expect(filmoviZaDan(ucitani, "2027-04-15")).toEqual(prvi[0].filmovi);
    // isti datum, isti kadrovi (ne zavisi od toga kad se dan upiše)
    expect(planFilmova(ucitani, "2026-12-20", 3)).toEqual(prvi.slice(4, 7));
  });

  it("seed: filmovi, kadrovi i stavke su u bazi; spisak filmova više nije javan", async () => {
    const [n] = await db.query<{ filmova: number; kadrova: number; stavki: number }>(
      `select (select count(*) from public.films)::int as filmova, (select count(*) from public.film_stills)::int as kadrova,
              (select count(*) from public.daily_quiz_items where segment = 4 and quiz_date < '2030-01-01')::int as stavki`,
    );
    expect(n).toEqual({ filmova: 120, kadrova: 360, stavki: 42 });
    const polise = await db.query<{ policyname: string }>(`select policyname from pg_policies where tablename in ('films', 'film_stills')`);
    expect(polise).toEqual([]);
  });
});

describe("segment 4: pogodi domaći film/seriju", () => {
  it("u browser ide samo slika, i ona ne odaje naslov", async () => {
    const ja = gost();
    const uvod = await zapocniIgru(db, ja, DAN);
    expect(uvod.trenutno).toMatchObject({ segment: 4, pozicija: 1, ukupno: 8, faza: "uvod" });
    expect(uvod.segmenti[0]).toMatchObject({ n: 4, naziv: "Pogodi domaći film/seriju", max: 160 });
    const s = await posaljiPitanje(db, ja, DAN);
    const pitanje = s.trenutno!.pitanje as { vrsta: string; slika: string };
    expect(Object.keys(pitanje).sort()).toEqual(["slika", "vrsta"]);
    expect(pitanje.slika).toMatch(/^\/kadrovi\/[0-9a-f]{14}\.webp$/);
    expect(normalizuj(JSON.stringify(s))).not.toMatch(/maratonci|pocasni|krug/);
    expect(s.trenutno).toMatchObject({ limitMs: 30000 });
  });

  it("naslov se kuca: prolaze kvačice, ćirilica, omaška i kraći oblik; pogrešan film i „Ne znam” ne", async () => {
    const ja = gost();
    await zapocniIgru(db, ja, DAN);
    const odgovor = async (o: unknown, istek = false) => {
      const s = await posaljiPitanje(db, ja, DAN);
      return odgovori(db, ja, DAN, { itemId: s.trenutno!.itemId, odgovor: o, istek });
    };
    // 1 Maratonci: bez kvačica i sa omaškom
    let r = await odgovor({ tekst: "maratonci trce pocasni krg" });
    expect(r.ocena).toMatchObject({ tacno: true, poeni: 20, maxPoena: 20 });
    expect(r.ocena.prikaz).toMatchObject({ vrsta: "film", naslov: "Maratonci trče počasni krug", odgovor: "maratonci trce pocasni krg", tacno: true });
    // 2 Mrtav 'ladan: bez apostrofa, pa „hladan”
    r = await odgovor({ tekst: "Mrtav ladan" });
    expect(r.ocena.tacno).toBe(true);
    // 3 Klan: ćirilicom; kratak naslov ne trpi omašku
    r = await odgovor({ tekst: "КЛАН" });
    expect(r.ocena.tacno).toBe(true);
    // 4 Montevideo: kraći oblik
    r = await odgovor({ tekst: "montevideo" });
    expect(r.ocena.tacno).toBe(true);
    // 5 Balkanski špijun: pogrešan film
    r = await odgovor({ tekst: "Ko to tamo peva" });
    expect(r.ocena).toMatchObject({ tacno: false, poeni: 0, istek: false });
    expect((r.ocena.prikaz as PrikazFilm).naslov).toBe("Balkanski špijun");
    // 6 Zona Zamfirova: Ne znam
    r = await odgovor({ neZnam: true });
    expect(r.ocena).toMatchObject({ tacno: false, poeni: 0 });
    expect(r.ocena.prikaz).toMatchObject({ neZnam: true, odgovor: null });
    // 7 Toma: „Tom” nije dovoljno (kratak naslov mora tačno), gluposti nisu greška
    r = await odgovor({ tekst: "Tom" });
    expect(r.ocena.tacno).toBe(false);
    // 8 Parada: browser javi istek
    r = await odgovor({ tekst: "Parada" }, true);
    expect(r.ocena).toMatchObject({ tacno: false, poeni: 0, istek: true });
    expect(r.krajSegmenta).toMatchObject({ n: 4, poeni: 80, tok: [2, 2, 2, 2, 0, 0, 0, 0] });
    expect(r.stanje.status).toBe("zavrseno");
    expect(r.stanje.rezultat!.map((x) => x.poeni)).toEqual([20, 20, 20, 20, 0, 0, 0, 0]);
  });

  it("posle 30 sekundi (plus tolerancija) pitanje je propalo", async () => {
    const ja = gost();
    await zapocniIgru(db, ja, DAN);
    const s = await posaljiPitanje(db, ja, DAN);
    await pg.exec(`update public.play_answers set served_at = now() - interval '32 seconds' where item_id = ${s.trenutno!.itemId} and answered_at is null`);
    const posle = await stanjeIgre(db, ja, DAN);
    expect(posle.trenutno).toMatchObject({ pozicija: 2, faza: "sledece" });
    expect(posle.score).toBe(0);
  });
});
