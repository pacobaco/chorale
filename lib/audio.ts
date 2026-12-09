"use client";
import * as Tone from "tone";
import type { Note } from "./data";

const PPQ = 192;
const tk = (q: number) => `${Math.round(q * PPQ)}i`;
const URLS: Record<string, string> = {};
["A1", "C2", "Ds2", "Fs2", "A2", "C3", "Ds3", "Fs3", "A3", "C4", "Ds4", "Fs4", "A4", "C5", "Ds5", "Fs5", "A5", "C6"].forEach((n) => {
  URLS[n.replace("s", "#")] = `${n}.mp3`;
});

/** Pipe-organ samples (tonejs-instruments, CC BY 3.0), one sampler per voice so each part can be soloed or muted. */
class Engine {
  master = new Tone.Volume(-6).toDestination();
  reverb = new Tone.Reverb({ decay: 3.6, wet: 0.3 }).connect(this.master);
  channels: Tone.Channel[] = [];
  samplers: Tone.Sampler[] = [];
  loaded: Promise<void>;
  part: Tone.Part | null = null;
  private stopId: number | null = null;
  private startQ = 0;
  onEnd: (() => void) | null = null;

  constructor() {
    Tone.getTransport().PPQ = PPQ;
    const pans = [-0.3, -0.1, 0.1, 0.3];
    const loads: Promise<void>[] = [];
    for (let i = 0; i < 4; i++) {
      const ch = new Tone.Channel({ volume: -4, pan: pans[i] }).connect(this.reverb);
      let res!: () => void;
      loads.push(new Promise<void>((r) => (res = r)));
      const s = new Tone.Sampler({ urls: URLS, baseUrl: "/samples/organ/", release: 0.25, onload: () => res() }).connect(ch);
      s.volume.value = -8;
      this.channels.push(ch);
      this.samplers.push(s);
    }
    this.loaded = Promise.all(loads).then(() => undefined);
  }

  async unlock() {
    await Tone.start();
    await this.loaded;
  }

  setGains(g: number[]) {
    g.forEach((v, i) => {
      const ch = this.channels[i];
      if (!ch) return;
      ch.mute = v <= 0.001;
      ch.volume.rampTo(v <= 0.001 ? -60 : Tone.gainToDb(v) - 4, 0.06);
    });
  }

  isPlaying() {
    return Tone.getTransport().state === "started";
  }

  /** Current position in quarter notes (score time). */
  position() {
    return this.startQ + Tone.getTransport().ticks / PPQ;
  }

  /** Play voices[i] (lists of notes in score time) between a and b. */
  play(voices: Note[][], a: number, b: number, bpm: number, opts: { loop?: boolean; lead?: number } = {}) {
    this.stop();
    const tr = Tone.getTransport();
    tr.bpm.value = bpm;
    const lead = opts.lead ?? 0;
    const evs: { time: string; v: number; m: number; d: number }[] = [];
    voices.forEach((ns, v) =>
      ns.forEach((n) => {
        if (n[0] >= b - 1e-6 || n[0] + n[1] <= a + 1e-6) return;
        const s = Math.max(a, n[0]);
        const e = Math.min(b, n[0] + n[1]);
        evs.push({ time: tk(s - a + lead), v, m: n[2], d: e - s });
      })
    );
    this.startQ = a - lead;
    this.part = new Tone.Part((time, ev: { v: number; m: number; d: number }) => {
      const secs = Tone.Time(tk(ev.d)).toSeconds();
      this.samplers[ev.v].triggerAttackRelease(Tone.Frequency(ev.m, "midi").toFrequency(), Math.max(0.06, secs * 0.95), time);
    }, evs).start(0);
    const len = b - a + lead;
    tr.loop = !!opts.loop;
    tr.loopStart = 0;
    tr.loopEnd = tk(len);
    if (!opts.loop) {
      this.stopId = tr.scheduleOnce(() => {
        Tone.getDraw().schedule(() => {
          this.stop();
          this.onEnd?.();
        }, Tone.now());
      }, tk(len + 0.6));
    }
    tr.start("+0.05", 0);
    return (len * 60) / bpm;
  }

  /** A block chord, all voices on one sampler set. */
  chord(midis: number[], secs = 1.6) {
    this.stop();
    const now = Tone.now() + 0.05;
    midis.forEach((m, i) => this.samplers[Math.min(i, 3)].triggerAttackRelease(Tone.Frequency(m, "midi").toFrequency(), secs, now));
  }

  /** A sequence of block chords [midis, beats] at a tempo. */
  chords(seq: { midi: number[]; d: number }[], bpm: number) {
    const voices: Note[][] = [[], [], [], []];
    let t = 0;
    for (const c of seq) {
      const sorted = [...c.midi].sort((x, y) => y - x);
      sorted.slice(0, 4).forEach((m, i) => voices[i].push([t, c.d, m]));
      t += c.d;
    }
    return this.play(voices, 0, t, bpm);
  }

  note(midi: number, secs = 1, voice = 3) {
    this.samplers[voice].triggerAttackRelease(Tone.Frequency(midi, "midi").toFrequency(), secs, Tone.now() + 0.02);
  }

  stop() {
    const tr = Tone.getTransport();
    tr.stop();
    tr.cancel(0);
    if (this.stopId !== null) this.stopId = null;
    this.part?.dispose();
    this.part = null;
    this.samplers.forEach((s) => s.releaseAll());
  }

  get context() {
    return Tone.getContext().rawContext as AudioContext;
  }
}

let engine: Engine | null = null;
export function getEngine() {
  if (!engine) engine = new Engine();
  return engine;
}
