"use client";
import { trackSchola } from "./schola";
export type ModeId = "chords" | "bass" | "cadence" | "explore";
export type ModeStats = { level: number; correct: number; total: number; streak: number; best: number; recent: number[] };
export type Progress = { modes: Record<string, ModeStats>; days: string[]; };
const KEY = "chorale.progress.v1";
const blank = (): ModeStats => ({ level: 1, correct: 0, total: 0, streak: 0, best: 0, recent: [] });

export function load(): Progress {
  if (typeof window === "undefined") return { modes: {}, days: [] };
  try {
    const p = JSON.parse(localStorage.getItem(KEY) || "") as Progress;
    if (p && p.modes) return p;
  } catch {}
  return { modes: {}, days: [] };
}
export function stats(p: Progress, m: ModeId) {
  return p.modes[m] ?? blank();
}
const today = () => new Date().toLocaleDateString("en-CA");
/** Consecutive practice days ending today (or yesterday). */
export function dayStreak(p: Progress) {
  const set = new Set(p.days);
  let n = 0;
  const d = new Date();
  if (!set.has(today())) d.setDate(d.getDate() - 1);
  while (set.has(d.toLocaleDateString("en-CA"))) {
    n++;
    d.setDate(d.getDate() - 1);
  }
  return n;
}
export const MAX_LEVEL = 3;
/** Record an answer; level up after 8 of the last 10 right, level down after 3 of the last 10. */
export function record(m: ModeId, ok: boolean): { p: Progress; s: ModeStats; leveled: number } {
  const p = load();
  const s = { ...stats(p, m) };
  s.total++;
  if (ok) { s.correct++; s.streak++; s.best = Math.max(s.best, s.streak); } else s.streak = 0;
  s.recent = [...s.recent, ok ? 1 : 0].slice(-10);
  let leveled = 0;
  const right = s.recent.reduce((a, b) => a + b, 0);
  if (s.recent.length >= 10 && right >= 8 && s.level < MAX_LEVEL) { s.level++; s.recent = []; leveled = 1; }
  p.modes[m] = s;
  if (!p.days.includes(today())) p.days = [...p.days, today()].slice(-400);
  localStorage.setItem(KEY, JSON.stringify(p));
  trackSchola("chorale", { kind: "practice", piece: m, score: ok ? 1 : 0, mastered: !!leveled, meta: { level: s.level } });
  return { p, s, leveled };
}
export function setLevel(m: ModeId, level: number) {
  const p = load();
  const s = { ...stats(p, m), level, recent: [] };
  p.modes[m] = s;
  localStorage.setItem(KEY, JSON.stringify(p));
  return s;
}
export function markDay() {
  const p = load();
  if (!p.days.includes(today())) { p.days = [...p.days, today()].slice(-400); localStorage.setItem(KEY, JSON.stringify(p)); }
}
