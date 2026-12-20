"use client";
import { ConvexProvider, ConvexReactClient } from "convex/react";
import { useEffect, useMemo } from "react";
import { AuthProvider } from "@/lib/auth";
import { ToastProvider } from "@/components/Toast";
import { Splash } from "@/components/Splash";

/** If a JS chunk ever fails to load (stale cache after a restart), reload once instead of showing an error. */
function useChunkRecovery() {
  useEffect(() => {
    const isChunkErr = (e: unknown) => {
      const x = e as { name?: string; message?: string } | undefined;
      return !!x && (x.name === "ChunkLoadError" || /Loading chunk .* failed|Failed to load chunk/i.test(x.message || ""));
    };
    const recover = () => {
      try {
        const last = Number(sessionStorage.getItem("lms_chunk_reload") || 0);
        if (Date.now() - last < 10000) return; // avoid reload loops
        sessionStorage.setItem("lms_chunk_reload", String(Date.now()));
      } catch {}
      window.location.reload();
    };
    const onErr = (ev: ErrorEvent) => { if (isChunkErr(ev.error) || isChunkErr({ message: ev.message })) recover(); };
    const onRej = (ev: PromiseRejectionEvent) => { if (isChunkErr(ev.reason)) recover(); };
    window.addEventListener("error", onErr);
    window.addEventListener("unhandledrejection", onRej);
    return () => { window.removeEventListener("error", onErr); window.removeEventListener("unhandledrejection", onRej); };
  }, []);
}

export function Providers({ children }: { children: React.ReactNode }) {
  useChunkRecovery();
  const client = useMemo(() => new ConvexReactClient(process.env.NEXT_PUBLIC_CONVEX_URL || "http://127.0.0.1:3210"), []);
  if (!process.env.NEXT_PUBLIC_CONVEX_URL && process.env.NODE_ENV === "production" && !process.env.NEXT_PUBLIC_PREVIEW) {
    return <div className="p-10 text-sm">NEXT_PUBLIC_CONVEX_URL is not set. Run <code>npx convex dev</code> and add the URL to .env.local.</div>;
  }
  return (
    <ConvexProvider client={client}>
      <ToastProvider>
        <AuthProvider>{children}</AuthProvider>
        <Splash />
      </ToastProvider>
    </ConvexProvider>
  );
}
