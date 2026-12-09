"use client";
import { useEffect, useRef, useState } from "react";
import { loadChorale, loadIndex, shuffle, type ChoraleData, type IndexEntry } from "./data";

/** Lazily loads a growing random pool of chorale JSON files (index first, then a few at a time). */
export function usePool(filter: (e: IndexEntry) => boolean = () => true, size = 6, prefer?: (e: IndexEntry) => boolean) {
  const [pool, setPool] = useState<ChoraleData[]>([]);
  const [count, setCount] = useState(0);
  const order = useRef<IndexEntry[]>([]);
  const next = useRef(0);
  const f = useRef(filter);
  const pr = useRef(prefer);
  useEffect(() => {
    let dead = false;
    loadIndex().then(async (ix) => {
      let list = shuffle(ix.filter(f.current));
      if (pr.current) {
        // interleave preferred entries so rarer material shows up early
        const yes = list.filter(pr.current), no = list.filter((e) => !pr.current!(e));
        list = [];
        while (yes.length || no.length) { if (yes.length) list.push(yes.shift()!); if (no.length) list.push(no.shift()!); }
      }
      order.current = list;
      setCount(list.length);
      const first = await Promise.all(list.slice(0, size).map((e) => loadChorale(e.id)));
      next.current = size;
      if (!dead) setPool(first);
    });
    return () => {
      dead = true;
    };
  }, [size]);
  /** Swap in one more chorale in the background. */
  const grow = () => {
    const e = order.current[next.current++ % Math.max(1, order.current.length)];
    if (!e) return;
    loadChorale(e.id).then((d) => setPool((p) => (p.some((x) => x.id === d.id) ? p : [...p.slice(-23), d])));
  };
  return { pool, count, grow };
}
