"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";
import { useAuth } from "@/lib/auth";
import { APP_NAME, ROLE_LABEL, type Role } from "@/lib/config";
import { Logo } from "@/components/Shell";

const PORTALS: { role: Role; icon: string; bg: string; img?: string; sub: string }[] = [
  { role: "student", icon: "fa-user-graduate", bg: "bg-[#c9f08a]", img: "/good-job.png", sub: "Assignments, CBTs & results" },
  { role: "teacher", icon: "fa-chalkboard-user", bg: "bg-[#6fb83a]", img: "/tried-best.png", sub: "Set work, grade, attendance" },
  { role: "parent", icon: "fa-people-roof", bg: "bg-[#e6f6c8]", img: "/average.png", sub: "Results, attendance, notices" },
  { role: "admin", icon: "fa-user-shield", bg: "bg-[#a6e55c]", sub: "Users, classes and reports" },
];
const NAV: { label: string; href: string }[] = [
  { label: "Students", href: "/login/student" },
  { label: "Teachers", href: "/login/teacher" },
  { label: "Parents", href: "/login/parent" },
  { label: "Admin", href: "/login/admin" },
];
const LIME = "#a6e55c";

function Photo({ src, fallback, className, fbClass }: { src: string; fallback: string; className: string; fbClass: string }) {
  const [no, setNo] = useState(false);
  const ref = useRef<HTMLImageElement>(null);
  useEffect(() => { const i = ref.current; if (i && i.complete && i.naturalWidth === 0) setNo(true); }, []);
  /* eslint-disable @next/next/no-img-element */
  return no
    ? <img src={fallback} alt="" draggable={false} className={fbClass} />
    : <img ref={ref} src={src} alt="" draggable={false} onError={() => setNo(true)} className={className} />;
}

export default function HomeDark() {
  const { user } = useAuth();
  const router = useRouter();
  const needsSetup = useQuery(api.auth.setupNeeded, {});
  useEffect(() => { if (user) router.replace(`/${user.role}`); }, [user, router]);
  return (
    <div className="flex min-h-screen flex-col overflow-x-hidden bg-[#121214] text-white">
      <header className="border-b border-white/10">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-3 md:px-10">
          <span className="hidden w-24 text-[11px] font-medium text-white/50 sm:block"><b className="text-white">EN</b></span>
          <Link href="/" aria-label={APP_NAME} className="mx-auto sm:mx-0"><span className="block invert"><Logo size={18} /></span></Link>
          <div className="flex w-24 items-center justify-end gap-4 text-sm text-white/80">
            <Link href="/login/student" aria-label="Sign in" className="grid h-9 w-9 place-items-center rounded-full bg-[#a6e55c] text-ink"><i className="fa-solid fa-user text-xs" /></Link>
          </div>
        </div>
      </header>
      <nav className="flex justify-center gap-7 overflow-x-auto px-6 py-4 text-[12px] font-medium sm:gap-10 [scrollbar-width:none]">
        {NAV.map((n, i) => <Link key={n.href} href={n.href} className={`whitespace-nowrap ${i === 0 ? "underline underline-offset-4" : "text-white/80 hover:text-white"}`}>{n.label}</Link>)}
      </nav>

      <main className="flex-1">
        <section className="mx-auto grid max-w-6xl items-center gap-10 px-6 pb-16 pt-6 md:px-10 lg:grid-cols-[1fr_1fr] lg:pt-10">
          <div className="relative z-10">
            <h1 className="font-display text-[52px] font-bold leading-[0.98] tracking-tight sm:text-[72px] lg:text-[80px]">
              Learning<br />for a new<br />generation
            </h1>
            <div className="relative mt-10 pl-10">
              <svg className="absolute left-0 top-1 hidden sm:block" width="34" height="96" viewBox="0 0 34 96" fill="none" stroke={LIME} strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M26 2C8 10 4 28 14 38c8 8 4 20-6 20 8 6 14 12 14 20M12 90l10-12 6 14" /></svg>
              <p className="text-[15px] font-semibold">School life is meant to be easy, not stressful.</p>
              <p className="mt-3 max-w-md text-[12.5px] leading-relaxed text-white/60">{APP_NAME} brings assignments, tests with instant grading, attendance, messages and report cards together for students, teachers and parents, in one place.</p>
              <div className="mt-8 flex flex-wrap items-center gap-6">
                <Link href="/login/student" className="rounded-2xl bg-[#a6e55c] px-9 py-4 text-[11px] font-bold uppercase tracking-wide text-ink transition hover:brightness-95">Get started</Link>
                <a href="#portals" className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide">Review portals <i className="fa-solid fa-arrow-up-right-from-square text-[9px]" /></a>
              </div>
              {needsSetup === true && (
                <Link href="/setup" className="mt-6 inline-flex w-fit items-center gap-2 rounded-full bg-white px-5 py-2.5 text-sm text-ink"><i className="fa-solid fa-wand-magic-sparkles" /> First time here? Create the administrator account</Link>
              )}
            </div>
          </div>

          <div className="relative mx-auto aspect-[1/1.02] w-full max-w-[520px]">
            <div className="absolute inset-[4%_0_6%_6%] rotate-[8deg] rounded-[26%] bg-[#6fb83a]" />
            <div className="absolute left-[-2%] top-[22%] h-[34%] w-[34%] rounded-full bg-[#e6f6c8]" />
            <svg className="absolute left-[2%] top-[20%] w-[34%]" viewBox="0 0 120 70" fill="none" stroke={LIME} strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M5 40c10-20 30-18 28 0s-24 14-18-6 32-14 40 0 20 20 35 4" /></svg>
            <svg className="absolute right-[2%] top-[4%] w-[22%]" viewBox="0 0 80 100" fill="none" stroke="#dcf3b8" strokeWidth="3" strokeLinecap="round" aria-hidden="true"><path d="M60 8c24 14 22 44-2 52S8 56 20 40c10-12 30-4 22 14" /></svg>
            <div className="absolute bottom-[2%] left-[10%] h-[26%] w-[26%] rotate-[-8deg] rounded-[28%] border-2 border-[#a6e55c] bg-[#121214]/40">
              <span className="absolute left-[22%] top-[40%] h-[8%] w-[18%] rounded-b-full border-b-2 border-[#a6e55c]" />
              <span className="absolute right-[22%] top-[40%] h-[8%] w-[18%] rounded-b-full border-b-2 border-[#a6e55c]" />
            </div>
            <Photo src="/people/hero.png" fallback="/good-job.png" className="absolute bottom-[6%] right-[6%] h-[96%] max-w-none object-contain object-bottom" fbClass="absolute bottom-[8%] right-[14%] h-[92%] max-w-none select-none object-contain object-bottom" />
            <span className="absolute -right-1 bottom-[40%] h-2.5 w-2.5 rounded-full bg-[#a6e55c]" />
          </div>
        </section>

        <section className="mx-auto grid max-w-6xl items-center gap-8 px-6 py-14 md:px-10 lg:grid-cols-[1fr_1.4fr]">
          <p className="font-display text-2xl font-medium leading-snug sm:text-[28px]">Built for teachers, students<br />and parents of {APP_NAME}</p>
          <div className="grid grid-cols-3 gap-4 rounded-2xl bg-[#1f1f24] px-6 py-8 sm:px-10">
            {[["4", "Portals for every role"], ["100%", "Auto-graded CBTs"], ["24/7", "Access to results"]].map(([n, t]) => (
              <div key={n}><p className="font-display text-4xl font-bold sm:text-5xl">{n}</p><p className="mt-2 text-[11px] leading-snug text-white/60">{t}</p></div>
            ))}
          </div>
        </section>

        <section id="portals" className="scroll-mt-4 px-6 pb-20 pt-10 md:px-10">
          <p className="text-center text-sm font-medium text-[#a6e55c]">Portals</p>
          <h2 className="font-display mt-3 text-center text-4xl font-light tracking-tight sm:text-5xl">Choose your <b className="font-bold">portal</b></h2>
          <div className="mx-auto mt-12 grid max-w-6xl gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {PORTALS.map((p) => (
              <Link key={p.role} href={`/login/${p.role}`} className="group overflow-hidden rounded-2xl bg-[#1f1f24] transition hover:-translate-y-1">
                <div className={`relative aspect-[4/3.4] overflow-hidden ${p.bg}`}>
                  {p.img
                    // eslint-disable-next-line @next/next/no-img-element
                    ? <img src={p.img} alt="" draggable={false} className="absolute bottom-0 left-1/2 h-[96%] max-w-none -translate-x-1/2 select-none object-contain object-bottom" />
                    : <span className="grid h-full place-items-center text-ink/80"><i className={`fa-solid ${p.icon} text-6xl`} /></span>}
                </div>
                <div className="flex items-end justify-between gap-3 p-5">
                  <div className="min-w-0">
                    <p className="text-[13px] font-bold uppercase tracking-wide">{ROLE_LABEL[p.role]} portal</p>
                    <p className="mt-2 text-[11px] leading-snug text-white/50">{p.sub}</p>
                  </div>
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[#a6e55c] text-ink transition group-hover:translate-x-0.5"><i className="fa-solid fa-arrow-right text-xs" /></span>
                </div>
              </Link>
            ))}
          </div>
        </section>
      </main>
      <footer className="border-t border-white/10 py-5 text-center text-xs text-white/40">© {new Date().getFullYear()} {APP_NAME}</footer>
    </div>
  );
}
