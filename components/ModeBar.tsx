"use client";
import { useEffect, useState } from "react";
import { dayStreak, load, MAX_LEVEL, setLevel, stats, type ModeId, type ModeStats } from "@/lib/progress";

export function useModeStats(mode: ModeId) {
  const [s, setS] = useState<ModeStats | null>(null);
  const [days, setDays] = useState(0);
  useEffect(() => {
    const p = load();
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setS(stats(p, mode));
    setDays(dayStreak(p));
  }, [mode]);
  return { s, setS, days, setDays };
}

export function ModeBar({ mode, s, days, levels, onLevel }: {
  mode: ModeId; s: ModeStats | null; days: number; levels: string[]; onLevel: (s: ModeStats) => void;
}) {
  if (!s) return <div className="modebar" />;
  return (
    <div className="modebar">
      <div className="levels" role="group" aria-label="Level">
        {levels.slice(0, MAX_LEVEL).map((l, i) => (
          <button key={l} className={`lvl ${s.level === i + 1 ? "on" : ""}`} onClick={() => onLevel(setLevel(mode, i + 1))}>
            <b>Level {i + 1}</b>
            <span>{l}</span>
          </button>
        ))}
      </div>
      <div className="stats">
        <span title="Correct answers in a row"><b>{s.streak}</b> streak</span>
        <span title="Best streak"><b>{s.best}</b> best</span>
        <span title="All-time accuracy"><b>{s.total ? Math.round((100 * s.correct) / s.total) : 0}%</b> of {s.total}</span>
        <span title="Days in a row you practiced"><b>{days}</b> day{days === 1 ? "" : "s"} 🔥</span>
      </div>
      <p className="hint">Get 8 of your last 10 right to move up a level automatically.</p>
    </div>
  );
}
