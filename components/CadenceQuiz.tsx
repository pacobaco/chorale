"use client";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { getEngine } from "@/lib/audio";
import { displayTitle, pick, type Cadence, type ChoraleData, type Phrase } from "@/lib/data";
import { dayStreak, record } from "@/lib/progress";
import { usePool } from "@/lib/usePool";
import { ModeBar, useModeStats } from "./ModeBar";

const ALL: Cadence[] = ["authentic", "half", "plagal", "deceptive"];
const INFO: Record<Cadence, string> = {
  authentic: "V → I. The phrase comes home and closes.",
  half: "… → V. The phrase pauses on the dominant, like a comma.",
  plagal: "IV → I. The “Amen” close.",
  deceptive: "V → vi. You expect home, and get a surprise.",
};

type Q = { c: ChoraleData; ph: Phrase; idx: number; a: number; answer: Cadence; options: Cadence[] };

function makeQ(pool: ChoraleData[], level: number): Q | null {
  const types: Cadence[] = level === 1 ? ["authentic", "half"] : ALL;
  const all = pool.flatMap((c) => c.phrases.map((ph, idx) => ({ c, ph, idx }))).filter((x) => x.ph.cad && types.includes(x.ph.cad));
  if (!all.length) return null;
  const present = types.filter((t) => all.some((x) => x.ph.cad === t));
  const want = pick(present);
  const x = pick(all.filter((y) => y.ph.cad === want));
  const pen = x.ph.pen != null ? x.c.chords[x.ph.pen] : null;
  // level 3: only the last few beats before the fermata
  const a = level === 3 && pen ? Math.max(x.ph.a, pen.o - 1) : x.ph.a;
  return { ...x, a, answer: x.ph.cad!, options: types };
}

export function CadenceQuiz() {
  const { pool, grow } = usePool((e) => Object.keys(e.cads).length > 0, 12, (e) => !!(e.cads.plagal || e.cads.deceptive));
  const { s, setS, days, setDays } = useModeStats("cadence");
  const [q, setQ] = useState<Q | null>(null);
  const [picked, setPicked] = useState<Cadence | null>(null);
  const level = s?.level ?? 1;

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (pool.length >= 4 && s && !q) setQ(makeQ(pool, level));
  }, [pool, s, q, level]);

  const next = useCallback(() => {
    setPicked(null);
    setQ(makeQ(pool, level));
    grow();
  }, [pool, level, grow]);

  const play = async () => {
    if (!q) return;
    const e = getEngine();
    await e.unlock();
    e.play(q.c.parts.map((p) => p.notes), q.a, q.ph.b, 76);
  };
  const answer = (o: Cadence) => {
    if (!q || picked) return;
    setPicked(o);
    const r = record("cadence", o === q.answer);
    setS(r.s);
    setDays(dayStreak(r.p));
  };
  const pen = q && q.ph.pen != null ? q.c.chords[q.ph.pen] : null;
  const fin = q && q.ph.fin != null ? q.c.chords[q.ph.fin] : null;
  return (
    <section className="mode">
      <ModeBar mode="cadence" s={s} days={days} levels={["Authentic or half", "All four cadences", "Last beats only"]} onLevel={(ns) => { setS(ns); setQ(null); }} />
      {!q && <p className="hint">Loading chorales…</p>}
      {q && (
        <div className="panel quiz">
          <p className="kicker">How does this phrase end?</p>
          <div className="row">
            <button className="btn primary" onClick={play}>▶ Play {level === 3 ? "the cadence" : "the phrase"}</button>
          </div>
          <div className="choices four">
            {q.options.map((o) => (
              <button key={o} onClick={() => answer(o)}
                className={`choice cad ${picked ? (o === q.answer ? "right" : o === picked ? "wrong" : "") : ""}`}>
                <b>{o[0].toUpperCase() + o.slice(1)}</b>
                <span>{INFO[o]}</span>
              </button>
            ))}
          </div>
          {picked && (
            <div className={`feedback ${picked === q.answer ? "good" : "bad"}`}>
              <p><b>{picked === q.answer ? "Right!" : `It was a ${q.answer} cadence.`}</b>{" "}
                In {q.ph.key}, the last two chords are <b>{pen?.rn}</b> → <b>{fin?.rn}</b>.</p>
              <p className="hint">{displayTitle(q.c)} (BWV {q.c.bwv}), phrase {q.idx + 1} of {q.c.phrases.length}. <Link href={`/explore/${q.c.id}?phrase=${q.idx}`}>Explore this chorale →</Link></p>
              <button className="btn primary" onClick={next}>Next cadence →</button>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
