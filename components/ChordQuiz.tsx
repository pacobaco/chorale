"use client";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { getEngine } from "@/lib/audio";
import { displayTitle, pick, shuffle, type Chord, type ChoraleData } from "@/lib/data";
import { dayStreak, record } from "@/lib/progress";
import { usePool } from "@/lib/usePool";
import { ModeBar, useModeStats } from "./ModeBar";

const QUALS: Record<string, string> = {
  "major triad": "Major",
  "minor triad": "Minor",
  "diminished triad": "Diminished",
  "dominant seventh chord": "Dominant 7th",
};
const L2_MAJOR = ["I", "ii", "iii", "IV", "V", "V7", "vi", "viio"];
const L2_MINOR = ["i", "iio", "III", "iv", "V", "V7", "VI", "viio"];
const INV_TRIAD = ["", "6", "64"];
const INV_SEV = ["7", "65", "43", "42"];
const INV_NAME: Record<string, string> = { "": "root position", "6": "1st inversion", "64": "2nd inversion", "7": "root position", "65": "1st inversion", "43": "2nd inversion", "42": "3rd inversion" };

function splitRn(rn: string) {
  const m = rn.match(/^([b#]?(?:VII|VI|V|IV|III|II|I|vii|vi|v|iv|iii|ii|i)[o/ø+]?)(\d*)$/);
  return m ? { base: m[1], fig: m[2] } : null;
}

type Q = { c: ChoraleData; chord: Chord; answer: string; options: string[]; key: string; tonic: Chord | null };

function makeQ(pool: ChoraleData[], level: number): Q | null {
  for (let tries = 0; tries < 60; tries++) {
    const c = pick(pool);
    if (!c) return null;
    let cands = c.chords.filter((x) => x.ok && x.d >= 1);
    if (level === 1) {
      const qs = Object.keys(QUALS);
      const want = pick(qs);
      cands = cands.filter((x) => x.q === want);
    } else if (level === 2) {
      cands = cands.filter((x) => {
        const s = splitRn(x.rn);
        return s && x.inv === 0 && [...L2_MAJOR, ...L2_MINOR].includes(x.rn);
      });
    } else cands = cands.filter((x) => splitRn(x.rn));
    if (!cands.length) continue;
    const chord = pick(cands);
    const ph = c.phrases[chord.p];
    const minor = ph.key.endsWith("minor");
    const tonic = c.chords.find((x) => x.p === chord.p && x.ok && (x.rn === "I" || x.rn === "i")) ?? c.chords.find((x) => x.ok && (x.rn === "I" || x.rn === "i")) ?? null;
    let answer: string, options: string[];
    if (level === 1) {
      answer = QUALS[chord.q];
      options = Object.values(QUALS);
    } else if (level === 2) {
      answer = chord.rn;
      options = minor ? L2_MINOR : L2_MAJOR;
      if (!options.includes(answer)) options = [...options, answer];
    } else {
      answer = chord.rn;
      const s = splitRn(chord.rn)!;
      const sev = INV_SEV.includes(s.fig);
      const invs = (sev ? INV_SEV : INV_TRIAD).map((f) => s.base + f);
      const others = shuffle((minor ? L2_MINOR : L2_MAJOR).filter((b) => !b.startsWith(s.base))).slice(0, 3).map((b) => (splitRn(b)?.base ?? b) + (sev ? s.fig || "7" : s.fig));
      options = shuffle(Array.from(new Set([answer, ...invs, ...others]))).slice(0, 7);
      if (!options.includes(answer)) options[0] = answer;
      options = shuffle(options);
    }
    return { c, chord, answer, options, key: ph.key, tonic };
  }
  return null;
}

export function ChordQuiz() {
  const { pool, count, grow } = usePool();
  const { s, setS, days, setDays } = useModeStats("chords");
  const [q, setQ] = useState<Q | null>(null);
  const [picked, setPicked] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const level = s?.level ?? 1;

  const next = useCallback(() => {
    setPicked(null);
    setQ(makeQ(pool, level));
    grow();
  }, [pool, level, grow]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (pool.length && s && !q) setQ(makeQ(pool, level));
  }, [pool, s, q, level]);

  const play = async (ctx: boolean) => {
    if (!q) return;
    setBusy(true);
    const e = getEngine();
    await e.unlock();
    if (ctx) {
      const a = Math.max(0, q.chord.o - 4);
      e.play(q.c.parts.map((p) => p.notes), a, q.chord.o + q.chord.d, 72);
    } else {
      const seq = [];
      if (q.tonic && level > 1) seq.push({ midi: q.tonic.midi, d: 2 }, { midi: [], d: 0.6 });
      seq.push({ midi: q.chord.midi, d: 3 });
      e.chords(seq, 66);
    }
    setTimeout(() => setBusy(false), 400);
  };

  const answer = (o: string) => {
    if (!q || picked) return;
    setPicked(o);
    const r = record("chords", o === q.answer);
    setS(r.s);
    setDays(dayStreak(r.p));
  };

  const ok = picked && q && picked === q.answer;
  return (
    <section className="mode">
      <ModeBar mode="chords" s={s} days={days} levels={["Chord quality", "Roman numeral", "Numeral + inversion"]} onLevel={(ns) => { setS(ns); setQ(null); }} />
      {!q && <p className="hint">{count ? "Loading chorales…" : "Loading the chorale library…"}</p>}
      {q && (
        <div className="panel quiz">
          <p className="kicker">{level === 1 ? "What kind of chord is this?" : `Name the chord · key: ${q.key}`}</p>
          <div className="row">
            <button className="btn primary" onClick={() => play(false)} disabled={busy}>▶ {level > 1 ? "Tonic, then chord" : "Play chord"}</button>
            <button className="btn" onClick={() => play(true)}>▶ Hear it in the chorale</button>
          </div>
          <div className="choices">
            {q.options.map((o) => (
              <button key={o} onClick={() => answer(o)}
                className={`choice ${picked ? (o === q.answer ? "right" : o === picked ? "wrong" : "") : ""}`}>
                {o}
              </button>
            ))}
          </div>
          {picked && (
            <div className={`feedback ${ok ? "good" : "bad"}`}>
              <p><b>{ok ? "Right!" : `It was ${q.answer}.`}</b>{" "}
                In {q.key}, music21 reads this chord as <b>{q.chord.rn}</b> ({q.chord.q}
                {splitRn(q.chord.rn) ? `, ${INV_NAME[splitRn(q.chord.rn)!.fig] ?? ""}` : ""}).
              </p>
              <p className="hint">From {displayTitle(q.c)} (BWV {q.c.bwv}), phrase {q.chord.p + 1}. <Link href={`/explore/${q.c.id}?phrase=${q.chord.p}`}>Explore this chorale →</Link></p>
              <button className="btn primary" onClick={next}>Next chord →</button>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
