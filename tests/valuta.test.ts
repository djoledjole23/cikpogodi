import { describe, expect, it } from "vitest";
import { VALUTE, iznos, opisKursa, uDinare } from "@/lib/valuta";
import { uPraznicima } from "@/components/Praznici";

describe("valuta za Pogodi cenu", () => {
  it("prikazuje dinare kao i do sada", () => {
    expect(iznos(1104, VALUTE.RSD)).toBe("1.104 din");
  });
  it("pretvara u evro, marku i denar po kursu NBS", () => {
    expect(iznos(289, VALUTE.EUR)).toBe("2,46 €");
    expect(iznos(289, VALUTE.BAM)).toBe("4,80 KM");
    expect(iznos(289, VALUTE.MKD)).toBe("153 den");
    expect(iznos(117654, VALUTE.EUR)).toBe("1.000,00 €");
  });
  it("unos u valuti se vraća u iste dinare (pogodak ostaje pogodak)", () => {
    const prava = 289;
    for (const v of [VALUTE.EUR, VALUTE.BAM, VALUTE.MKD]) {
      const prikazano = Number(iznos(prava, v).split(" ")[0].replace(/\./g, "").replace(",", "."));
      expect(Math.round(uDinare(prikazano, v))).toBeCloseTo(prava, -0.5);
    }
  });
  it("opis kursa", () => {
    expect(opisKursa(VALUTE.EUR)).toBe("1 € = 117,65 din");
    expect(opisKursa(VALUTE.MKD)).toBe("1 den = 1,8931 din");
  });
});

describe("praznični izgled", () => {
  it("od 1. decembra do 14. januara", () => {
    expect(uPraznicima("2026-11-30")).toBe(false);
    expect(uPraznicima("2026-12-01")).toBe(true);
    expect(uPraznicima("2026-12-31")).toBe(true);
    expect(uPraznicima("2027-01-14")).toBe(true);
    expect(uPraznicima("2027-01-15")).toBe(false);
  });
});
