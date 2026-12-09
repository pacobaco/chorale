import Link from "next/link";
import { ScholaButton } from "./ScholaButton";

export function SiteHeader() {
  return (
    <div className="site-bar">
      <Link href="/" className="site-brand" aria-label="Chorale home">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/brand/emblem.svg" alt="" width={44} height={44} className="site-emblem" />
        <span className="site-wordmark">Chorale</span>
      </Link>
      <nav className="site-nav" aria-label="Modes">
        <Link href="/chords">Chords</Link>
        <Link href="/bass">Bass line</Link>
        <Link href="/explore">Explorer</Link>
        <Link href="/cadences">Cadences</Link>
      </nav>
      <div className="site-right">
        <ScholaButton />
        <a className="site-credit" href="https://sagadoglabs.com" rel="noopener">By Saga Dog Labs</a>
      </div>
    </div>
  );
}
