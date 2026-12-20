"use client";
import { createContext, useCallback, useContext, useState } from "react";

type T = { id: number; msg: string; kind: "ok" | "err" };
const Ctx = createContext<(msg: string, kind?: "ok" | "err") => void>(() => {});
export const useToast = () => useContext(Ctx);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<T[]>([]);
  const push = useCallback((msg: string, kind: "ok" | "err" = "ok") => {
    const id = Date.now() + Math.random();
    setItems((x) => [...x, { id, msg, kind }]);
    setTimeout(() => setItems((x) => x.filter((i) => i.id !== id)), 4500);
  }, []);
  return (
    <Ctx.Provider value={push}>
      {children}
      <div className="no-print fixed bottom-5 right-5 z-[100] flex flex-col gap-2">
        {items.map((i) => (
          <div key={i.id} className={`toast-in flex max-w-sm items-start gap-3 rounded-2xl px-4 py-3 text-sm shadow-lg ${i.kind === "ok" ? "bg-ink text-white" : "bg-red-600 text-white"}`}>
            <i className={`fa-solid mt-0.5 ${i.kind === "ok" ? "fa-circle-check" : "fa-circle-exclamation"}`} />
            <span>{i.msg}</span>
          </div>
        ))}
      </div>
    </Ctx.Provider>
  );
}
