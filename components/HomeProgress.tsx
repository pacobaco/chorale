"use client";
import { useEffect, useState } from "react";
import { dayStreak, load, stats, type Progress } from "@/lib/progress";

const M = [["chords", "Chord ID"], ["bass", "Bass line"], ["cadence", "Cadences"]] as const;
export function HomeProgress() {
  const [p, setP] = useState<Progress | null>(null);
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => setP(load()), []);
  if (!p || !Object.keys(p.modes).length) return null;
  return (
    <section>
      <h2>Your progress</h2>
      <div className="progress-row">
        <div className="pstat"><b>{dayStreak(p)}</b><span>day streak 🔥</span></div>
        {M.map(([id, name]) => {
          const s = stats(p, id);
          return (
            <div className="pstat" key={id}><b>Level {s.level}</b><span>{name} · {s.correct}/{s.total} right · best streak {s.best}</span></div>
          );
        })}
      </div>
    </section>
  );
}
