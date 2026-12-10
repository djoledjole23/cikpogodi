"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import { beogradskiDatum } from "@/lib/time";

/**
 * Novogodišnji izgled: sneg koji pada iza sadržaja, lampice na vrhu strane i kapica na logu.
 * Pali se sam od 1. decembra do 14. januara (srpska Nova godina) i sam se gasi, bez nove objave.
 *
 * Sneg je jedan <canvas> iza sadržaja (ne hvata dodire), staje kad je tab u pozadini,
 * a za one kojima smeta kretanje (sistemsko „smanji animacije”) pahulje stoje.
 */
export function uPraznicima(datum: string = beogradskiDatum()): boolean {
  const md = datum.slice(5); // „MM-DD”
  return md >= "12-01" || md <= "01-14";
}

const bezPretplate = () => () => {};

export function Praznici() {
  // Datum se gleda u browseru (strane su gotove unapred), na serveru je uvek „ne”.
  const ukljuceno = useSyncExternalStore(bezPretplate, () => uPraznicima(), () => false);

  useEffect(() => {
    if (!ukljuceno) return;
    document.documentElement.classList.add("praznici");
    return () => document.documentElement.classList.remove("praznici");
  }, [ukljuceno]);

  if (!ukljuceno) return null;
  return (
    <>
      <Sneg />
      <Lampice />
    </>
  );
}

// ───────────────────────── sneg ─────────────────────────

type Pahulja = { x: number; y: number; r: number; brzina: number; njihanje: number; faza: number; providnost: number };

function Sneg() {
  const platno = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const c = platno.current;
    const ctx = c?.getContext("2d");
    if (!c || !ctx) return;

    const mirno = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    let w = 0;
    let h = 0;
    let pahulje: Pahulja[] = [];

    const nova = (biloGde: boolean): Pahulja => ({
      x: Math.random() * w,
      y: biloGde ? Math.random() * h : -8,
      r: 1 + Math.random() * 2.6,
      brzina: 18 + Math.random() * 42, // px u sekundi
      njihanje: 6 + Math.random() * 18,
      faza: Math.random() * Math.PI * 2,
      providnost: 0.35 + Math.random() * 0.5,
    });

    const velicina = () => {
      w = window.innerWidth;
      h = window.innerHeight;
      c.width = Math.round(w * dpr);
      c.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      // Gustina po površini: telefon ~35 pahulja, veliki ekran do 90.
      const broj = Math.min(90, Math.max(25, Math.round((w * h) / 11000)));
      pahulje = Array.from({ length: broj }, () => nova(true));
    };

    const nacrtaj = () => {
      ctx.clearRect(0, 0, w, h);
      for (const p of pahulje) {
        ctx.globalAlpha = p.providnost;
        ctx.beginPath();
        ctx.arc(p.x + Math.sin(p.faza) * p.njihanje, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = "#fff8ee";
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    };

    velicina();
    window.addEventListener("resize", velicina);

    if (mirno) {
      nacrtaj();
      return () => window.removeEventListener("resize", velicina);
    }

    let okvir = 0;
    let pre = performance.now();
    const korak = (sad: number) => {
      const dt = Math.min(0.05, (sad - pre) / 1000);
      pre = sad;
      for (let i = 0; i < pahulje.length; i++) {
        const p = pahulje[i];
        p.y += p.brzina * dt;
        p.faza += dt * 0.9;
        if (p.y > h + 8) pahulje[i] = nova(false);
      }
      nacrtaj();
      okvir = requestAnimationFrame(korak);
    };
    const pokreni = () => {
      cancelAnimationFrame(okvir);
      if (document.hidden) return;
      pre = performance.now();
      okvir = requestAnimationFrame(korak);
    };
    pokreni();
    document.addEventListener("visibilitychange", pokreni);

    return () => {
      cancelAnimationFrame(okvir);
      window.removeEventListener("resize", velicina);
      document.removeEventListener("visibilitychange", pokreni);
    };
  }, []);

  return <canvas ref={platno} className="sneg" aria-hidden="true" />;
}

// ───────────────────────── lampice ─────────────────────────

const BOJE = ["#ff4b33", "#ffd166", "#6ee7b7", "#7cc4ff", "#ff9ad5"];

/** Niz lampica preko vrha strane (žica je blago talasasta, sijalice trepću na smenu). */
function Lampice() {
  const broj = 20;
  return (
    <div className="lampice" aria-hidden="true">
      <svg viewBox="0 0 1000 40" preserveAspectRatio="none" className="lampice-zica">
        <path d="M0 6 Q 25 22 50 6 T 100 6 T 150 6 T 200 6 T 250 6 T 300 6 T 350 6 T 400 6 T 450 6 T 500 6 T 550 6 T 600 6 T 650 6 T 700 6 T 750 6 T 800 6 T 850 6 T 900 6 T 950 6 T 1000 6" />
      </svg>
      {Array.from({ length: broj }, (_, i) => (
        <i
          key={i}
          className="lampica"
          style={{
            left: `${((i + 0.5) / broj) * 100}%`,
            background: BOJE[i % BOJE.length],
            color: BOJE[i % BOJE.length],
            animationDelay: `${(i % 4) * 0.45}s`,
          }}
        />
      ))}
    </div>
  );
}
