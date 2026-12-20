"use client";
import Link from "next/link";
import { notFound, useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useAuth } from "@/lib/auth";
import { ROLES, ROLE_LABEL, type Role } from "@/lib/config";
import { errMsg } from "@/lib/hooks";
import { Logo } from "@/components/Shell";
import { Button, Field, Input } from "@/components/ui";

const HINT: Record<Role, string> = {
  admin: "Sign in to manage the whole school.",
  teacher: "Sign in to set work and track your classes.",
  student: "Use the username and password given to you by your school.",
  parent: "Use the username and password given to you by your school.",
};

export default function Login() {
  const { role } = useParams<{ role: string }>();
  const r = role as Role;
  if (!ROLES.includes(r)) notFound();
  const { signIn, user } = useAuth();
  const router = useRouter();
  const [username, setU] = useState("");
  const [password, setP] = useState("");
  const [show, setShow] = useState(false);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [shakeKey, setShakeKey] = useState(0);
  useEffect(() => { if (user) router.replace(`/${user.role}`); }, [user, router]);
  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="flex flex-col px-6 py-6 md:px-14">
        <Link href="/"><Logo /></Link>
        <div className="anim-up mx-auto flex w-full max-w-sm flex-1 flex-col justify-center py-10">
          <p className="text-sm font-medium text-brand">{ROLE_LABEL[r]} portal</p>
          <h1 className="mt-2 text-3xl font-medium tracking-tight">Welcome back</h1>
          <p className="mt-2 text-sm text-muted">{HINT[r]}</p>
          <form key={shakeKey} className={shakeKey ? "anim-shake mt-8 space-y-4" : "mt-8 space-y-4"} onSubmit={async (e) => {
            e.preventDefault(); setErr(""); setBusy(true);
            try { await signIn(r, username, password); router.replace(`/${r}`); } catch (x) { setErr(errMsg(x)); setBusy(false); setShakeKey((k) => k + 1); }
          }}>
            <Field label="Username"><Input value={username} onChange={(e) => setU(e.target.value)} autoComplete="username" autoCapitalize="none" required placeholder={r === "admin" ? "admin" : r === "teacher" ? "tch0001" : r === "student" ? "stu0001" : "par0001"} /></Field>
            <Field label="Password">
              <div className="relative">
                <Input type={show ? "text" : "password"} value={password} onChange={(e) => setP(e.target.value)} autoComplete="current-password" required className="pr-11" />
                <button type="button" onClick={() => setShow(!show)} aria-label={show ? "Hide password" : "Show password"} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted hover:text-ink"><i className={`fa-solid ${show ? "fa-eye-slash" : "fa-eye"}`} /></button>
              </div>
            </Field>
            {err && <p role="alert" className="rounded-xl bg-red-50 px-3.5 py-2.5 text-sm text-red-700"><i className="fa-solid fa-circle-exclamation mr-2" />{err}</p>}
            <Button type="submit" loading={busy} className="w-full">Sign in</Button>
          </form>
          <p className="mt-6 text-xs text-muted">Forgot your password? Ask your school administrator to reset it for you.</p>
          <div className="mt-8 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
            <span>Other portals:</span>
            {ROLES.filter((x) => x !== r).map((x) => <Link key={x} href={`/login/${x}`} className="text-brand hover:underline">{ROLE_LABEL[x]}</Link>)}
          </div>
        </div>
      </div>
      <div className="hidden items-center justify-center bg-light lg:flex">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/good-job.png" alt="" draggable={false} className="anim-right float h-[72vh] max-h-[640px] w-auto select-none" />
      </div>
    </div>
  );
}
