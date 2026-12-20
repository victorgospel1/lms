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

/** Mini app screen (design size 288x674) shown on the phone. */
function AppScreen() {
  return (
    <div className="h-[674px] w-[288px] bg-white text-ink">
      <div className="flex items-center justify-between px-6 pb-2 pt-14">
        <div><p className="text-[22px] font-bold leading-tight">Hello, Student</p><p className="text-[13px] text-muted">Welcome back to class</p></div>
        <span className="grid h-10 w-10 place-items-center rounded-full bg-ink text-accent"><i className="fa-solid fa-user-graduate text-sm" /></span>
      </div>
      <div className="relative mx-5 mt-3 h-[150px]">
        <div className="absolute left-[120px] top-4 h-[134px] w-[120px] rounded-2xl bg-[#6fb83a]" />
        <div className="absolute left-[70px] top-2 h-[142px] w-[120px] rounded-2xl bg-[#c9f08a]" />
        <div className="absolute left-0 top-0 h-[150px] w-[132px] rounded-2xl bg-accent p-4">
          <i className="fa-solid fa-graduation-cap text-[15px]" />
          <p className="mt-3 text-[11px] opacity-70">Latest CBT</p>
          <p className="text-[30px] font-bold leading-none">Graded</p>
          <p className="mt-1 text-[11px] opacity-70">in seconds</p>
        </div>
      </div>
      <div className="mt-6 flex justify-between px-6">
        {[["fa-file-pen", "Tasks"], ["fa-laptop-code", "CBTs"], ["fa-chart-simple", "Results"], ["fa-ellipsis", "More"]].map(([i, t]) => (
          <div key={t} className="text-center"><span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-ink text-white"><i className={`fa-solid ${i} text-[15px]`} /></span><p className="mt-1.5 text-[10px] text-muted">{t}</p></div>
        ))}
      </div>
      <p className="mt-7 px-6 text-[15px] font-bold">Recent</p>
      {[["fa-file-pen", "Assignment", "Submitted"], ["fa-laptop-code", "Weekly test", "Graded"], ["fa-comments", "School notice", "New"]].map(([i, t, s]) => (
        <div key={t} className="mx-6 mt-3 flex items-center gap-3 border-b border-line pb-3">
          <span className="grid h-9 w-9 place-items-center rounded-full bg-light"><i className={`fa-solid ${i} text-xs`} /></span>
          <div className="flex-1"><p className="text-[12px] font-semibold">{t}</p><p className="text-[10px] text-muted">{APP_NAME.split(",")[0]}</p></div>
          <span className="rounded-full bg-mint px-2 py-0.5 text-[10px] font-semibold text-brand">{s}</span>
        </div>
      ))}
    </div>
  );
}

/** Hand holding a phone (photo), with our app visible through the screen. Screen rect measured from the photo (500x500). */
function HandPhone() {
  return (
    <div className="relative mx-auto h-[360px] w-[360px] sm:h-[440px] sm:w-[440px] lg:h-[540px] lg:w-[540px]">
      <div className="absolute left-0 top-0 h-[500px] w-[500px] origin-top-left scale-[0.72] sm:scale-[0.88] lg:scale-[1.08]">
        {/* screen: centre (297,221), 148x341, rotated 27deg */}
        <div className="absolute overflow-hidden" style={{ left: 297 - 74, top: 221 - 170.5, width: 148, height: 341, transform: "rotate(27deg)" }}>
          <div className="origin-top-left scale-[0.5138]"><AppScreen /></div>
        </div>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/phone-hand.png" alt="" draggable={false} className="pointer-events-none absolute inset-0 h-full w-full select-none" />
      </div>
    </div>
  );
}

export default function HomeFinetek() {
  const { user } = useAuth();
  const router = useRouter();
  const needsSetup = useQuery(api.auth.setupNeeded, {});
  useEffect(() => { if (user) router.replace(`/${user.role}`); }, [user, router]);
  return (
    <div className="flex min-h-screen flex-col overflow-x-hidden bg-[#eef4ee] text-ink">
      <header className="mx-auto flex w-full max-w-7xl items-center justify-between gap-6 px-6 py-6 md:px-12">
        <Link href="/" aria-label={APP_NAME}><Logo size={20} /></Link>
        <div className="flex items-center gap-10">
          <nav className="hidden items-center gap-9 text-sm md:flex">
            {NAV.map((n) => <Link key={n.href} href={n.href} className="text-ink/80 transition hover:text-ink">{n.label}</Link>)}
          </nav>
          <Link href="/login/student" className="bg-ink px-8 py-3 text-sm font-medium text-white transition hover:bg-black">Sign in</Link>
        </div>
      </header>

      <section className="relative mx-auto w-full max-w-7xl flex-1 overflow-hidden px-6 pb-0 md:px-12">
        <div className="grid items-center gap-4 lg:grid-cols-[0.95fr_1.1fr_0.55fr] lg:items-center">
          <div className="relative pb-10 pt-4 lg:pb-14 lg:pt-0">
            <h1 className="font-display text-[44px] font-medium leading-[1.12] tracking-tight sm:text-[54px] lg:text-[56px]">Simple way<br />to run your<br />school</h1>
            <p className="mt-6 max-w-xs text-[15px] leading-relaxed text-ink/60">Connect teachers, students and parents to assignments, tests and results.</p>
            <Link href="/login/student" className="mt-8 inline-flex items-center gap-3 bg-accent px-7 py-3.5 text-[15px] font-medium transition hover:brightness-95">Get Started <i className="fa-solid fa-arrow-right text-sm" /></Link>
            {needsSetup === true && (
              <div><Link href="/setup" className="mt-5 inline-flex items-center gap-2 rounded-full bg-ink px-5 py-2.5 text-sm text-white"><i className="fa-solid fa-wand-magic-sparkles" /> First time here? Create the administrator account</Link></div>
            )}
            <svg className="mt-10 hidden text-brand lg:block" width="70" height="64" viewBox="0 0 70 64" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true"><path d="M8 6C-2 24 8 44 26 40c12-3 8-20-4-16s-4 26 24 20M40 52l8-1-4 8" /></svg>
            <div className="mt-10 flex items-center gap-4 lg:mt-24">
              <div className="grid h-[96px] w-[96px] shrink-0 place-items-center bg-ink font-display text-[38px] font-semibold text-white">4</div>
              <div>
                <div className="flex -space-x-2">
                  {[["/good-job.png", "bg-[#c9f08a]"], ["/tried-best.png", "bg-[#6fb83a]"], ["/average.png", "bg-[#e6f6c8]"]].map(([src, bg]) => (
                    <span key={src} className={`relative h-9 w-9 overflow-hidden rounded-full border-2 border-[#eef4ee] ${bg}`}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={src} alt="" draggable={false} className="absolute left-1/2 top-[6%] h-[150%] max-w-none -translate-x-1/2 select-none object-contain object-top" />
                    </span>
                  ))}
                </div>
                <p className="mt-2 max-w-[200px] text-[13px] font-medium leading-snug">There are 4 portals, one for every person at the school.</p>
              </div>
            </div>
          </div>

          <div className="relative -mb-1 lg:self-end"><HandPhone /></div>

          <div className="relative flex flex-row items-start gap-8 pb-10 lg:flex-col lg:items-start lg:gap-10 lg:pb-14 lg:pt-0">
            <svg className="absolute -left-10 top-6 hidden text-brand lg:block" width="26" height="26" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 0c.7 7 5 11.3 12 12-7 .7-11.3 5-12 12-.7-7-5-11.3-12-12C7 11.3 11.3 7 12 0z" /></svg>
            <div className="w-[150px] shrink-0 lg:w-[190px]">
              <div className="relative h-[130px] overflow-hidden bg-accent lg:h-[160px]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/tried-best.png" alt="" draggable={false} className="absolute bottom-0 left-1/2 h-[104%] max-w-none -translate-x-1/2 select-none object-contain object-bottom" />
              </div>
              <p className="mt-3 text-[13px] font-medium leading-snug">Teachers and parents see every update instantly</p>
              <i className="fa-solid fa-arrow-right-long mt-1 text-xs text-brand" />
            </div>
            <div>
              <p className="font-display text-2xl font-semibold lg:text-[26px]">100% Auto-graded</p>
              <p className="mt-1 text-sm text-ink/60">Results appear the moment you submit.</p>
              <span className="mt-4 hidden h-16 w-px bg-ink/60 lg:block" />
              <a href="#portals" aria-label="How it works" className="relative mt-3 hidden h-[88px] w-[88px] place-items-center rounded-full bg-accent lg:grid">
                <svg viewBox="0 0 100 100" className="absolute inset-0 h-full w-full animate-[spin_18s_linear_infinite]" aria-hidden="true"><defs><path id="ring3" d="M50,50 m-36,0 a36,36 0 1,1 72,0 a36,36 0 1,1 -72,0" /></defs><text fontSize="10" letterSpacing="3" fill="currentColor"><textPath href="#ring3">How it works · How it works ·</textPath></text></svg>
                <span className="grid h-10 w-10 place-items-center rounded-full bg-ink text-white"><i className="fa-solid fa-play ml-0.5 text-xs" /></span>
              </a>
            </div>
          </div>
        </div>
      </section>

      <section id="portals" className="relative z-10 scroll-mt-4 bg-white">
        <div className="mx-auto max-w-7xl px-6 py-16 md:px-12 md:py-20">
          <h2 className="font-display text-4xl font-medium tracking-tight sm:text-5xl">Choose your portal</h2>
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
