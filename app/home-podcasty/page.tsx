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
const FEATURES = [
  ["fa-file-pen", "Assignments"], ["fa-laptop-code", "CBTs & Exams"], ["fa-calendar-check", "Attendance"],
  ["fa-file-lines", "Report cards"], ["fa-comments", "Messages"], ["fa-table-cells", "Timetable"],
];
const BARS = [10, 18, 12, 26, 16, 30, 14, 22, 10, 28, 18, 12, 24, 16, 10, 20, 14, 26, 12, 18];

/* collage design space 480 x 410 */
const W = 480, H = 410;
const box = (x: number, y: number, w: number, h: number) => ({ left: `${(x / W) * 100}%`, top: `${(y / H) * 100}%`, width: `${(w / W) * 100}%`, height: `${(h / H) * 100}%` });

function Collage() {
  return (
    <div className="relative mx-auto aspect-[480/410] w-full max-w-[480px]">
      {/* card 1 */}
      <div className="absolute overflow-hidden bg-[#b9dfa0]" style={box(22, 40, 190, 196)}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/tried-best.png" alt="" draggable={false} className="absolute left-1/2 top-[4%] h-[165%] max-w-none -translate-x-1/2 select-none object-contain object-top" />
      </div>
      {/* stats card */}
      <div className="absolute z-10 bg-ink px-[3.5%] py-[2.8%] text-white" style={box(190, 4, 166, 108)}>
        <p className="text-[clamp(8px,1.9vw,11px)] text-white/80">Tests graded</p>
        <p className="font-display text-[clamp(18px,5vw,30px)] font-semibold leading-tight">100%</p>
        <p className="mt-1 text-[clamp(7px,1.5vw,9px)] text-white/60">Source: <b className="text-white">Auto-grading</b></p>
      </div>
      {/* card 2 */}
      <div className="absolute overflow-hidden bg-[#dcf3b8]" style={box(230, 126, 214, 274)}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/good-job.png" alt="" draggable={false} className="absolute left-1/2 top-[2%] h-[200%] max-w-none -translate-x-1/2 select-none object-contain object-top" />
      </div>
      {/* player bar */}
      <div className="absolute z-10 flex items-center gap-[3%] border border-ink bg-[#f7f7f7] px-[2.5%]" style={box(0, 252, 214, 54)}>
        <span className="grid h-[52%] aspect-square shrink-0 place-items-center rounded-full bg-ink text-white"><i className="fa-solid fa-play ml-px text-[clamp(6px,1.4vw,9px)]" /></span>
        <div className="flex flex-1 items-center justify-between">{BARS.map((h, i) => <i key={i} className="block w-[1.5px] bg-ink" style={{ height: h }} />)}</div>
      </div>
      {/* zigzag */}
      <svg className="absolute z-0" style={box(40, 318, 170, 66)} viewBox="0 0 170 66" preserveAspectRatio="none" aria-hidden="true"><path d="M0 0H170V8L52 34H170V66H0V58L118 32H0Z" fill="#a6e55c" /></svg>
      {/* badge */}
      <div className="absolute z-20 grid aspect-square place-items-center rounded-full border-[5px] border-white bg-brand text-center text-white shadow-sm" style={{ ...box(372, 268, 108, 108), height: undefined }}>
        <p className="font-display text-[clamp(10px,2.6vw,16px)] font-semibold leading-tight">4<br /><span className="text-[0.8em] font-medium">Portals</span></p>
      </div>
    </div>
  );
}

export default function HomePodcasty() {
  const { user } = useAuth();
  const router = useRouter();
  const needsSetup = useQuery(api.auth.setupNeeded, {});
  useEffect(() => { if (user) router.replace(`/${user.role}`); }, [user, router]);
  return (
    <div className="flex min-h-screen flex-col overflow-x-hidden bg-[#f7f7f7] text-ink">
      <header className="mx-auto flex w-full max-w-7xl items-center justify-between gap-6 px-6 py-7 md:px-12">
        <Link href="/" aria-label={APP_NAME}><Logo size={20} /></Link>
        <nav className="hidden items-center gap-9 text-[12px] md:flex">
          {NAV.map((n, i) => <Link key={n.href} href={n.href} className={i === 0 ? "border-b border-ink pb-1" : "transition hover:text-brand"}>{n.label}</Link>)}
        </nav>
        <div className="flex items-center gap-3 text-[12px]">
          <Link href="/login/student" className="hidden border border-ink/70 px-6 py-3 sm:block">Log in</Link>
          <Link href="/login/student" className="bg-ink px-6 py-3 text-white transition hover:bg-black">Sign in</Link>
        </div>
      </header>

      <section className="mx-auto grid w-full max-w-7xl items-center gap-12 px-6 pb-14 pt-6 md:px-12 lg:grid-cols-[1fr_1fr] lg:pt-12">
        <div>
          <h1 className="font-display text-[38px] font-medium leading-[1.2] tracking-tight sm:text-[46px]">Learn and grow<br />with your classes<br />all in one place!</h1>
          <p className="mt-6 max-w-md text-[14px] leading-relaxed text-ink/70">The best school portals make it easy for students, teachers and parents to find their work, results and messages.</p>
          <div className="mt-9 flex flex-wrap items-center gap-8">
            <Link href="/login/student" className="bg-ink px-9 py-4 text-[13px] text-white transition hover:bg-black">Get Started</Link>
            <a href="#portals" className="inline-flex items-center gap-2 text-[13px]"><i className="fa-solid fa-rocket text-brand" /> Explore portals</a>
          </div>
          {needsSetup === true && (
            <Link href="/setup" className="mt-8 inline-flex w-fit items-center gap-2 rounded-full bg-ink px-5 py-2.5 text-sm text-white"><i className="fa-solid fa-wand-magic-sparkles" /> First time here? Create the administrator account</Link>
          )}
        </div>
        <Collage />
      </section>

      <section className="mx-auto w-full max-w-7xl px-6 pb-16 md:px-12">
        <div className="flex flex-wrap items-center justify-center gap-x-10 gap-y-5 text-ink/40">
          {FEATURES.map(([icon, label]) => <span key={label} className="font-display inline-flex items-center gap-2.5 text-lg font-semibold"><i className={`fa-solid ${icon} text-xl`} />{label}</span>)}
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
