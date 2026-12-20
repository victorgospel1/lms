"use client";
import { useEffect, useRef, useState } from "react";

/** Fades and slides its children in when scrolled into view. */
export function Reveal({ children, delay = 0, className = "", as: Tag = "div" }: { children: React.ReactNode; delay?: number; className?: string; as?: "div" | "section" | "li" }) {
  const ref = useRef<HTMLElement | null>(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (typeof IntersectionObserver === "undefined") { setSeen(true); return; }
    const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { setSeen(true); io.disconnect(); } }, { threshold: 0.12, rootMargin: "0px 0px -6% 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  const T = Tag as React.ElementType;
  return <T ref={ref} style={{ "--d": `${delay}ms` } as React.CSSProperties} className={`reveal ${seen ? "reveal-in" : ""} ${className}`}>{children}</T>;
}

/** Counts a number up from 0 once it is on screen. Non-numbers are shown as they are. */
export function CountUp({ value, duration = 900 }: { value: React.ReactNode; duration?: number }) {
  const num = typeof value === "number" && isFinite(value) ? value : null;
  const [n, setN] = useState(0);
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (num === null) return;
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (reduce || num === 0) { setN(num); return; }
    let raf = 0;
    let started = false;
    const run = () => {
      if (started) return;
      started = true;
      const t0 = performance.now();
      const tick = (t: number) => {
        const p = Math.min(1, (t - t0) / duration);
        setN(Math.round(num * (1 - Math.pow(1 - p, 3))));
        if (p < 1) raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    };
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") { run(); return () => cancelAnimationFrame(raf); }
    const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { run(); io.disconnect(); } });
    io.observe(el);
    return () => { io.disconnect(); cancelAnimationFrame(raf); };
  }, [num, duration]);
  if (num === null) return <>{value}</>;
  return <span ref={ref}>{n}</span>;
}

/** Counts "4", "100%", "24/7" style strings: animates the leading number only. */
export function CountText({ text }: { text: string }) {
  const m = text.match(/^(\d+)(.*)$/);
  if (!m) return <>{text}</>;
  return <><CountUp value={parseInt(m[1], 10)} />{m[2]}</>;
}
