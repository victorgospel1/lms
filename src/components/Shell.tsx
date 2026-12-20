"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import React, { createContext, useContext, useEffect, useState } from "react";
import { api } from "../../convex/_generated/api";
import { useAuth } from "@/lib/auth";
import { APP_NAME, BANNER_INTERVAL_MS, BANNER_MESSAGES, ROLE_LABEL, type Role } from "@/lib/config";
import { errMsg, useM, useQ } from "@/lib/hooks";
import { Avatar, Button, Field, IconButton, Input, Spinner, cx } from "./ui";
import { useToast } from "./Toast";

type NavItem = { href: string; label: string; icon: string };
const NAV: Record<Role, { main: NavItem[]; other: NavItem[] }> = {
  admin: {
    main: [
      { href: "/admin", label: "Home", icon: "fa-gauge-high" },
      { href: "/admin/users", label: "Users", icon: "fa-id-badge" },
      { href: "/admin/classes", label: "Classes & subjects", icon: "fa-school" },
      { href: "/admin/timetable", label: "Timetable", icon: "fa-calendar-days" },
      { href: "/admin/documents", label: "Documents", icon: "fa-folder-open" },
      { href: "/admin/messages", label: "Messages", icon: "fa-comments" },
      { href: "/admin/reports", label: "Reports", icon: "fa-chart-column" },
    ],
    other: [{ href: "/admin/settings", label: "Settings", icon: "fa-circle-info" }],
  },
  teacher: {
    main: [
      { href: "/teacher", label: "Home", icon: "fa-gauge-high" },
      { href: "/teacher/classes", label: "My classes", icon: "fa-people-group" },
      { href: "/teacher/assignments", label: "Assignments", icon: "fa-file-pen" },
      { href: "/teacher/cbts", label: "CBT & exams", icon: "fa-laptop-code" },
      { href: "/teacher/attendance", label: "Attendance", icon: "fa-clipboard-user" },
      { href: "/teacher/documents", label: "Documents", icon: "fa-folder-open" },
      { href: "/teacher/reports", label: "Class reports", icon: "fa-chart-column" },
    ],
    other: [
      { href: "/teacher/timetable", label: "Timetable", icon: "fa-calendar-days" },
      { href: "/teacher/messages", label: "Messages", icon: "fa-comments" },
      { href: "/teacher/settings", label: "Settings", icon: "fa-circle-info" },
    ],
  },
  student: {
    main: [
      { href: "/student", label: "Home", icon: "fa-gauge-high" },
      { href: "/student/assignments", label: "Assignments", icon: "fa-file-pen" },
      { href: "/student/cbts", label: "CBT & exams", icon: "fa-laptop-code" },
      { href: "/student/results", label: "My results", icon: "fa-award" },
      { href: "/student/documents", label: "Documents", icon: "fa-folder-open" },
    ],
    other: [
      { href: "/student/timetable", label: "Timetable", icon: "fa-calendar-days" },
      { href: "/student/messages", label: "Messages", icon: "fa-comments" },
      { href: "/student/settings", label: "Settings", icon: "fa-circle-info" },
    ],
  },
  parent: {
    main: [
      { href: "/parent", label: "Home", icon: "fa-gauge-high" },
      { href: "/parent/results", label: "Results & attendance", icon: "fa-award" },
      { href: "/parent/documents", label: "Documents", icon: "fa-folder-open" },
    ],
    other: [
      { href: "/parent/timetable", label: "Timetable", icon: "fa-calendar-days" },
      { href: "/parent/messages", label: "Messages", icon: "fa-comments" },
      { href: "/parent/settings", label: "Settings", icon: "fa-circle-info" },
    ],
  },
};

export function Logo({ size = 28 }: { size?: number }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src="/logo.png" alt={APP_NAME} style={{ height: size * 3, width: "auto" }} className="block select-none" draggable={false} />;
}

const Unread = createContext(0);

function Sidebar({ role, onNavigate }: { role: Role; onNavigate?: () => void }) {
  const path = usePathname();
  const { user, signOut } = useAuth();
  const router = useRouter();
  const unread = useContext(Unread);
  const nav = [...NAV[role].main, ...NAV[role].other];
  const active = (href: string) => (href === `/${role}` ? path === href : path === href || path.startsWith(href + "/"));
  return (
    <div className="flex h-full flex-col bg-white px-5 py-7">
      <div className="mb-8 px-2"><Logo /></div>
      <nav className="flex-1 overflow-y-auto">
        <ul className="space-y-1">
          {nav.map((i) => (
            <li key={i.href} className="anim-left">
              <Link href={i.href} onClick={onNavigate} className={cx("flex items-center gap-3.5 rounded-full px-5 py-2.5 text-[14px] transition", active(i.href) ? "bg-ink text-white" : "text-ink/80 hover:bg-black/[0.04]")}>
                <span className={cx("grid h-6 w-6 shrink-0 place-items-center rounded-full text-[13px]", active(i.href) ? "bg-accent text-ink" : "text-ink")}><i className={`fa-solid ${i.icon}`} /></span>
                <span className="flex-1">{i.label}</span>
                {i.label === "Messages" && unread > 0 && <span className="grid h-5 min-w-5 place-items-center rounded-full bg-accent px-1.5 text-[10px] font-medium text-ink">{unread}</span>}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      <div className="pt-3">
        <Link href={`/${role}/messages`} onClick={onNavigate} className="mb-3 hidden items-center gap-3 rounded-2xl bg-accent p-3 transition hover:brightness-95 [@media(min-height:780px)]:flex">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-ink text-accent"><i className="fa-solid fa-headset" /></span>
          <span className="min-w-0 flex-1"><span className="font-display block text-base leading-tight">Need help?</span><span className="block truncate text-[11px] text-ink/65">Message the office</span></span>
          <i className="fa-solid fa-arrow-right text-xs" />
        </Link>
        <div className="border-t border-line pt-2" />
        <button onClick={async () => { await signOut(); router.replace(`/login/${role}`); }} className="flex w-full items-center gap-3.5 rounded-full px-5 py-3 text-[14px] text-ink/80 transition hover:bg-black/[0.04]">
          <span className="grid h-6 w-6 place-items-center text-[13px]"><i className="fa-solid fa-right-from-bracket" /></span> Log out
        </button>
      </div>
    </div>
  );
}

/** Title row from the reference: big title left, round icon buttons and the primary action right. */
export function Page({ title, sub, actions, children }: { title: string; sub?: string; actions?: React.ReactNode; children: React.ReactNode }) {
  const { user } = useAuth();
  const unread = useContext(Unread);
  const [menu, setMenu] = useContext(MenuCtx);
  const role = user?.role ?? "student";
  return (
    <div className="px-4 pb-24 pt-5 md:px-8 md:pb-12 md:pt-7">
      <div className="anim-in mb-6 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <IconButton icon="fa-bars" label="Menu" className="md:hidden" onClick={() => setMenu(!menu)} />
          <div>
            <h1 className="text-3xl font-light tracking-tight md:text-[44px] md:leading-tight">{title}</h1>
            {sub && <p className="mt-0.5 text-xs text-muted md:text-sm">{sub}</p>}
          </div>
        </div>
        <div className="no-print flex items-center gap-2">
          <Link href={`/${role}/messages`} aria-label="Messages" className="relative grid h-10 w-10 place-items-center rounded-full bg-light text-sm transition hover:bg-black/10 order-2">
            <i className="fa-regular fa-bell" />
            {unread > 0 && <span className="absolute -right-1 -top-1 grid h-4 min-w-4 place-items-center rounded-full bg-ink px-1 text-[9px] text-white">{unread}</span>}
          </Link>
          <Link href={`/${role}/settings`} aria-label="Profile and settings" className="order-1"><Avatar name={user?.name ?? "?"} src={user?.avatarUrl} size={40} /></Link>
          {actions}
        </div>
      </div>
      {children}
    </div>
  );
}

const MenuCtx = createContext<[boolean, (v: boolean) => void]>([false, () => {}]);

/** Hamburger that opens the sidebar drawer on phones. */
export function MenuButton({ className }: { className?: string }) {
  const [menu, setMenu] = useContext(MenuCtx);
  return <IconButton icon="fa-bars" label="Menu" className={cx("md:hidden", className)} onClick={() => setMenu(!menu)} />;
}

class Boundary extends React.Component<{ children: React.ReactNode; resetKey: string }, { error: string | null }> {
  state = { error: null as string | null };
  static getDerivedStateFromError(e: unknown) { return { error: errMsg(e) }; }
  componentDidUpdate(prev: { resetKey: string }) { if (prev.resetKey !== this.props.resetKey && this.state.error) this.setState({ error: null }); }
  render() {
    if (this.state.error)
      return (
        <div className="grid min-h-[60vh] place-items-center p-6 text-center">
          <div className="max-w-sm">
            <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-red-100 text-red-600"><i className="fa-solid fa-triangle-exclamation" /></span>
            <p className="mt-3 text-sm font-medium">{this.state.error}</p>
            <Button className="mt-4" onClick={() => this.setState({ error: null })}>Try again</Button>
          </div>
        </div>
      );
    return this.props.children;
  }
}

function TopBanner({ hidden, setHidden }: { hidden: boolean; setHidden: (v: boolean) => void }) {
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const n = BANNER_MESSAGES.length;
  useEffect(() => {
    if (n < 2 || paused || hidden) return;
    const id = setInterval(() => setI((x) => (x + 1) % n), BANNER_INTERVAL_MS);
    return () => clearInterval(id);
  }, [n, paused, hidden]);
  if (hidden || n === 0) return null;
  const m = BANNER_MESSAGES[i % n];
  return (
    <div className="no-print sticky top-0 z-30 bg-white px-4 py-2.5" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
      <div className="mx-auto flex h-10 max-w-2xl items-center gap-3 rounded-2xl border border-line bg-white px-3 text-xs text-ink/70 md:text-[13px]">
        <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-light text-[11px] text-ink/70"><i className={`fa-solid ${m.icon}`} /></span>
        <span key={i} className="banner-in min-w-0 flex-1 truncate">{m.text}</span>
        {n > 1 && (
          <span className="hidden shrink-0 items-center gap-1 sm:flex">
            {BANNER_MESSAGES.map((_, k) => <button key={k} aria-label={`Message ${k + 1}`} onClick={() => setI(k)} className={cx("h-1.5 rounded-full transition-all", k === i % n ? "w-4 bg-ink/50" : "w-1.5 bg-black/15 hover:bg-black/30")} />)}
          </span>
        )}
        <button aria-label="Dismiss" onClick={() => { setHidden(true); try { sessionStorage.setItem("lms_banner", "1"); } catch {} }} className="grid h-6 w-6 shrink-0 place-items-center rounded-full text-ink/50 transition hover:bg-black/5 hover:text-ink"><i className="fa-solid fa-xmark" /></button>
      </div>
    </div>
  );
}

function ForcePasswordChange() {
  const { signOut } = useAuth();
  const change = useM(api.auth.changePassword);
  const toast = useToast();
  const [cur, setCur] = useState("");
  const [next, setNext] = useState("");
  const [again, setAgain] = useState("");
  const [busy, setBusy] = useState(false);
  return (
    <div className="grid min-h-screen place-items-center bg-page p-6">
      <form className="w-full max-w-md space-y-4 rounded-3xl bg-white p-7" onSubmit={async (e) => {
        e.preventDefault();
        if (next !== again) return toast("The new passwords do not match.", "err");
        setBusy(true);
        const ok = await change.run({ current: cur, next }, "Password changed.");
        setBusy(false);
        if (ok) { setCur(""); setNext(""); setAgain(""); }
      }}>
        <Logo />
        <div>
          <h1 className="text-xl font-medium">Choose your own password</h1>
          <p className="mt-1 text-sm text-muted">Your administrator set a temporary password. Please replace it before you continue.</p>
        </div>
        <Field label="Temporary password"><Input type="password" value={cur} onChange={(e) => setCur(e.target.value)} required autoComplete="current-password" /></Field>
        <Field label="New password" hint="At least 6 characters"><Input type="password" value={next} onChange={(e) => setNext(e.target.value)} required minLength={6} autoComplete="new-password" /></Field>
        <Field label="Repeat new password"><Input type="password" value={again} onChange={(e) => setAgain(e.target.value)} required minLength={6} autoComplete="new-password" /></Field>
        <Button type="submit" loading={busy} className="w-full">Save and continue</Button>
        <button type="button" onClick={() => signOut()} className="w-full text-center text-xs text-muted hover:text-ink">Sign out</button>
      </form>
    </div>
  );
}

export function Shell({ role, children }: { role: Role; children: React.ReactNode }) {
  const { user } = useAuth();
  const router = useRouter();
  const path = usePathname();
  const [menu, setMenu] = useState(false);
  const [bannerOff, setBannerOff] = useState(false);
  useEffect(() => { try { if (sessionStorage.getItem("lms_banner") === "1") setBannerOff(true); } catch {} }, []);
  const bh = bannerOff || BANNER_MESSAGES.length === 0 ? "0px" : "60px";
  const ready = user && user.role === role && !user.mustChange;
  const unread = (useQ(api.messages.unreadCount, ready ? {} : "skip") ?? 0) + (useQ(api.chat.unreadCount, ready ? {} : "skip") ?? 0);

  useEffect(() => {
    if (user === null) router.replace(`/login/${role}`);
    else if (user && user.role !== role) router.replace(`/${user.role}`);
  }, [user, role, router]);
  useEffect(() => setMenu(false), [path]);
  const beat = useM(api.chat.heartbeat);
  useEffect(() => {
    if (!ready) return;
    beat({}).catch(() => {});
    const id = setInterval(() => beat({}).catch(() => {}), 60_000);
    return () => clearInterval(id);
  }, [ready]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!user || user.role !== role) return <div className="grid min-h-screen place-items-center"><Spinner /></div>;
  if (user.mustChange) return <ForcePasswordChange />;
  return (
    <Unread.Provider value={unread}>
      <MenuCtx.Provider value={[menu, setMenu]}>
        <TopBanner hidden={bannerOff} setHidden={setBannerOff} />
        <div style={{ "--bh": bh } as React.CSSProperties} className="min-h-[calc(100vh-var(--bh))] md:grid md:grid-cols-[270px_1fr]">
          <aside className="no-print sticky top-[var(--bh)] hidden h-[calc(100vh-var(--bh))] border-r border-line md:block"><Sidebar role={role} /></aside>
          {menu && (
            <div className="no-print fixed inset-0 z-40 md:hidden" onClick={() => setMenu(false)}>
              <div className="absolute inset-0 bg-black/40" />
              <aside className="absolute inset-y-0 left-0 w-72 max-w-[85vw] shadow-2xl" onClick={(e) => e.stopPropagation()}><Sidebar role={role} onNavigate={() => setMenu(false)} /></aside>
            </div>
          )}
          <main className="min-w-0 bg-white"><Boundary resetKey={path}><div key={path} className="page-in">{children}</div></Boundary></main>
        </div>
      </MenuCtx.Provider>
    </Unread.Provider>
  );
}
