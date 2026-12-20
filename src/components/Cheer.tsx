"use client";
import { useEffect, useRef, useState } from "react";

/** "Good job" (pass) or "You tried your best" (below the pass mark) screen: pops in, holds for a moment, then animates away on its own. */
export function Cheer({ pct, tier, storageKey, onDone }: { pct: number; tier: "good" | "average" | "low"; storageKey: string; onDone?: () => void }) {
  const [phase, setPhase] = useState<"in" | "out" | "gone">("in");
  const done = useRef(onDone);
  done.current = onDone;
  useEffect(() => {
    try { localStorage.setItem(storageKey, "1"); } catch {}
    const reduce = typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    const t1 = setTimeout(() => setPhase("out"), reduce ? 1800 : 3200);
    const t2 = setTimeout(() => { setPhase("gone"); done.current?.(); }, reduce ? 2000 : 4000);
    return () => { clearTimeout(t1); clearTimeout(t2); };
  }, [storageKey]);
  if (phase === "gone") return null;
  const close = () => setPhase("out");
  return (
    <div role="status" aria-live="polite" onClick={close} className={`cheer-backdrop fixed inset-0 z-50 grid cursor-pointer place-items-center bg-white/85 backdrop-blur-sm ${phase === "out" ? "cheer-fade-out" : "cheer-fade-in"}`}>
      <div className={`flex flex-col items-center px-6 text-center ${phase === "out" ? "cheer-pop-out" : "cheer-pop-in"}`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={{ good: "/good-job.png", average: "/average.png", low: "/tried-best.png" }[tier]} alt="" draggable={false} className="max-h-[52vh] w-auto select-none" />
        <h2 className="font-display mt-4 text-5xl font-light tracking-tight md:text-6xl">{{ good: "Good job!", average: "An average score", low: "You tried your best!" }[tier]}</h2>
        <p className="mt-2 text-base text-ink/60">{{ good: `You passed with ${Math.round(pct)}%.`, average: `You scored ${Math.round(pct)}%. Not bad. A little more practice and you will go higher.`, low: `You scored ${Math.round(pct)}%. Keep practising and you will do better next time.` }[tier]}</p>
      </div>
    </div>
  );
}
