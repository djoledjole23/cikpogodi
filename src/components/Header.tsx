import Link from "next/link";
import { NalogLink } from "./NalogLink";
import { SoundToggle } from "./SoundToggle";

/** Zaglavlje. `logo` se gasi na početnoj, gde je veliki logo odmah ispod. Nema ničeg što zavisi od servera,
 *  pa su strane gotove unapred (CDN), a deo sa nalogom popunjava browser. */
export function Header({ logo = true }: { logo?: boolean }) {
  return (
    <header className="header">
      <nav className="header-nav" aria-label="Glavni meni">
        {logo && (
          <Link href="/" className="header-logo" aria-label="Čik Pogodi! – početna">
            Čik&nbsp;<span>Pogodi!</span>
          </Link>
        )}
        <Link href="/rang-lista" className="nav-link" prefetch={false}>
          Rang lista
        </Link>
        <NalogLink />
      </nav>
      <SoundToggle />
    </header>
  );
}
