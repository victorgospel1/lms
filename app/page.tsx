"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { useQuery } from "convex/react";
import { api } from "../convex/_generated/api";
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
  { label: "Home", href: "/" },
  { label: "About", href: "#about" },
  { label: "Portals", href: "#portals" },
  { label: "Features", href: "#features" },
  { label: "Students", href: "/login/student" },
  { label: "Teachers", href: "/login/teacher" },
];
const FEATURES = [
  ["fa-file-pen", "Assignments"], ["fa-laptop-code", "CBTs & Exams"], ["fa-calendar-check", "Attendance"],
  ["fa-file-lines", "Report cards"], ["fa-comments", "Messages"], ["fa-table-cells", "Timetable"],
];
const STATS = [["4", "Portals for every role"], ["100%", "Auto-graded CBTs"], ["24/7", "Access to results"]];

export default function Home() {
  const { user } = useAuth();
  const router = useRouter();
  const needsSetup = useQuery(api.auth.setupNeeded, {});
  useEffect(() => { if (user) router.replace(`/${user.role}`); }, [user, router]);
  const ticker = Array.from({ length: 4 }).map((_, i) => (
    <span key={i} className="inline-flex items-center gap-12 pr-12">
      {FEATURES.map(([icon, label]) => <span key={label} className="font-display inline-flex items-center gap-2.5 text-xl font-semibold text-ink/35"><i className={`fa-solid ${icon}`} />{label}</span>)}
    </span>
  ));
  return (
    <div className="flex min-h-screen flex-col overflow-x-hidden bg-white text-ink">
      <header className="mx-auto flex w-full max-w-7xl items-center justify-between gap-6 px-6 py-6 md:px-12">
        <Link href="/" aria-label={APP_NAME}><Logo size={20} /></Link>
        <nav className="hidden items-center gap-6 text-[12px] xl:flex">
          {NAV.map((n, i) => <Link key={n.label} href={n.href} className={i === 0 ? "font-medium" : "text-ink/70 transition hover:text-ink"}>{n.label}</Link>)}
        </nav>
        <Link href="#portals" className="inline-flex items-center gap-3 rounded-full bg-ink py-1.5 pl-5 pr-1.5 text-[12px] font-medium text-white">See our portals <span className="grid h-7 w-7 place-items-center rounded-full bg-accent text-ink"><i className="fa-solid fa-arrow-right text-[10px]" /></span></Link>
      </header>

      {/* hero */}
      <section className="mx-auto grid w-full max-w-7xl items-center gap-10 px-6 pb-12 pt-6 md:px-12 lg:grid-cols-[1fr_360px_1fr] lg:pt-12">
        <div className="order-2 lg:order-1">
          <p className="text-[17px] text-ink/80">Welcome to</p>
          <h1 className="font-display mt-1 text-[48px] font-semibold uppercase leading-[0.98] tracking-tight sm:text-[64px]">House on<br /><span className="text-ink/60">the Rock</span></h1>
          <p className="mt-5 max-w-xs text-[12px] leading-relaxed text-ink/60">Assignments, tests with instant grading, attendance and report cards for students, teachers and parents, all in one place.</p>
          <Link href="/login/student" className="mt-7 inline-flex items-center gap-8 rounded-full bg-accent py-1.5 pl-6 pr-1.5 text-[13px] font-medium">Open your portal <span className="grid h-9 w-9 place-items-center rounded-full bg-ink text-white"><i className="fa-solid fa-arrow-up-right-from-square text-[11px]" /></span></Link>
          {needsSetup === true && (
            <div><Link href="/setup" className="mt-6 inline-flex items-center gap-2 rounded-full bg-ink px-5 py-2.5 text-sm text-white"><i className="fa-solid fa-wand-magic-sparkles" /> First time here? Create the administrator account</Link></div>
          )}
        </div>

        <div className="relative order-1 mx-auto w-full max-w-[360px] lg:order-2">
          <div className="rounded-3xl bg-white p-3 shadow-[0_20px_60px_-20px_rgba(23,31,29,.25)]">
            <div className="relative aspect-[1/1.12] overflow-hidden rounded-2xl bg-[#d9e3dc]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/good-job.png" alt="" draggable={false} className="absolute bottom-0 left-1/2 h-[94%] max-w-none -translate-x-1/2 select-none object-contain object-bottom" />
              <div className="absolute right-3 top-6 flex flex-col gap-3">
                {PORTALS.map((p) => (
                  <Link key={p.role} href={`/login/${p.role}`} aria-label={`${ROLE_LABEL[p.role]} login`} className="grid h-10 w-10 place-items-center rounded-full bg-white/55 text-ink/80 backdrop-blur transition hover:bg-accent"><i className={`fa-solid ${p.icon} text-sm`} /></Link>
                ))}
              </div>
            </div>
            <p className="flex items-center justify-center gap-2 py-3 text-[13px]"><i className="h-1.5 w-1.5 rounded-full bg-accent" /> Portals open 24/7</p>
          </div>
        </div>

        <div className="order-3 lg:pl-4">
          <div className="border-l border-ink/30 pl-4 text-[15px] leading-snug text-ink/70">Built for the whole<br />school community</div>
          <p className="font-display mt-8 text-[38px] font-semibold uppercase leading-[1] tracking-tight sm:text-[44px]">Smart<br /><span className="text-ink/60">School</span></p>
          <div className="mt-8 flex items-center gap-2">
            <div className="flex -space-x-2">
              {[["/good-job.png", "bg-[#c9f08a]"], ["/tried-best.png", "bg-[#6fb83a]"], ["/average.png", "bg-[#e6f6c8]"]].map(([src, bg]) => (
                <span key={src} className={`relative h-9 w-9 overflow-hidden rounded-full border-2 border-white ${bg}`}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={src} alt="" draggable={false} className="absolute left-1/2 top-[6%] h-[150%] max-w-none -translate-x-1/2 select-none object-contain object-top" />
                </span>
              ))}
            </div>
          </div>
          <p className="mt-3 text-[22px] leading-none"><b className="font-medium">4</b> <span className="text-[11px] text-ink/60">portals, one app</span></p>
          <p className="mt-1 text-[13px] font-medium">Loved by every class</p>
        </div>
      </section>

      {/* features ticker */}
      <section id="features" className="border-y border-line py-6">
        <div className="mx-auto flex max-w-7xl items-center gap-8 px-6 md:px-12">
          <p className="hidden shrink-0 text-[11px] leading-tight text-ink/70 sm:block">Everything<br />in one place</p>
          <div className="relative flex-1 overflow-hidden [mask-image:linear-gradient(90deg,transparent,#000_8%,#000_92%,transparent)]">
            <div className="flex w-max animate-[marquee_45s_linear_infinite] whitespace-nowrap">{ticker}{ticker}</div>
          </div>
        </div>
      </section>

      {/* about */}
      <section id="about" className="mx-auto grid w-full max-w-7xl items-center gap-10 px-6 py-16 md:px-12 lg:grid-cols-[1fr_1.1fr]">
        <div>
          <h2 className="font-display text-[28px] font-medium leading-snug tracking-tight sm:text-[34px]">We love helping classes learn together. <span className="text-ink/55">If you are ready to make school life easier, sign in and get started.</span></h2>
          <div className="mt-8 flex flex-wrap gap-8 text-[12px]">
            <Link href="/login/student" className="flex items-center gap-3"><span className="grid h-9 w-9 place-items-center rounded-full border border-line"><i className="fa-solid fa-user-graduate text-xs" /></span><span><b className="block font-semibold">Students</b><span className="text-ink/60">Open the student portal</span></span></Link>
            <Link href="/login/teacher" className="flex items-center gap-3"><span className="grid h-9 w-9 place-items-center rounded-full border border-line"><i className="fa-solid fa-chalkboard-user text-xs" /></span><span><b className="block font-semibold">Teachers</b><span className="text-ink/60">Open the teacher portal</span></span></Link>
          </div>
          <Link href="/login/student" className="mt-9 inline-flex items-center gap-2 rounded-full bg-ink px-8 py-3.5 text-[12px] font-medium text-white">Get started <i className="fa-solid fa-arrow-up-right-from-square text-[10px]" /></Link>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div className="relative h-[220px] overflow-hidden rounded-3xl bg-[#e3e8e5] sm:h-[250px]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/tried-best.png" alt="" draggable={false} className="absolute left-1/2 top-[4%] h-[190%] max-w-none -translate-x-1/2 select-none object-contain object-top" />
          </div>
          <div className="relative h-[220px] overflow-hidden rounded-3xl bg-[#6fb83a] sm:h-[250px]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/average.png" alt="" draggable={false} className="absolute left-1/2 top-[4%] h-[150%] max-w-none -translate-x-1/2 select-none object-contain object-top" />
          </div>
        </div>
      </section>

      {/* dark statement */}
      <section className="bg-[#2b2d2f] text-white">
        <div className="mx-auto max-w-7xl px-6 py-16 md:px-12 md:py-20">
          <p className="font-display mx-auto max-w-3xl text-center text-[24px] font-medium leading-snug sm:text-[30px]">We are passionate about helping every student, teacher and parent stay on top of school life, <span className="text-white/55">with results you can trust.</span></p>
          <div className="mt-14 grid gap-8 sm:grid-cols-3">
            {STATS.map(([n, t]) => (
              <div key={n} className="border-l border-white/30 pl-6"><p className="font-display text-5xl font-medium">{n}</p><p className="mt-2 text-xs text-white/70">{t}</p></div>
            ))}
          </div>
        </div>
      </section>

      <section id="portals" className="scroll-mt-4 bg-white">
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
