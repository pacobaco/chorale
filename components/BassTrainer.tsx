"use client";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { getEngine } from "@/lib/audio";
import { displayTitle, pick, slice, type ChoraleData, type Note, type Phrase } from "@/lib/data";
import { Mic } from "@/lib/mic";
import { midiName } from "@/lib/pitch";
import { dayStreak, record } from "@/lib/progress";
import { usePool } from "@/lib/usePool";
import { ModeBar, useModeStats } from "./ModeBar";

const PCS = ["C", "C♯/D♭", "D", "E♭/D♯", "E", "F", "F♯/G♭", "G", "A♭/G♯", "A", "B♭/A♯", "B"];
const SHARP_KEYS = ["G major", "D major", "A major", "E major", "B major", "F♯ major", "C♯ major", "E minor", "B minor", "F♯ minor", "C♯ minor", "G♯ minor", "D♯ minor", "A minor"];
const SHARPS: Record<string, string> = { "E♭": "D♯", "A♭": "G♯", "B♭": "A♯" };
/** Spell with sharps in sharp keys (and for the raised 7th in A minor). */
const spell = (n: string, curKey: string) => {
  const m = n.match(/^([A-G][♯♭]?)(-?\d*)$/);
  if (!m) return n;
  const sharpy = SHARP_KEYS.includes(curKey);
  const pc = sharpy && SHARPS[m[1]] && !(curKey === "A minor" && m[1] !== "A♭") ? SHARPS[m[1]] : m[1];
  return pc + m[2];
};
const noteName = (m: number, k: string) => spell(midiName(m), k);
const pcName = (m: number, k: string) => noteName(m, k).replace(/-?\d+$/, "");
type Q = { c: ChoraleData; ph: Phrase; idx: number; bass: Note[]; sop: Note[] };

function makeQ(pool: ChoraleData[], level: number): Q | null {
  const max = level === 1 ? 10 : level === 2 ? 14 : 99;
  const all = pool.flatMap((c) =>
    c.phrases.map((ph, idx) => ({ c, ph, idx, bass: slice(c.parts[3].notes, ph.a, ph.b), sop: slice(c.parts[0].notes, ph.a, ph.b) }))
  ).filter((x) => x.bass.length >= 3 && x.bass.length <= max && (level < 3 ? true : x.bass.length >= 10));
  return all.length ? pick(all) : null;
}

export function BassTrainer() {
  const { pool, grow } = usePool(undefined, 6);
  const { s, setS, days, setDays } = useModeStats("bass");
  const [q, setQ] = useState<Q | null>(null);
  const [mode, setMode] = useState<"tap" | "sing">("tap");
  const [taps, setTaps] = useState<number[]>([]);
  const [result, setResult] = useState<boolean[] | null>(null);
  const [live, setLive] = useState<number | null>(null);
  const [singing, setSinging] = useState(false);
  const [err, setErr] = useState("");
  const mic = useRef<Mic | null>(null);
  const frames = useRef<{ hit: number; n: number }[]>([]);
  const level = s?.level ?? 1;

  useEffect(() => {
    if (pool.length && s && !q) {
      const nq = makeQ(pool, level);
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (nq) setQ(nq);
      else grow();
    }
  }, [pool, s, q, level, grow]);

  const reset = () => { setTaps([]); setResult(null); setLive(null); };
  const next = useCallback(() => { reset(); setQ(makeQ(pool, level)); grow(); }, [pool, level, grow]);
  useEffect(() => () => mic.current?.stop(), []);

  const voices = (withBass: boolean) => q ? [q.sop, [], [], withBass ? q.bass : []] as Note[][] : [];
  const playSop = async (withBass = false) => {
    if (!q) return;
    const e = getEngine();
    await e.unlock();
    e.setGains([1, 0, 0, withBass ? 1 : 0]);
    e.play(voices(withBass), q.ph.a, q.ph.b, level === 1 ? 66 : 76);
  };
  const playStart = async () => {
    if (!q) return;
    const e = getEngine();
    await e.unlock();
    e.setGains([1, 1, 1, 1]);
    e.note(q.bass[0][2], 1.4, 3);
  };

  const finish = (res: boolean[], need: number) => {
    setResult(res);
    const right = res.filter(Boolean).length / res.length;
    const r = record("bass", right >= need);
    setS(r.s);
    setDays(dayStreak(r.p));
  };

  const tap = (pc: number) => {
    if (!q || result) return;
    const e = getEngine();
    const target = q.bass[Math.min(taps.length, q.bass.length - 1)][2];
    // play in the octave nearest the bass's real register
    const m = Math.round((target - pc) / 12) * 12 + pc;
    e.unlock().then(() => { e.setGains([1, 1, 1, 1]); e.note(m, 0.7, 3); });
    setTaps((t) => (t.length < q.bass.length ? [...t, pc] : t));
  };
  useEffect(() => {
    if (q && mode === "tap" && !result && taps.length === q.bass.length)
      // eslint-disable-next-line react-hooks/set-state-in-effect
      finish(q.bass.map((n, i) => ((n[2] % 12) + 12) % 12 === taps[i]), 0.8);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [taps]);

  const sing = async () => {
    if (!q) return;
    setErr("");
    reset();
    const e = getEngine();
    try {
      await e.unlock();
      mic.current = new Mic();
      frames.current = q.bass.map(() => ({ hit: 0, n: 0 }));
      const lead = 2;
      await mic.current.start(e.context, (m) => {
        setLive(m);
        if (m == null || !e.isPlaying()) return;
        const pos = e.position();
        const i = q.bass.findIndex((n) => pos >= n[0] && pos < n[0] + n[1]);
        if (i < 0) return;
        const d = (((m - q.bass[i][2]) % 12) + 18) % 12 - 6; // octave-agnostic distance
        frames.current[i].n++;
        if (Math.abs(d) <= 0.7) frames.current[i].hit++;
      });
      setSinging(true);
      e.setGains([0.7, 0, 0, 0]);
      e.note(q.bass[0][2], 0.9, 3);
      e.onEnd = () => {
        mic.current?.stop();
        setSinging(false);
        setLive(null);
        finish(frames.current.map((f) => f.n > 2 && f.hit / f.n >= 0.5), 0.7);
        e.onEnd = null;
      };
      e.play(voices(false), q.ph.a, q.ph.b, level === 1 ? 60 : 70, { lead });
    } catch {
      setErr("Microphone access was blocked. Allow the mic for this site, or use Tap mode.");
      setSinging(false);
    }
  };
  const stopSing = () => { getEngine().stop(); mic.current?.stop(); setSinging(false); };

  return (
    <section className="mode">
      <ModeBar mode="bass" s={s} days={days} levels={["Short phrases", "Longer phrases", "Full-length lines"]} onLevel={(ns) => { setS(ns); setQ(null); reset(); }} />
      {!q && <p className="hint">Loading chorales…</p>}
      {q && (
        <div className="panel quiz">
          <p className="kicker">Hear the soprano, then find Bach’s bass line · {q.ph.key}</p>
          <div className="tabs" role="tablist">
            <button className={mode === "tap" ? "on" : ""} onClick={() => { setMode("tap"); reset(); }}>Tap the notes</button>
            <button className={mode === "sing" ? "on" : ""} onClick={() => { setMode("sing"); reset(); }}>Sing it (mic)</button>
          </div>
          <div className="row">
            <button className="btn primary" onClick={() => playSop(false)}>▶ Soprano</button>
            <button className="btn" onClick={playStart}>▶ First bass note ({pcName(q.bass[0][2], q.ph.key)})</button>
            {result && <button className="btn" onClick={() => playSop(true)}>▶ Soprano + Bach’s bass</button>}
          </div>
          <div className="slots" aria-label="Bass notes">
            {q.bass.map((n, i) => {
              const done = result != null;
              const v = mode === "tap" ? taps[i] : undefined;
              return (
                <span key={i} className={`slot ${done ? (result![i] ? "right" : "wrong") : v != null ? "filled" : ""}`}>
                  {done ? pcName(n[2], q.ph.key) : v != null ? PCS[v].split("/")[0] : i === 0 ? pcName(n[2], q.ph.key) : "·"}
                </span>
              );
            })}
          </div>
          {mode === "tap" && !result && (
            <>
              <div className="keys">
                {PCS.map((p, i) => (
                  <button key={p} className={`key ${p.includes("/") ? "black" : ""}`} onClick={() => tap(i)}>{p}</button>
                ))}
              </div>
              <div className="row">
                <button className="btn" onClick={() => setTaps(taps.slice(0, -1))} disabled={!taps.length}>⌫ Undo</button>
                <span className="hint">{taps.length} / {q.bass.length} notes · octave doesn’t matter</span>
              </div>
            </>
          )}
          {mode === "sing" && !result && (
            <div className="row">
              {!singing ? (
                <button className="btn primary" onClick={sing}>🎤 Sing the bass with the soprano</button>
              ) : (
                <button className="btn" onClick={stopSing}>■ Stop</button>
              )}
              <span className="pitch-live">{singing ? (live != null ? `You: ${midiName(live)}` : "Listening…") : "Any octave is fine. Headphones help."}</span>
            </div>
          )}
          {err && <p className="notice">{err}</p>}
          {result && (
            <div className={`feedback ${result.filter(Boolean).length / result.length >= (mode === "tap" ? 0.8 : 0.7) ? "good" : "bad"}`}>
              <p><b>{result.filter(Boolean).length} of {result.length} bass notes</b> matched Bach’s line ({q.bass.map((n) => noteName(n[2], q.ph.key)).join(" ")}).</p>
              <p className="hint">{displayTitle(q.c)} (BWV {q.c.bwv}), phrase {q.idx + 1}. <Link href={`/explore/${q.c.id}?phrase=${q.idx}`}>Explore this chorale →</Link></p>
              <div className="row">
                <button className="btn" onClick={reset}>Try again</button>
                <button className="btn primary" onClick={next}>Next phrase →</button>
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
