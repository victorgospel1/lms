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
  { label: "Home", href: "/" },
  { label: "Students", href: "/login/student" },
  { label: "Teachers", href: "/login/teacher" },
  { label: "Parents", href: "/login/parent" },
  { label: "Admin", href: "/login/admin" },
];

/* ---- curved collage geometry (design space 520 x 560) ---- */
const CX = -150, CY = 280;
/** Ring band between two radii, cut by horizontal lines y1..y2 (like the reference's stacked curved panels). */
function band(rin: number, rout: number, y1: number, y2: number) {
  const xr = (r: number, y: number) => +(CX + Math.sqrt(r * r - (y - CY) ** 2)).toFixed(1);
  return `M${xr(rin, y1)} ${y1} L${xr(rout, y1)} ${y1} A${rout} ${rout} 0 0 1 ${xr(rout, y2)} ${y2} L${xr(rin, y2)} ${y2} A${rin} ${rin} 0 0 0 ${xr(rin, y1)} ${y1} Z`;
}
const TOP = band(420, 650, 18, 190);
const MID = band(420, 650, 200, 360);
const BOT = band(420, 650, 370, 542);
const LEFT = band(300, 412, 196, 372);
const pc = (x: number, y: number) => ({ left: `${(x / 520) * 100}%`, top: `${(y / 560) * 100}%` });

function Collage() {
  return (
    <div className="relative mx-auto aspect-[520/560] w-full max-w-[520px]">
      <svg viewBox="0 0 520 560" className="absolute inset-0 h-full w-full" aria-hidden="true">
        <defs>
          <clipPath id="c-top"><path d={TOP} /></clipPath>
          <clipPath id="c-mid"><path d={MID} /></clipPath>
          <clipPath id="c-left"><path d={LEFT} /></clipPath>
        </defs>
        <path d={TOP} fill="#c9f08a" />
        <path d={MID} fill="#6fb83a" />
        <path d={BOT} fill="#dcf3b8" />
        <path d={LEFT} fill="#a6e55c" />
        <image href="/average.png" x="352" y="22" width="140" height="300" preserveAspectRatio="xMidYMin meet" clipPath="url(#c-top)" />
        <image href="/good-job.png" x="338" y="190" width="170" height="420" preserveAspectRatio="xMidYMin meet" clipPath="url(#c-mid)" />
        <image href="/tried-best.png" x="150" y="190" width="130" height="330" preserveAspectRatio="xMidYMin meet" clipPath="url(#c-left)" />
        {/* confetti */}
        <rect x="236" y="172" width="12" height="7" fill="#4f9a14" transform="rotate(25 242 175)" />
        <path d="M205 520l14 0 8 22-14 0z" fill="#a6e55c" />
      </svg>
      {/* bottom panel icon */}
      <span className="absolute grid -translate-x-1/2 -translate-y-1/2 place-items-center text-ink/80" style={pc(425, 438)}><i className="fa-solid fa-book-open -rotate-6 text-[min(9vw,64px)]" /></span>
      {/* cork circle */}
      <div className="absolute grid aspect-square w-[23%] place-items-center rounded-full border-[5px] border-white bg-[#e6f6c8] shadow-sm" style={pc(110, 372)}>
        <span className="grid h-[62%] w-[62%] -rotate-6 place-items-center bg-accent shadow-md"><i className="fa-regular fa-lightbulb text-[min(7vw,34px)]" /></span>
      </div>
      {/* rotating badge */}
      <div className="absolute grid aspect-square w-[19%] place-items-center rounded-full" style={pc(118, 48)}>
        <svg viewBox="0 0 100 100" className="absolute inset-0 h-full w-full animate-[spin_20s_linear_infinite]" aria-hidden="true"><defs><path id="ring5" d="M50,50 m-38,0 a38,38 0 1,1 76,0 a38,38 0 1,1 -76,0" /></defs><text fontSize="9.5" letterSpacing="2.2" fill="currentColor"><textPath href="#ring5">LEARN NOW • LEARN NOW •</textPath></text></svg>
        <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor"><path d="M12 0c.7 7 5 11.3 12 12-7 .7-11.3 5-12 12-.7-7-5-11.3-12-12C7 11.3 11.3 7 12 0z" /></svg>
      </div>
    </div>
  );
}

export default function HomeAstata() {
  const { user } = useAuth();
  const router = useRouter();
  const needsSetup = useQuery(api.auth.setupNeeded, {});
  useEffect(() => { if (user) router.replace(`/${user.role}`); }, [user, router]);
  return (
    <div className="flex min-h-screen flex-col overflow-x-hidden bg-white text-ink">
      <header className="mx-auto flex w-full max-w-7xl items-center gap-10 px-6 py-6 md:px-12">
        <Link href="/" aria-label={APP_NAME}><Logo size={20} /></Link>
        <nav className="hidden flex-1 items-center gap-9 text-[13px] lg:flex">
          {NAV.map((n) => <Link key={n.label} href={n.href} className="transition hover:text-brand">{n.label}</Link>)}
        </nav>
        <Link href="/login/student" className="ml-auto bg-ink px-9 py-4 text-sm font-semibold text-white transition hover:bg-black">Sign In</Link>
      </header>

      <section className="mx-auto grid w-full max-w-7xl items-center gap-10 px-6 pb-16 pt-6 md:px-12 lg:grid-cols-[1fr_1fr] lg:pt-10">
        <div>
          <h1 className="font-display text-[52px] font-bold leading-[1.02] tracking-tight sm:text-[72px]">We Run<br />A Smarter<br />School</h1>
          <Link href="/login/student" className="group mt-10 flex max-w-md items-stretch border border-ink/40 bg-white transition hover:border-ink">
            <span className="flex-1 px-5 py-4 text-sm text-ink/50">Sign in to your portal</span>
            <span className="grid w-14 place-items-center bg-ink text-white transition group-hover:bg-brand"><i className="fa-solid fa-arrow-right" /></span>
          </Link>
          {needsSetup === true && (
            <Link href="/setup" className="mt-5 inline-flex w-fit items-center gap-2 rounded-full bg-ink px-5 py-2.5 text-sm text-white"><i className="fa-solid fa-wand-magic-sparkles" /> First time here? Create the administrator account</Link>
          )}
          <div className="mt-14 flex items-center gap-5">
            <span className="grid h-[76px] w-[76px] shrink-0 place-items-center bg-accent"><i className="fa-solid fa-graduation-cap text-3xl" /></span>
            <div><p className="text-[10px] uppercase tracking-wider text-ink/60">At {APP_NAME}</p><p className="mt-1 max-w-[230px] text-[14px] font-medium leading-snug">Our team of teachers works alongside you.</p></div>
          </div>
        </div>
        <Collage />
      </section>

      <section className="mx-auto grid w-full max-w-7xl items-center gap-10 px-6 py-14 md:px-12 lg:grid-cols-[0.8fr_1.2fr_1fr]">
        <h2 className="font-display text-[26px] font-semibold leading-snug">A wide range<br />of school<br />tools</h2>
        <div className="relative">
          <span className="absolute -top-14 left-0 hidden h-16 w-16 sm:block" style={{ background: "repeating-linear-gradient(135deg,#15171a 0 6px,#fff 6px 12px)" }} />
          <div className="relative flex h-[200px] items-end justify-between overflow-hidden bg-accent p-6 sm:ml-16 sm:h-[220px]">
            <i className="fa-solid fa-laptop-code absolute -bottom-6 -left-4 text-[170px] text-white/60" />
            <span className="font-display ml-auto text-6xl font-bold">#04</span>
          </div>
        </div>
        <p className="text-[14px] leading-[2.1] text-ink/80">{APP_NAME} gives every student, teacher and parent their own portal. Assignments and CBTs are graded instantly, attendance and report cards are kept in one place, and messages reach the right people.</p>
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
