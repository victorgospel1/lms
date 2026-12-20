"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";
import { useAuth } from "@/lib/auth";
import { APP_NAME, ROLE_LABEL, type Role } from "@/lib/config";
import { Logo } from "@/components/Shell";

const PORTALS: { role: Role; icon: string; text: string }[] = [
  { role: "student", icon: "fa-user-graduate", text: "Do assignments, write CBTs and exams, see your grades instantly." },
  { role: "teacher", icon: "fa-chalkboard-user", text: "Set assignments and CBTs, take attendance, grade work." },
  { role: "parent", icon: "fa-people-roof", text: "Follow your child's results, attendance and messages." },
  { role: "admin", icon: "fa-user-shield", text: "Manage users, classes, teachers, messages and reports." },
];
const NAV = [
  { label: "Students", href: "/login/student" },
  { label: "Teachers", href: "/login/teacher" },
  { label: "Parents", href: "/login/parent" },
  { label: "Admin", href: "/login/admin" },
];

const BLOB = "[clip-path:polygon(8%_0,100%_12%,94%_100%,0_90%)]";

/** App-window mock (design size 480x480), scaled on small screens. */
function AppWindow() {
  return (
    <div className="relative mx-auto h-[360px] w-[360px] sm:h-[480px] sm:w-[480px]">
      <div className="absolute left-0 top-0 h-[480px] w-[480px] origin-top-left scale-[0.75] sm:scale-100">
        <div className="absolute inset-0 rounded-2xl bg-white shadow-[0_30px_80px_-30px_rgba(23,31,29,.28)] ring-1 ring-black/5" />
        <div className="absolute left-4 top-3 flex gap-1.5"><i className="h-1.5 w-1.5 rounded-full bg-brand" /><i className="h-1.5 w-1.5 rounded-full bg-accent" /><i className="h-1.5 w-1.5 rounded-full bg-ink/20" /></div>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/logo-mark.png" alt="" className="absolute left-6 top-[34px] h-6 w-auto max-w-[56px] object-contain" />
        <nav className="absolute left-[96px] top-[42px] flex gap-4 text-[11px]">
          <span>Overview</span><span className="relative">Classes<svg className="absolute -bottom-1.5 left-0 w-full text-ink" height="4" viewBox="0 0 40 4" preserveAspectRatio="none"><path d="M0 2c8-2 16 2 24 0s10-1 16 0" stroke="currentColor" strokeWidth="1.2" fill="none" /></svg></span><span>Results</span><span>Messages</span><span>News</span>
        </nav>
        {/* badge */}
        <div className="absolute right-3 top-6 grid h-[84px] w-[84px] place-items-center rounded-full bg-[#c9f08a]">
          <svg viewBox="0 0 100 100" className="absolute inset-0 h-full w-full animate-[spin_20s_linear_infinite]" aria-hidden="true"><defs><path id="ring4" d="M50,50 m-39,0 a39,39 0 1,1 78,0 a39,39 0 1,1 -78,0" /></defs><text fontSize="8" letterSpacing="2" fill="currentColor"><textPath href="#ring4">House on the Rock · LMS ·</textPath></text></svg>
          <span className="font-display text-2xl font-bold">A+</span>
        </div>
        {/* skeleton cards */}
        <div className="absolute left-[225px] top-[104px] flex gap-3">
          {[0, 1].map((i) => (
            <div key={i} className="h-[56px] w-[64px] rounded-lg bg-[#f4f6f3] p-2"><i className="block h-2 w-2 rounded-full border border-ink/50" /><svg className="mt-1.5 w-full" height="10" viewBox="0 0 50 10" fill="none" stroke="currentColor" strokeWidth="1"><path d="M2 6c10-4 22 2 46-2" /></svg></div>
          ))}
        </div>
        {/* left person */}
        <div className={`absolute left-[26px] top-[104px] h-[190px] w-[160px] bg-brand ${BLOB}`} />
        <div className="absolute left-[36px] top-[84px] h-[215px] w-[145px] overflow-hidden">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/good-job.png" alt="" draggable={false} className="absolute left-1/2 top-0 h-[400px] max-w-none -translate-x-1/2 select-none object-contain object-top" />
        </div>
        <div className="absolute left-[40px] top-[268px] w-[172px] rounded-xl bg-ink px-4 py-3 text-[11px] leading-snug text-white">Good day, teacher! What did I score in the CBT?</div>
        {/* right person */}
        <div className={`absolute left-[222px] top-[196px] h-[180px] w-[150px] bg-[#dcf3b8] ${BLOB}`} />
        <div className="absolute left-[225px] top-[170px] h-[215px] w-[150px] overflow-hidden">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/tried-best.png" alt="" draggable={false} className="absolute left-1/2 top-0 h-[380px] max-w-none -translate-x-1/2 select-none object-contain object-top" />
        </div>
        <div className="absolute left-[212px] top-[384px] w-[190px] rounded-xl bg-brand px-4 py-3 text-[11px] leading-snug text-white">You scored 9/10. Well done! Your result is ready.</div>
        {/* round buttons */}
        <div className="absolute left-[40px] top-[392px] flex gap-3">
          <span className="grid h-11 w-11 place-items-center rounded-full bg-accent"><i className="fa-regular fa-comment-dots text-sm" /></span>
          <span className="grid h-11 w-11 place-items-center rounded-full bg-ink text-white"><i className="fa-solid fa-video text-sm" /></span>
          <span className="grid h-11 w-11 place-items-center rounded-full bg-light"><i className="fa-solid fa-phone text-sm" /></span>
        </div>
      </div>
    </div>
  );
}

export default function HomeFlow() {
  const { user } = useAuth();
  const router = useRouter();
  const needsSetup = useQuery(api.auth.setupNeeded, {});
  useEffect(() => { if (user) router.replace(`/${user.role}`); }, [user, router]);
  return (
    <div className="flex min-h-screen flex-col overflow-x-hidden bg-white text-ink">
      <header className="mx-auto flex w-full max-w-7xl items-center justify-between gap-6 px-6 py-6 md:px-12">
        <Link href="/" aria-label={APP_NAME}><Logo size={20} /></Link>
        <nav className="hidden items-center gap-10 text-[13px] md:flex">
          {NAV.map((n) => <Link key={n.href} href={n.href} className="text-ink/80 transition hover:text-ink">{n.label}</Link>)}
        </nav>
        <div className="flex items-center gap-5">
          <Link href="/login/student" className="hidden text-[13px] sm:block">Log in</Link>
          <Link href="/login/student" className="rounded-lg bg-ink px-5 py-2.5 text-[13px] font-medium text-white transition hover:bg-black">Get started</Link>
        </div>
      </header>

      <section className="mx-auto grid w-full max-w-7xl flex-1 items-center gap-10 px-6 pb-16 pt-6 md:px-12 lg:grid-cols-[1.05fr_1fr] lg:gap-16 lg:pb-24 lg:pt-10">
        <AppWindow />
        <div>
          <h1 className="font-display text-[46px] font-bold leading-[1.1] tracking-tight sm:text-[60px]">
            Quick way<br />to run your<br />
            <span className="relative inline-block">school<svg className="absolute -bottom-3 left-[-4%] w-[108%] text-brand" height="14" viewBox="0 0 200 14" preserveAspectRatio="none" aria-hidden="true"><path d="M2 9C40 3 120 3 198 6" stroke="currentColor" strokeWidth="5" strokeLinecap="round" fill="none" /></svg></span>
          </h1>
          <p className="mt-10 max-w-md text-[14px] leading-relaxed text-ink/70">Meet every student, teacher and parent in one place. Assignments, tests with instant grading, attendance and report cards, so the school runs smoothly.</p>
          <div className="mt-8 flex flex-wrap items-center gap-6">
            <Link href="/login/student" className="rounded-lg bg-ink px-8 py-4 text-sm font-medium text-white transition hover:bg-black">Get started</Link>
            <a href="#portals" className="inline-flex items-center gap-3 text-sm font-medium"><span className="grid h-9 w-9 place-items-center rounded-full border border-ink/60"><i className="fa-solid fa-play ml-0.5 text-[10px]" /></span> How it works</a>
          </div>
          {needsSetup === true && (
            <Link href="/setup" className="mt-8 inline-flex w-fit items-center gap-2 rounded-full bg-ink px-5 py-2.5 text-sm text-white"><i className="fa-solid fa-wand-magic-sparkles" /> First time here? Create the administrator account</Link>
          )}
        </div>
      </section>

      <section id="portals" className="scroll-mt-4 bg-[#f6f8f5]">
        <div className="mx-auto max-w-7xl px-6 py-16 md:px-12 md:py-20">
          <h2 className="font-display text-4xl font-bold tracking-tight sm:text-5xl">Choose your portal</h2>
          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {PORTALS.map((p) => (
              <Link key={p.role} href={`/login/${p.role}`} className="group flex h-full flex-col rounded-3xl border border-line bg-white p-6 transition hover:-translate-y-0.5 hover:shadow-md">
                <span className="grid h-12 w-12 place-items-center rounded-2xl bg-mint text-brand"><i className={`fa-solid ${p.icon} text-lg`} /></span>
                <p className="font-display mt-5 text-xl font-semibold leading-tight">{ROLE_LABEL[p.role]} login</p>
                <p className="mt-2 min-h-[54px] text-[13px] leading-relaxed text-muted">{p.text}</p>
                <span className="mt-5 flex items-center justify-between border-t border-line pt-4 text-sm font-medium">Sign in <span className="grid h-8 w-8 place-items-center rounded-full bg-accent text-ink transition group-hover:translate-x-0.5"><i className="fa-solid fa-arrow-right text-xs" /></span></span>
              </Link>
            ))}
          </div>
        </div>
      </section>
      <footer className="border-t border-line bg-white py-5 text-center text-xs text-muted">© {new Date().getFullYear()} {APP_NAME}</footer>
    </div>
  );
}
