"use client";
import { useEffect, useState } from "react";

/** Simple loading screen with the logo. Shows on every full page load, then fades away. */
export function Splash() {
  const [phase, setPhase] = useState<"show" | "hide" | "gone">("show");
  useEffect(() => {
    const t1 = setTimeout(() => setPhase("hide"), 1300);
    const t2 = setTimeout(() => setPhase("gone"), 1800);
    return () => { clearTimeout(t1); clearTimeout(t2); };
  }, []);
  if (phase === "gone") return null;
  return (
    <div aria-hidden="true" className={`fixed inset-0 z-[200] grid place-items-center bg-white transition-opacity duration-500 ${phase === "hide" ? "pointer-events-none opacity-0" : "opacity-100"}`}>
      <div className="flex w-[200px] flex-col items-center gap-7">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/logo.png" alt="" draggable={false} className="splash-logo w-full select-none" />
        <div className="h-[3px] w-full overflow-hidden rounded-full bg-light"><div className="splash-bar h-full rounded-full bg-accent" /></div>
      </div>
    </div>
  );
}
