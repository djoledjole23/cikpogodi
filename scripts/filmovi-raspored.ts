/**
 * Upisuje naslove i kadrove iz data/films.json u bazu i ponovo pravi „Pogodi domaći film/seriju”
 * (segment 4) za dane koji su već u bazi, po rasporedu iz films.json (1 lak + 1 srednji + 1 težak).
 * Dan koji je neko već igrao se ne dira.
 *
 *   npx tsx scripts/filmovi-raspored.ts 2026-12-16 2027-01-31
 *
 * Pravi SQL u supabase/seed/filmovi-<od>-<do>.sql.
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { planFilmova, ucitajFilmove } from "../src/lib/content/films";
import { postojeciKadrovi } from "../src/lib/content/slike";

const [, , od, doDana] = process.argv;
if (!/^\d{4}-\d{2}-\d{2}$/.test(od ?? "") || !/^\d{4}-\d{2}-\d{2}$/.test(doDana ?? "")) {
  console.error("Upotreba: npx tsx scripts/filmovi-raspored.ts YYYY-MM-DD YYYY-MM-DD");
  process.exit(1);
}
const koren = join(__dirname, "..");
const u = ucitajFilmove(JSON.parse(readFileSync(join(koren, "data", "films.json"), "utf8")), postojeciKadrovi(koren));
if (u.izbaceni.length) throw new Error(`Izbačeno: ${u.izbaceni.map((x) => `${x.naziv} (${x.razlog})`).join(", ")}`);
const q = (s: string) => `'${s.replace(/'/g, "''")}'`;
const dana = Math.round((Date.parse(doDana!) - Date.parse(od!)) / 86_400_000) + 1;

const sql: string[] = ["begin;", "", "-- Naslovi i kadrovi (stari naslovi ostaju zbog starih rezultata, ali nisu aktivni)."];
sql.push(`update public.films set active = false where title not in (${u.naslovi.map((n) => q(n.naslov)).join(", ")});`);
for (const n of u.naslovi) {
  const alias = n.alias.length ? `array[${n.alias.map(q).join(", ")}]::text[]` : "'{}'::text[]";
  sql.push(`insert into public.films (title, aliases) values (${q(n.naslov)}, ${alias}) on conflict (title) do update set aliases = excluded.aliases, active = true;`);
  for (const k of n.kadrovi) {
    sql.push(`insert into public.film_stills (film_id, image_url) select id, ${q(k)} from public.films where title = ${q(n.naslov)} on conflict (image_url) do nothing;`);
  }
}
sql.push("", "-- Segment 4 za dane koji već postoje u bazi, a niko ih još nije igrao.");
for (const dan of planFilmova(u, od!, dana)) {
  const slobodan = `exists (select 1 from public.daily_quiz where quiz_date = ${q(dan.datum)}) and not exists (select 1 from public.plays where quiz_date = ${q(dan.datum)})`;
  sql.push(`delete from public.daily_quiz_items where quiz_date = ${q(dan.datum)} and segment = 4 and ${slobodan};`);
  dan.filmovi.forEach((f, i) => {
    const snapshot = { naslov: f.naslov, alias: f.alias, slika: f.slika };
    sql.push(
      `insert into public.daily_quiz_items (quiz_date, segment, position, film_still_id, snapshot) select ${q(dan.datum)}, 4, ${i + 1}, s.id, ${q(JSON.stringify(snapshot))}::jsonb from public.film_stills s where s.image_url = ${q(f.slika)} and ${slobodan} on conflict (quiz_date, segment, position) do nothing;`,
    );
  });
}
sql.push("", "commit;");
mkdirSync(join(koren, "supabase", "seed"), { recursive: true });
const fajl = join(koren, "supabase", "seed", `filmovi-${od}-${doDana}.sql`);
writeFileSync(fajl, sql.join("\n") + "\n");
console.log(`SQL: ${fajl}`);
for (const d of planFilmova(u, od!, Math.min(dana, 5))) console.log(`${d.datum}: ${d.filmovi.map((f) => f.naslov).join(" · ")}`);
