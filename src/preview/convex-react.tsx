"use client";
// PREVIEW ONLY: stands in for `convex/react` so the app can run against the in-memory test backend.
import { getFunctionName } from "convex/server";
import { ConvexError } from "convex/values";
import { useCallback, useEffect, useRef, useState } from "react";

const BASE = process.env.NEXT_PUBLIC_PREVIEW_API || "http://127.0.0.1:4000";
export class ConvexReactClient { constructor(_url?: string) {} }
export function ConvexProvider({ children }: { client?: unknown; children: React.ReactNode }) { return <>{children}</>; }

async function call(kind: "query" | "mutation", ref: unknown, args: unknown) {
  const res = await fetch(`${BASE}/${kind}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ name: getFunctionName(ref as never), args }) });
  const j = await res.json();
  if (j.error !== undefined) throw new ConvexError(j.error);
  return j.value;
}

export function useQuery(ref: unknown, args: unknown) {
  const [state, setState] = useState<{ v?: unknown; e?: unknown; key?: string }>({});
  const key = args === "skip" ? "skip" : JSON.stringify([getFunctionName(ref as never), args]);
  const keyRef = useRef(key);
  keyRef.current = key;
  useEffect(() => {
    if (key === "skip") return;
    let stop = false;
    const run = async () => {
      try { const v = await call("query", ref, args); if (!stop && keyRef.current === key) setState((s) => (s.key === key && JSON.stringify(s.v) === JSON.stringify(v) ? s : { v, key })); }
      catch (e) { if (!stop) setState({ e, key }); }
    };
    run();
    const t = setInterval(run, 1200);
    return () => { stop = true; clearInterval(t); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  if (key === "skip") return undefined;
  if (state.key !== key) return undefined;
  if (state.e) throw state.e;
  return state.v;
}

export function useMutation(ref: unknown) {
  return useCallback((args: unknown) => call("mutation", ref, args), [ref]);
}
