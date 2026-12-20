"use client";
import { useMutation, useQuery } from "convex/react";
import type { FunctionReference, OptionalRestArgs } from "convex/server";
import { ConvexError } from "convex/values";
import { useCallback } from "react";
import { useAuth } from "./auth";
import { useToast } from "@/components/Toast";

export function errMsg(e: unknown): string {
  if (e instanceof ConvexError) return typeof e.data === "string" ? e.data : "Something went wrong.";
  const m = (e as Error)?.message ?? "";
  const hit = m.match(/ConvexError: (.*)/);
  if (hit) return hit[1].split("\n")[0].replace(/^"|"$/g, "");
  return "Something went wrong. Please try again.";
}

type WithToken<A> = A extends { token: string } ? Omit<A, "token"> : A;

/** Query with the session token filled in. Returns undefined while loading. */
export function useQ<F extends FunctionReference<"query">>(fn: F, args?: WithToken<F["_args"]> | "skip"): F["_returnType"] | undefined {
  const { token } = useAuth();
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return (useQuery as any)(fn, token && args !== "skip" ? { token, ...(args ?? {}) } : "skip");
}

/** Mutation with the token filled in; throws with a readable message (use `run` for toast handling). */
export function useM<F extends FunctionReference<"mutation">>(fn: F) {
  const { token } = useAuth();
  const m = useMutation(fn);
  const toast = useToast();
  const call = useCallback(
    (args: WithToken<F["_args"]>) => m({ token, ...(args as object) } as unknown as F["_args"]) as Promise<F["_returnType"]>,
    [m, token]
  );
  /** Runs the mutation and shows an error toast on failure. Returns undefined on failure. */
  const run = useCallback(
    async (args: WithToken<F["_args"]>, success?: string): Promise<F["_returnType"] | undefined> => {
      try {
        const r = await call(args);
        if (success) toast(success);
        return r;
      } catch (e) {
        toast(errMsg(e), "err");
        return undefined;
      }
    },
    [call, toast]
  );
  return Object.assign(call, { run });
}

export type { OptionalRestArgs };

export const fmtDate = (t: number) => new Date(t).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
export const fmtDateTime = (t: number) => new Date(t).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
export const toLocalInput = (t: number) => {
  const d = new Date(t);
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 16);
};
export const todayStr = () => toLocalInput(Date.now()).slice(0, 10);
export const initials = (name: string) => name.split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0]?.toUpperCase()).join("");
export const genPassword = () => {
  const chars = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKMNPQRSTUVWXYZ23456789";
  const a = new Uint32Array(8);
  crypto.getRandomValues(a);
  return Array.from(a).map((n) => chars[n % chars.length]).join("");
};
