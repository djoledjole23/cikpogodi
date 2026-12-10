// Ulaz za Cloudflare: OpenNext obrađuje sve zahteve, a noćne poslove (vercel.json „crons”)
// ovde pokreće Cloudflare Cron Trigger, tako što pozove istu rutu kao Vercel.
import { AsyncLocalStorage } from "node:async_hooks";
// @ts-ignore: fajl nastaje tek u buildu (opennextjs-cloudflare build)
import handler from "../.open-next/worker.js";

type Env = { CRON_SECRET?: string; HYPERDRIVE?: { connectionString: string } };
type Ctx = { waitUntil(p: Promise<unknown>): void };

// Svaki zahtev dobija svoj kontejner za vezu sa bazom (vidi src/lib/db/index.ts):
// Workers ne dozvoljavaju da se otvorena veza iz jednog zahteva koristi u drugom.
const zahtev = new AsyncLocalStorage<{ db?: Promise<unknown> }>();
(globalThis as unknown as { __cpZahtev?: unknown }).__cpZahtev = zahtev;

function obradi(req: Request, env: Env, ctx: Ctx): Promise<Response> {
  // Baza ide preko Hyperdrive-a (on drži veze ka Supabase-u i prihvata njegov sertifikat).
  // OpenNext prepisuje process.env iz env-a na svakom zahtevu, pa adresu menjamo u env-u.
  const envZaNext = env.HYPERDRIVE?.connectionString ? { ...env, DATABASE_URL: env.HYPERDRIVE.connectionString, CP_HYPERDRIVE: "1" } : env;
  return zahtev.run({}, () => handler.fetch(req, envZaNext, ctx));
}

const POSLOVI: Record<string, string> = {
  "0 2 * * *": "/api/cron/dopuni",
  "0 21 * * *": "/api/cron/klipovi",
};

export default {
  fetch: obradi,
  async scheduled(event: { cron: string }, env: Env, ctx: Ctx) {
    const putanja = POSLOVI[event.cron];
    if (!putanja) return;
    const req = new Request(`https://cikpogodi.online${putanja}`, {
      headers: { authorization: `Bearer ${env.CRON_SECRET ?? ""}` },
    });
    ctx.waitUntil(
      obradi(req, env, ctx).then(async (r: Response) => console.log(`[cron] ${putanja} ${r.status}`, (await r.text()).slice(0, 500))),
    );
  },
};
