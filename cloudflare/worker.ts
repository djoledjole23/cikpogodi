// Ulaz za Cloudflare: OpenNext obrađuje sve zahteve, a noćne poslove (vercel.json „crons”)
// ovde pokreće Cloudflare Cron Trigger, tako što pozove istu rutu kao Vercel.
// @ts-ignore: fajl nastaje tek u buildu (opennextjs-cloudflare build)
import handler from "../.open-next/worker.js";

type Env = { CRON_SECRET?: string };

const POSLOVI: Record<string, string> = {
  "0 2 * * *": "/api/cron/dopuni",
  "0 21 * * *": "/api/cron/klipovi",
};

export default {
  fetch: handler.fetch,
  async scheduled(event: { cron: string }, env: Env, ctx: { waitUntil(p: Promise<unknown>): void }) {
    const putanja = POSLOVI[event.cron];
    if (!putanja) return;
    const zahtev = new Request(`https://cikpogodi.online${putanja}`, {
      headers: { authorization: `Bearer ${env.CRON_SECRET ?? ""}` },
    });
    ctx.waitUntil(
      handler.fetch(zahtev, env, ctx).then(async (r: Response) => console.log(`[cron] ${putanja} ${r.status}`, (await r.text()).slice(0, 500))),
    );
  },
};
