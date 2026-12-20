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
];

const Star = ({ className, size = 40 }: { className?: string; size?: number }) => (
  <svg className={className} width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 0c.7 7 5 11.3 12 12-7 .7-11.3 5-12 12-.7-7-5-11.3-12-12C7 11.3 11.3 7 12 0z" /></svg>
);

/** Frosted glass card with a white panel inside, like the reference's payment cards. */
function GlassCard({ role, tone, label, lines, className }: { role: string; tone: "white" | "lime" | "ink"; label: string; lines: string[]; className: string }) {
  const panel = tone === "white" ? "bg-white text-ink" : tone === "lime" ? "bg-[#c9f08a] text-ink" : "bg-[#15171a] text-white";
  return (
    <div className={`absolute rounded-[28px] border border-white/70 bg-gradient-to-br from-white/70 to-white/20 p-3 shadow-[0_30px_60px_-24px_rgba(23,31,29,.35)] backdrop-blur-md ${className}`}>
      <i className="fa-solid fa-wifi absolute left-4 top-3 rotate-90 text-[11px] text-ink/60" />
      <div className={`absolute bottom-3 right-3 w-[68%] rounded-2xl px-4 py-4 ${panel}`}>
        <div className="flex items-center gap-1.5 text-[11px] font-bold"><span className="grid h-5 w-5 place-items-center rounded-md bg-accent text-ink"><i className="fa-solid fa-graduation-cap text-[9px]" /></span> {role}</div>
        <p className="mt-1 text-[8px] uppercase tracking-[0.2em] opacity-60">{label}</p>
        <div className="mt-3 space-y-1 font-mono text-[15px] leading-tight tracking-wider">{lines.map((l) => <p key={l} className="opacity-80 [&:nth-child(2)]:opacity-60 [&:nth-child(3)]:opacity-40">{l}</p>)}</div>
      </div>
    </div>
  );
}

export default function HomeDot() {
  const { user } = useAuth();
  const router = useRouter();
  const needsSetup = useQuery(api.auth.setupNeeded, {});
  useEffect(() => { if (user) router.replace(`/${user.role}`); }, [user, router]);
  const ticker = Array.from({ length: 8 }).map((_, i) => <span key={i} className="inline-flex items-center gap-8 pr-8">LEARN WITH US <Star size={22} className="text-white" /> {APP_NAME.toUpperCase()} <Star size={22} className="text-white" /></span>);
  return (
    <div className="flex min-h-screen flex-col overflow-x-hidden bg-white text-ink">
      <section className="relative isolate min-h-[820px] overflow-hidden lg:min-h-[780px]">
        {/* soft pastel glow + peach panel */}
        <div className="absolute -left-32 top-24 -z-10 h-[520px] w-[520px] rounded-full bg-[radial-gradient(circle_at_40%_40%,#e6f6c8_0%,#fdf3c8_40%,#d6f1e6_65%,transparent_75%)] blur-2xl" />
        <div className="absolute inset-y-0 right-0 -z-10 hidden w-[38%] bg-[#e7f5cc] lg:block" />

        <header className="mx-auto flex max-w-7xl items-center gap-8 px-6 py-7 md:px-12">
          <Link href="/" aria-label={APP_NAME}><Logo size={20} /></Link>
          <nav className="ml-6 hidden items-center gap-10 text-sm md:flex">
            {NAV.map((n) => <Link key={n.href} href={n.href} className="text-ink/80 transition hover:text-ink">{n.label}</Link>)}
          </nav>
          <Link href="/login/student" className="ml-auto border border-ink bg-white/70 px-9 py-3 text-sm font-medium transition hover:bg-ink hover:text-white lg:mr-6">Get Started</Link>
        </header>

        <div className="mx-auto grid max-w-7xl items-start gap-6 px-6 pt-6 md:px-12 lg:grid-cols-[1.1fr_0.9fr] lg:pt-10">
          <div className="relative z-10">
            <p className="font-display flex items-center gap-2 text-2xl font-semibold"><i className="fa-regular fa-circle-dot" /> / {String(new Date().getFullYear()).slice(2)}</p>
            <h1 className="font-display mt-7 text-[46px] font-semibold leading-[1.08] tracking-tight sm:text-[60px] lg:text-[64px]">
              School Life<br />
              Made For <span className="mx-1 inline-flex h-[44px] w-[104px] translate-y-1.5 items-center justify-center rounded-full bg-ink text-accent sm:h-[52px] sm:w-[120px]"><i className="fa-solid fa-graduation-cap text-xl" /></span><br />
              Digital Learners
            </h1>
            <p className="mt-8 max-w-sm text-[15px] leading-relaxed text-ink/60">We are here for every student, teacher and parent. Assignments, instant-graded tests, attendance and report cards, all in one place.</p>
            <div className="mt-8 flex items-center gap-3">
              <div className="flex -space-x-3">
                {[["/good-job.png", "bg-[#c9f08a]"], ["/tried-best.png", "bg-[#6fb83a]"], ["/average.png", "bg-[#e6f6c8]"]].map(([src, bg]) => (
                  <span key={src} className={`relative h-12 w-12 overflow-hidden rounded-full border-[3px] border-white ${bg}`}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={src} alt="" draggable={false} className="absolute left-1/2 top-[6%] h-[150%] max-w-none -translate-x-1/2 select-none object-contain object-top" />
                  </span>
                ))}
              </div>
              <div><p className="font-display text-xl font-semibold leading-none">4 portals</p><p className="mt-1 text-[11px] leading-tight text-ink/60">One app for<br />the whole school</p></div>
            </div>
            {needsSetup === true && (
              <Link href="/setup" className="mt-6 inline-flex w-fit items-center gap-2 rounded-full bg-ink px-5 py-2.5 text-sm text-white"><i className="fa-solid fa-wand-magic-sparkles" /> First time here? Create the administrator account</Link>
            )}
          </div>

          {/* visual */}
          <div className="relative mx-auto mt-6 h-[520px] w-full max-w-[520px] lg:mt-0 lg:h-[640px]">
            <a href="#portals" aria-label="Scroll to explore" className="absolute left-[2%] top-0 z-20 grid h-[92px] w-[92px] place-items-center rounded-full border border-ink/70 bg-white/60 backdrop-blur">
              <svg viewBox="0 0 100 100" className="absolute inset-0 h-full w-full animate-[spin_22s_linear_infinite]" aria-hidden="true"><defs><path id="ring2" d="M50,50 m-40,0 a40,40 0 1,1 80,0 a40,40 0 1,1 -80,0" /></defs><text fontSize="8" letterSpacing="1.6" fill="currentColor"><textPath href="#ring2">SCROLL TO EXPLORE • SCROLL TO EXPLORE •</textPath></text></svg>
              <i className="fa-solid fa-arrow-down text-sm" />
            </a>
            <Star className="absolute right-[4%] top-[32%] text-ink" size={34} />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/good-job.png" alt="" draggable={false} className="absolute bottom-[14%] left-[-9%] z-0 h-[70%] select-none object-contain object-bottom" />
            <GlassCard role="Student" tone="white" label="House on the Rock" lines={["Assignments", "CBTs & Exams", "Results"]} className="right-[6%] top-[4%] z-10 h-[250px] w-[225px] rotate-[8deg]" />
            <GlassCard role="Teacher" tone="lime" label="House on the Rock" lines={["Set work", "Attendance", "Grading"]} className="right-[0%] top-[40%] z-10 hidden h-[235px] w-[215px] -rotate-[12deg] sm:block" />
            <GlassCard role="Admin" tone="ink" label="House on the Rock" lines={["Users", "Classes", "Reports"]} className="right-[10%] top-[76%] z-10 hidden h-[200px] w-[190px] rotate-[6deg] lg:block" />
          </div>
        </div>

        {/* diagonal ticker */}
        <div className="absolute inset-x-[-4%] bottom-[16%] z-[5] -rotate-[4deg] overflow-hidden bg-ink py-4 text-white lg:bottom-[14%]">
          <div className="font-display flex w-max animate-[marquee_40s_linear_infinite] whitespace-nowrap text-3xl font-bold tracking-tight sm:text-4xl">{ticker}{ticker}</div>
        </div>
        <span className="absolute bottom-[4%] left-6 z-10 rounded-full border border-ink/70 px-4 py-1.5 text-[10px] uppercase tracking-wide md:left-12">Learning management</span>
        <Star className="absolute bottom-[26%] left-[40%] z-10 hidden text-ink lg:block" size={56} />
      </section>

      <section id="portals" className="scroll-mt-4 bg-white">
        <div className="mx-auto max-w-7xl px-6 py-16 md:px-12 md:py-20">
          <h2 className="font-display text-4xl font-semibold tracking-tight sm:text-5xl">Choose your portal</h2>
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
      <footer className="mt-auto border-t border-line py-5 text-center text-xs text-muted">© {new Date().getFullYear()} {APP_NAME}</footer>
    </div>
  );
}
