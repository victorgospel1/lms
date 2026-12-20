"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { useQuery } from "convex/react";
import { api } from "../convex/_generated/api";
import { useAuth } from "@/lib/auth";
import { APP_NAME, ROLE_LABEL, type Role } from "@/lib/config";
import { Logo } from "@/components/Shell";

const PORTALS: { role: Role; icon: string; tone: string; text: string }[] = [
  { role: "admin", icon: "fa-user-shield", tone: "bg-mint", text: "Manage users, classes, teachers, messages and reports." },
  { role: "teacher", icon: "fa-chalkboard-user", tone: "bg-sand", text: "Set assignments and CBTs, take attendance, grade work." },
  { role: "student", icon: "fa-user-graduate", tone: "bg-sky", text: "Do assignments, write CBTs and exams, see your grades instantly." },
  { role: "parent", icon: "fa-people-roof", tone: "bg-mint", text: "Follow your child's results, attendance and messages." },
];

const Rings = ({ className, color = "currentColor", n = 3, w = 52 }: { className?: string; color?: string; n?: number; w?: number }) => (
  <svg className={className} width={w} height={22} viewBox={`0 0 ${10 + n * 14} 22`} fill="none" stroke={color} strokeWidth="1.4" aria-hidden="true">
    {Array.from({ length: n }).map((_, i) => <ellipse key={i} cx={13 + i * 13} cy="11" rx="10" ry="9.5" />)}
  </svg>
);

/** Hero side image: just the character. */
function SideImage() {
  return (
    <div className="flex justify-center lg:justify-end">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/good-job.png" alt="" draggable={false} className="h-[340px] w-auto select-none sm:h-[420px] lg:h-[520px]" />
    </div>
  );
}

export default function Home() {
  const { user } = useAuth();
  const router = useRouter();
  const needsSetup = useQuery(api.auth.setupNeeded, {});
  useEffect(() => { if (user) router.replace(`/${user.role}`); }, [user, router]);
  return (
    <div className="flex min-h-screen flex-col bg-white">
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between gap-4 px-6 py-5 md:px-12">
        <Link href="/" aria-label={APP_NAME}><Logo size={22} /></Link>
        <nav className="hidden items-center gap-9 text-sm md:flex">
          {(["student", "teacher", "parent", "admin"] as Role[]).map((r) => <Link key={r} href={`/login/${r}`} className="text-ink/80 transition hover:text-ink">{ROLE_LABEL[r] === "Administrator" ? "Admin" : ROLE_LABEL[r]}</Link>)}
        </nav>
        <Link href="/login/student" className="rounded-full border border-ink/70 px-6 py-2 text-sm transition hover:bg-ink hover:text-white">Sign in</Link>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-6 md:px-12">
        <section className="grid items-center gap-10 py-10 md:py-16 lg:grid-cols-[1.05fr_1fr]">
          <div>
            <h1 className="font-display text-[40px] font-medium leading-[1.12] tracking-tight sm:text-5xl lg:text-[56px]"><span className="block whitespace-nowrap">A new way to learn</span><span className="block whitespace-nowrap">&amp; get knowledge</span></h1>
            <p className="mt-7 max-w-md text-[17px] leading-relaxed text-ink/80">{APP_NAME} brings assignments, tests with instant grading, attendance and report cards together for students, teachers and parents.</p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link href="/login/student" className="rounded-full bg-accent px-7 py-3 text-sm text-ink transition hover:brightness-95">Join the Class</Link>
              <a href="#portals" className="rounded-full border border-ink/70 px-7 py-3 text-sm transition hover:bg-ink hover:text-white">Learn more</a>
            </div>
            {needsSetup === true && (
              <Link href="/setup" className="mt-6 inline-flex w-fit items-center gap-2 rounded-full bg-ink px-5 py-2.5 text-sm text-white"><i className="fa-solid fa-wand-magic-sparkles" /> First time here? Create the administrator account</Link>
            )}
            <div className="mt-14 flex items-center gap-7">
              <div><p className="font-display text-3xl font-normal">4</p><p className="mt-1 text-sm text-muted">Portals</p></div>
              <span className="h-12 w-px bg-ink/50" />
              <div><p className="font-display text-3xl font-normal">100%</p><p className="mt-1 text-sm text-muted">Auto-graded CBTs</p></div>
              <span className="h-12 w-px bg-ink/50" />
              <div><Rings n={2} w={40} className="text-ink" /><p className="mt-1 text-sm text-muted">Report cards</p></div>
            </div>
          </div>
          <SideImage />
        </section>

        <section id="portals" className="scroll-mt-6 pb-20 pt-6">
          <h2 className="font-display text-3xl font-normal tracking-tight">Choose your portal</h2>
          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {PORTALS.map((p) => (
              <Link key={p.role} href={`/login/${p.role}`} className="group flex flex-col rounded-3xl border border-line bg-white p-5 transition hover:-translate-y-0.5 hover:shadow-md">
                <span className={`grid h-11 w-11 place-items-center rounded-xl text-ink/70 ${p.tone}`}><i className={`fa-solid ${p.icon}`} /></span>
                <p className="font-display mt-4 text-xl">{ROLE_LABEL[p.role]} login</p>
                <p className="mt-1 text-xs leading-relaxed text-muted">{p.text}</p>
                <p className="mt-auto pt-4 text-xs font-medium text-brand">Sign in <i className="fa-solid fa-arrow-right ml-1 transition group-hover:translate-x-1" /></p>
              </Link>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
