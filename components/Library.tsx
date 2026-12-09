"use client";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { displayTitle, loadIndex, type IndexEntry } from "@/lib/data";

export function Library({ limit }: { limit?: number }) {
  const [ix, setIx] = useState<IndexEntry[]>([]);
  const [q, setQ] = useState("");
  const [mode, setMode] = useState<"all" | "major" | "minor">("all");
  useEffect(() => { loadIndex().then(setIx); }, []);
  const list = useMemo(() => {
    const t = q.trim().toLowerCase();
    return ix.filter((e) =>
      (mode === "all" || e.key.endsWith(mode)) &&
      (!t || `${e.title} ${e.incipit ?? ""} ${e.bwv} ${e.rnum} ${e.key}`.toLowerCase().includes(t))
    );
  }, [ix, q, mode]);
  const shown = limit ? list.slice(0, limit) : list;
  return (
    <div className="library">
      <div className="lib-tools">
        <input type="search" placeholder={`Search ${ix.length || ""} chorales by title, BWV or key…`} value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search chorales" />
        <div className="tabs">
          {(["all", "major", "minor"] as const).map((m) => (
            <button key={m} className={mode === m ? "on" : ""} onClick={() => setMode(m)}>{m === "all" ? "All keys" : m[0].toUpperCase() + m.slice(1)}</button>
          ))}
        </div>
      </div>
      <ul className="lib-list">
        {shown.map((e) => (
          <li key={e.id}>
            <Link href={`/explore/${e.id}`}>
              <span className="lib-no">{e.rnum}</span>
              <span className="lib-title">{displayTitle(e)}</span>
              <span className="lib-meta">BWV {e.bwv} · {e.key} · {e.phrases} phrases</span>
            </Link>
          </li>
        ))}
      </ul>
      {limit && list.length > limit && <p><Link className="btn" href="/explore">See all {list.length} chorales →</Link></p>}
      {!ix.length && <p className="hint">Loading the library…</p>}
    </div>
  );
}
