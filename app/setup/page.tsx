"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";
import { useAuth } from "@/lib/auth";
import { errMsg } from "@/lib/hooks";
import { Logo } from "@/components/Shell";
import { Button, Field, Input, Spinner } from "@/components/ui";

export default function Setup() {
  const needed = useQuery(api.auth.setupNeeded, {});
  const setup = useMutation(api.auth.setupAdmin);
  const { signIn } = useAuth();
  const router = useRouter();
  const [name, setName] = useState("");
  const [username, setU] = useState("admin");
  const [pw, setPw] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  if (needed === undefined) return <Spinner />;
  if (needed === false)
    return (
      <div className="grid min-h-screen place-items-center p-6 text-center"><div><p className="text-sm text-muted">Setup has already been completed.</p><Link href="/login/admin" className="mt-3 inline-block text-sm font-medium text-brand">Go to administrator login</Link></div></div>
    );
  return (
    <div className="grid min-h-screen place-items-center p-6">
      <form className="w-full max-w-md space-y-4" onSubmit={async (e) => {
        e.preventDefault(); setErr(""); setBusy(true);
        try { await setup({ name, username, password: pw }); await signIn("admin", username, pw); router.replace("/admin"); } catch (x) { setErr(errMsg(x)); setBusy(false); }
      }}>
        <Logo />
        <h1 className="pt-4 text-3xl font-medium tracking-tight">Create the administrator</h1>
        <p className="text-sm text-muted">This is a one-time step. The administrator can then add teachers, students and parents and give each of them a password.</p>
        <Field label="Full name"><Input value={name} onChange={(e) => setName(e.target.value)} required placeholder="e.g. Mrs. Ada Obi" /></Field>
        <Field label="Username"><Input value={username} onChange={(e) => setU(e.target.value)} required autoCapitalize="none" /></Field>
        <Field label="Password" hint="At least 6 characters"><Input type="password" value={pw} onChange={(e) => setPw(e.target.value)} required minLength={6} autoComplete="new-password" /></Field>
        {err && <p role="alert" className="rounded-xl bg-red-50 px-3.5 py-2.5 text-sm text-red-700">{err}</p>}
        <Button type="submit" loading={busy} className="w-full">Create administrator and continue</Button>
      </form>
    </div>
  );
}
