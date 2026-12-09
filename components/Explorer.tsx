"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { getEngine } from "@/lib/audio";
import { displayTitle, loadChorale, type ChoraleData } from "@/lib/data";
import { markDay } from "@/lib/progress";
import { Score, type ScoreHandle } from "./Score";

const V = ["Soprano", "Alto", "Tenor", "Bass"];
const CAD: Record<string, string> = { authentic: "Authentic", half: "Half", plagal: "Plagal", deceptive: "Deceptive" };

export function Explorer({ id }: { id: string }) {
  const [d, setD] = useState<ChoraleData | null>(null);
  const [xml, setXml] = useState<string | null>(null);
  const [err, setErr] = useState(false);
  const [mute, setMute] = useState([false, false, false, false]);
  const [solo, setSolo] = useState<number | null>(null);
  const [bpm, setBpm] = useState(72);
  const [phrase, setPhrase] = useState<number>(-1);
  const [loop, setLoop] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [pos, setPos] = useState(-1);
  const score = useRef<ScoreHandle>(null);
  const raf = useRef(0);
  const live = useRef(false);
  const strip = useRef<HTMLDivElement>(null);

  useEffect(() => {
    loadChorale(id).then(setD).catch(() => setErr(true));
    fetch(`/chorales/${id}.musicxml`).then((r) => r.text()).then(setXml).catch(() => setErr(true));
    const p = new URLSearchParams(window.location.search).get("phrase");
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (p != null && !isNaN(+p)) setPhrase(+p);
    return () => {
      cancelAnimationFrame(raf.current);
      getEngine().stop();
    };
  }, [id]);

  const gains = () => mute.map((m, i) => (solo != null ? (i === solo ? 1 : 0.12) : m ? 0 : 1));
  useEffect(() => {
    if (playing) getEngine().setGains(gains());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mute, solo, playing]);

  const range = (): [number, number] => (d && phrase >= 0 ? [d.phrases[phrase].a, d.phrases[phrase].b] : [0, d?.end ?? 0]);

  const tick = () => {
    const e = getEngine();
    if (!live.current) return;
    const q = e.position();
    setPos(q);
    score.current?.seek(q);
    raf.current = requestAnimationFrame(tick);
  };

  const play = async (from?: number) => {
    if (!d) return;
    const e = getEngine();
    await e.unlock();
    markDay();
    const [a, b] = range();
    e.setGains(gains());
    e.onEnd = () => { live.current = false; setPlaying(false); setPos(-1); score.current?.hideCursor(); };
    e.play(d.parts.map((p) => p.notes), from ?? a, b, bpm, { loop });
    setPlaying(true);
    live.current = true;
    cancelAnimationFrame(raf.current);
    raf.current = requestAnimationFrame(tick);
  };
  const stop = () => { live.current = false; getEngine().stop(); setPlaying(false); setPos(-1); score.current?.hideCursor(); };

  useEffect(() => {
    const el = strip.current?.querySelector(".rn.now") as HTMLElement | null;
    el?.scrollIntoView({ block: "nearest", inline: "center", behavior: "smooth" });
  }, [pos]);

  if (err) return <p className="notice">That chorale couldn’t be loaded. <Link href="/explore">Back to the library</Link></p>;
  if (!d) return <p className="hint">Loading the chorale…</p>;

  return (
    <div className="explorer">
      <header className="mast">
        <p className="kicker"><Link href="/explore">Voice-leading explorer</Link> · Riemenschneider no. {d.rnum}</p>
        <h1>{displayTitle(d)}</h1>
        <p className="lede">J. S. Bach · BWV {d.bwv} · {d.key} · {d.ts} · {d.phrases.length} phrases</p>
      </header>

      <div className="ex-grid">
        <div className="panel">
          <h2 className="ph">Voices</h2>
          {V.map((n, i) => (
            <div className={`mix-row ${solo === i ? "solo" : ""}`} key={n}>
              <span className="mix-name">{n}</span>
              <button className={`chip ${solo === i ? "on" : ""}`} onClick={() => setSolo(solo === i ? null : i)} aria-pressed={solo === i} title={`Solo ${n}`}>S</button>
              <button className={`chip ${mute[i] ? "on" : ""}`} onClick={() => setMute(mute.map((m, j) => (j === i ? !m : m)))} aria-pressed={mute[i]} title={`Mute ${n}`}>M</button>
            </div>
          ))}
          <label className="tempo">Tempo <b>{bpm}</b> bpm
            <input type="range" min={40} max={112} value={bpm} onChange={(e) => setBpm(+e.target.value)} />
          </label>
          <label className="check"><input type="checkbox" checked={loop} onChange={(e) => setLoop(e.target.checked)} /> Loop</label>
          <div className="row">
            {!playing ? <button className="btn primary" onClick={() => play()}>▶ Play {phrase >= 0 ? `phrase ${phrase + 1}` : "all"}</button>
              : <button className="btn" onClick={stop}>■ Stop</button>}
          </div>
        </div>

        <div className="panel">
          <h2 className="ph">Phrases &amp; cadences</h2>
          <div className="phrase-list">
            <button className={`pchip ${phrase < 0 ? "on" : ""}`} onClick={() => { stop(); setPhrase(-1); }}>Whole chorale</button>
            {d.phrases.map((p, i) => (
              <button key={i} className={`pchip ${phrase === i ? "on" : ""}`} onClick={() => { stop(); setPhrase(i); }}>
                {i + 1}{p.cad ? <em>{CAD[p.cad]}</em> : null}<small>{p.key}</small>
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="panel">
        <h2 className="ph">Roman-numeral analysis <span className="hint">(tap a chord to hear it)</span></h2>
        <div className="rn-strip" ref={strip}>
          {d.phrases.map((p, pi) => (phrase < 0 || phrase === pi) && (
            <div className="rn-phrase" key={pi}>
              <span className="rn-key">{pi + 1}. {p.key}:</span>
              {d.chords.map((c, ci) => c.p === pi && (
                <button key={ci} onClick={async () => { const e = getEngine(); await e.unlock(); e.chord(c.midi, 1.4); }}
                  className={`rn ${!c.ok ? "nct" : ""} ${pos >= c.o && pos < c.o + c.d ? "now" : ""} ${ci === p.fin || ci === p.pen ? "cad" : ""}`}
                  title={c.q || "passing sonority"}>
                  {c.rn}
                </button>
              ))}
              {p.cad && <span className="rn-cad">{CAD[p.cad]} cadence</span>}
            </div>
          ))}
        </div>
        <p className="hint">Faded chips are passing sonorities (non-chord tones). Numerals are shown in each phrase’s local key and also appear under the bass staff.</p>
      </div>

      <div className="panel score-panel">
        <Score ref={score} xml={xml} visiblePart={-1} />
      </div>
      <p className="credit">Score: {d.source} (encoded by Margaret Greentree, jsbchorales.net; public domain). Analysis: automatic, by music21 (chordify, Krumhansl key finding, romanNumeralFromChord); it is a machine reading and can disagree with a theory teacher.</p>
    </div>
  );
}
