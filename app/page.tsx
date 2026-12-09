import Link from "next/link";
import { Library } from "@/components/Library";
import { HomeProgress } from "@/components/HomeProgress";

const MODES = [
  { href: "/chords", n: "I", t: "Chord ID", d: "Hear a chord from a chorale and name it: quality, then Roman numeral, then inversion." },
  { href: "/bass", n: "II", t: "Bass-line dictation", d: "Hear the soprano, then tap or sing Bach’s bass line. Mic pitch tracking in your browser." },
  { href: "/explore", n: "III", t: "Voice-leading explorer", d: "Play the four parts with solo and mute, with the Roman-numeral analysis under the score." },
  { href: "/cadences", n: "IV", t: "Cadence trainer", d: "Authentic, half, plagal or deceptive? Learn to hear how every phrase ends." },
];

export default function Home() {
  return (
    <>
      <section className="hero">
        <div className="hero-staff" aria-hidden />
        <p className="kicker">Schola Saga · Department of Harmony</p>
        <h1>Chorale</h1>
        <p className="lede">Harmony and ear training with the 371 four-part chorales of J. S. Bach. {""}
          331 distinct settings are loaded here (351 of Riemenschneider’s numbers; a few appear twice), each with a chord-by-chord analysis.</p>
        <div className="hero-voices">
          <span className="hv"><b>I</b> Chords</span><span className="hv"><b>II</b> Bass line</span>
          <span className="hv"><b>III</b> Voice leading</span><span className="hv"><b>IV</b> Cadences</span>
        </div>
      </section>

      <section>
        <h2>Four ways to practice</h2>
        <div className="cards">
          {MODES.map((m) => (
            <Link key={m.href} href={m.href} className="card mode-card">
              <span className="mode-n">{m.n}</span>
              <h3>{m.t}</h3>
              <p className="card-blurb">{m.d}</p>
              <span className="go">Start →</span>
            </Link>
          ))}
        </div>
      </section>

      <HomeProgress />

      <section>
        <h2>The chorales</h2>
        <Library limit={12} />
      </section>

      <section className="sources">
        <h2>Sources &amp; credits</h2>
        <ul>
          <li>Music: J. S. Bach’s four-part chorales (public domain), from the <a href="https://www.music21.org/music21docs/about/referenceCorpus.html">music21 corpus</a>, encoded by Margaret Greentree (jsbchorales.net), numbered after Riemenschneider’s <i>371 Harmonized Chorales</i>. 20 of the 371 aren’t in plain four-part form in that edition and are left out.</li>
          <li>Analysis: produced automatically with <a href="https://www.music21.org">music21</a> (chordify, Krumhansl–Schmuckler key finding per phrase, romanNumeralFromChord). Cadences are labeled only where the last two chords clearly match a pattern. It’s a machine reading, so expect the odd disagreement with a theory textbook.</li>
          <li>Sound: pipe-organ samples from <a href="https://github.com/nbrosowsky/tonejs-instruments">tonejs-instruments</a> by Nicholaus Brosowsky (CC BY 3.0), played with <a href="https://tonejs.github.io">Tone.js</a>. Scores drawn with <a href="https://opensheetmusicdisplay.org">OpenSheetMusicDisplay</a>.</li>
          <li>Your levels and streaks stay in this browser (localStorage). Nothing is uploaded, and the mic audio never leaves your device.</li>
        </ul>
      </section>
    </>
  );
}
