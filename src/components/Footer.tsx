import Link from "next/link";

export function Footer() {
  return (
    <footer className="footer">
      <p>
        Cene: zvanični cenovnici lanaca, data.gov.rs · Fotografije artikala: proizvođači i trgovci · Muzika: Deezer · Pretrage: Google
        Trends
      </p>
      <nav aria-label="Pravne strane">
        <Link href="/pravila-privatnosti" prefetch={false}>Pravila privatnosti</Link>
        <Link href="/uslovi-koriscenja" prefetch={false}>Uslovi korišćenja</Link>
      </nav>
    </footer>
  );
}
