export type Note = [number, number, number, number?]; // onset (quarters), duration, midi, fermata
export type Chord = { o: number; d: number; rn: string; q: string; inv: number; ok: number; p: number; midi: number[] };
export type Cadence = "authentic" | "half" | "plagal" | "deceptive";
export type Phrase = { a: number; f: number; b: number; key: string; cad: Cadence | null; pen: number | null; fin: number | null };
export type ChoraleData = {
  id: string; bwv: string; rnum: number; title: string; incipit?: string; key: string; ts: string; end: number;
  parts: { name: string; notes: Note[] }[]; chords: Chord[]; phrases: Phrase[]; source: string;
};
export type IndexEntry = {
  id: string; bwv: string; rnum: number; title: string; incipit?: string; key: string; ts: string; phrases: number;
  cads: Partial<Record<Cadence, number>>; chords: number;
};

export const displayTitle = (c: { title: string; incipit?: string; bwv: string }) =>
  c.title || (c.incipit ? `“${c.incipit}”` : `Chorale BWV ${c.bwv}`);

let indexP: Promise<IndexEntry[]> | null = null;
export function loadIndex() {
  if (!indexP) indexP = fetch("/chorales/index.json").then((r) => r.json());
  return indexP;
}
const cache = new Map<string, Promise<ChoraleData>>();
export function loadChorale(id: string) {
  let p = cache.get(id);
  if (!p) {
    p = fetch(`/chorales/${id}.json`).then((r) => {
      if (!r.ok) throw new Error("not found");
      return r.json();
    });
    cache.set(id, p);
  }
  return p;
}

export const pick = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)];
export function shuffle<T>(a: T[]) {
  const b = a.slice();
  for (let i = b.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [b[i], b[j]] = [b[j], b[i]];
  }
  return b;
}

/** Notes of one voice inside [a, b), clipped. */
export function slice(notes: Note[], a: number, b: number): Note[] {
  return notes.filter((n) => n[0] < b - 1e-6 && n[0] + n[1] > a + 1e-6).map((n) => {
    const s = Math.max(n[0], a);
    const e = Math.min(n[0] + n[1], b);
    return [s, e - s, n[2]] as Note;
  });
}
