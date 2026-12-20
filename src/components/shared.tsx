"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { api } from "../../convex/_generated/api";
import type { Id } from "../../convex/_generated/dataModel";
import { useAuth } from "@/lib/auth";
import { ROLE_LABEL, type Role } from "@/lib/config";
import { fmtDateTime, useM, useQ } from "@/lib/hooks";
import { uploadFile } from "@/lib/upload";
import { Badge, Button, Card, Empty, Field, Input, Modal, Select, Spinner, Table, Textarea, Avatar, cx } from "./ui";
import { MenuButton, Page } from "./Shell";
import { AttachmentList, PendingFiles, useAttachments } from "./attachments";
import { useToast } from "./Toast";

/* ───────────── Messages ───────────── */
const msgDate = (t: number) => {
  const d = new Date(t), n = new Date();
  if (d.toDateString() === n.toDateString()) return d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
  return d.toLocaleDateString("en-GB", d.getFullYear() === n.getFullYear() ? { day: "numeric", month: "short" } : { day: "numeric", month: "short", year: "2-digit" });
};

export function MessagesView({ switcher }: { switcher?: React.ReactNode }) {
  const { user } = useAuth();
  const inbox = useQ(api.messages.inbox);
  const markRead = useM(api.messages.markRead);
  const markAll = useM(api.messages.markAllRead);
  const [sel, setSel] = useState<Id<"messages"> | null>(null);
  const [tab, setTab] = useState<"inbox" | "unread" | "sent">("inbox");
  const [q, setQ] = useState("");
  const [compose, setCompose] = useState<null | { userId?: Id<"users">; subject?: string }>(null);
  const needle = q.trim().toLowerCase();
  const list = useMemo(() => (inbox ?? []).filter((m) => (tab === "sent" ? m.sent : tab === "unread" ? !m.sent && !m.read : !m.sent))
    .filter((m) => !needle || `${m.subject} ${m.body} ${m.fromName} ${m.to}`.toLowerCase().includes(needle)), [inbox, tab, needle]);
  const current = inbox?.find((m) => m._id === sel) ?? null;
  useEffect(() => { if (current && !current.read) markRead({ messageId: current._id }).catch(() => {}); }, [current, markRead]);
  const unread = (inbox ?? []).filter((m) => !m.sent && !m.read).length;
  const tabs: ["inbox" | "unread" | "sent", string][] = [["inbox", "Inbox"], ["unread", unread ? `Unread (${unread})` : "Unread"], ["sent", "Sent"]];
  return (
    <>
      <div className="grid h-[calc(100vh-var(--bh,0px))] min-h-[520px] lg:grid-cols-[400px_1fr]">
        {/* list pane */}
        <div className={cx("flex min-h-0 flex-col border-r border-line", current && "hidden lg:flex")}>
          <div className="px-5 pb-3 pt-5">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3"><MenuButton />{/* eslint-disable-next-line @next/next/no-img-element */}<img src="/logo-mark.png" alt="" className="h-10 w-10 rounded-xl bg-light object-contain p-1" /><h1 className="font-display text-3xl font-medium tracking-tight">Messages</h1></div>
              <div className="flex items-center gap-2">
                {unread > 0 && <button aria-label="Mark all as read" title="Mark all as read" onClick={() => markAll({})} className="grid h-9 w-9 place-items-center rounded-full border border-line text-xs text-ink/70 transition hover:bg-light"><i className="fa-solid fa-check-double" /></button>}
                <button aria-label="New message" title="New message" onClick={() => setCompose({})} className="grid h-9 w-9 place-items-center rounded-full bg-accent text-sm text-ink transition hover:brightness-95"><i className="fa-solid fa-pen" /></button>
              </div>
            </div>
            {switcher}
            <div className="relative mt-3">
              <i className="fa-solid fa-magnifying-glass pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-xs text-muted" />
              <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search messages" className="!rounded-full !pl-9" />
            </div>
            <div className="mt-3 flex rounded-full bg-light p-1 text-[13px]">
              {tabs.map(([k, l]) => <button key={k} onClick={() => setTab(k)} className={cx("flex-1 rounded-full px-3 py-1.5 transition", tab === k ? "bg-white font-medium shadow-sm" : "text-muted hover:text-ink")}>{l}</button>)}
            </div>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto border-t border-line">
            {inbox === undefined ? <Spinner /> : list.length === 0 ? (
              <Empty icon="fa-comments" title={needle ? "Nothing matches your search" : tab === "sent" ? "You haven't sent anything" : tab === "unread" ? "You're all caught up" : "No messages yet"} hint="New announcements and replies will show up here." />
            ) : (
              <ul className="rows-in">
                {list.map((m) => {
                  const unr = !m.sent && !m.read;
                  return (
                    <li key={m._id} className="border-b border-line">
                      <button onClick={() => setSel(m._id)} className={cx("flex w-full items-start gap-3 px-5 py-4 text-left transition", sel === m._id ? "bg-light" : "hover:bg-light/60")}>
                        <Avatar name={m.sent ? m.to : m.fromName} size={40} src={m.sent ? undefined : m.fromAvatar} />
                        <span className="min-w-0 flex-1">
                          <span className="flex items-baseline justify-between gap-2"><span className={cx("truncate text-[15px]", unr ? "font-semibold" : "font-medium")}>{m.sent ? `To: ${m.to}` : m.fromName}</span><span className="shrink-0 text-xs text-muted">{msgDate(m.createdAt)}</span></span>
                          <span className={cx("mt-0.5 block truncate text-sm", unr ? "font-medium text-ink" : "text-ink/80")}>{m.subject}</span>
                          <span className="mt-0.5 flex items-center justify-between gap-2"><span className="block truncate text-[13px] text-muted">{m.attachments.length > 0 && <i className="fa-solid fa-paperclip mr-1.5 text-[11px]" />}{m.body || m.attachments[0]?.name}</span>{unr && <span className="shrink-0 rounded-md bg-brand-soft px-2 py-0.5 text-[11px] font-medium text-brand">New</span>}</span>
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>

        {/* reading pane */}
        <div className={cx("flex min-h-0 flex-col", !current && "hidden lg:flex")}>
          {!current ? (
            <div className="grid flex-1 place-items-center p-6"><Empty icon="fa-envelope-open-text" title="Select a message to read it" /></div>
          ) : (
            <>
              <div className="flex items-center gap-1.5 border-b border-line px-5 py-3.5">
                <button aria-label="Back" onClick={() => setSel(null)} className="grid h-10 w-10 place-items-center rounded-full text-ink/70 transition hover:bg-light"><i className="fa-solid fa-arrow-left" /></button>
                {!current.sent && <button aria-label="Reply" title="Reply" onClick={() => setCompose({ userId: current.fromId, subject: /^re:/i.test(current.subject) ? current.subject : `Re: ${current.subject}` })} className="grid h-10 w-10 place-items-center rounded-full text-ink/70 transition hover:bg-light"><i className="fa-solid fa-reply" /></button>}
                <button aria-label="Print" title="Print" onClick={() => window.print()} className="grid h-10 w-10 place-items-center rounded-full text-ink/70 transition hover:bg-light"><i className="fa-solid fa-print" /></button>
              </div>
              <div key={current._id} className="anim-up min-h-0 flex-1 overflow-y-auto px-6 py-6 md:px-10">
                <div className="flex items-start gap-4">
                  <Avatar name={current.fromName} size={52} src={current.fromAvatar} />
                  <div className="min-w-0 flex-1">
                    <p className="flex flex-wrap items-center gap-x-2.5 gap-y-1"><b className="text-lg font-semibold">{current.fromName}</b><span className="rounded-md bg-sky px-2 py-0.5 text-[11px] font-medium text-brand">{ROLE_LABEL[current.fromRole as Role]}</span></p>
                    <p className="mt-0.5 text-sm text-muted">to {current.sent ? current.to : current.to === "Everyone" || /^All |^Class:/.test(current.to) ? current.to : "me"}</p>
                  </div>
                  <span className="shrink-0 text-xs text-muted">{fmtDateTime(current.createdAt)}</span>
                </div>
                <h2 className="font-display mt-8 text-[28px] font-medium leading-tight tracking-tight">{current.subject}</h2>
                <p className="mt-6 max-w-2xl whitespace-pre-wrap text-[15px] leading-7 text-ink/90">{current.body}</p>
                {current.attachments.length > 0 && (
                  <div className="mt-8 max-w-2xl border-t border-line pt-5">
                    <p className="mb-3 text-xs font-medium text-muted"><i className="fa-solid fa-paperclip mr-1.5" />{current.attachments.length} attachment{current.attachments.length === 1 ? "" : "s"}</p>
                    <AttachmentList items={current.attachments} />
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>
      <Compose open={compose !== null} reply={compose ?? undefined} onClose={() => setCompose(null)} onSent={() => setTab("sent")} />
    </>
  );
}

function Compose({ open, reply, onClose, onSent }: { open: boolean; reply?: { userId?: Id<"users">; subject?: string }; onClose: () => void; onSent: () => void }) {
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";
  const isTeacher = user?.role === "teacher";
  const contacts = useQ(api.messages.contacts, open ? {} : "skip");
  const classes = useQ(api.academics.classOptions, open && (isAdmin || isTeacher) ? {} : "skip");
  const send = useM(api.messages.send);
  const att = useAttachments();
  const toast = useToast();
  const [aud, setAud] = useState<"all" | "role" | "class" | "user">(isAdmin ? "all" : "user");
  const [toRole, setToRole] = useState<Role>("student");
  const [classId, setClassId] = useState("");
  const [userId, setUserId] = useState("");
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [busy, setBusy] = useState(false);
  const opts: { v: typeof aud; l: string }[] = isAdmin
    ? [{ v: "all", l: "Everyone" }, { v: "role", l: "All of one role" }, { v: "class", l: "A class" }, { v: "user", l: "One person" }]
    : isTeacher ? [{ v: "class", l: "A class I teach" }, { v: "user", l: "One person" }] : [{ v: "user", l: "One person" }];
  useEffect(() => { if (open && !opts.some((o) => o.v === aud)) setAud(opts[0].v); }, [open]); // eslint-disable-line
  useEffect(() => {
    if (!open) return;
    if (reply?.userId) { setAud("user"); setUserId(reply.userId); }
    if (reply?.subject !== undefined) setSubject(reply.subject);
  }, [open, reply?.userId, reply?.subject]);
  return (
    <Modal open={open} onClose={onClose} title="New message" footer={
      <><Button variant="outline" onClick={onClose}>Cancel</Button>
        <Button loading={busy} onClick={async () => {
          setBusy(true);
          let files: Awaited<ReturnType<typeof att.upload>> = [];
          try { files = await att.upload(); } catch (e) { toast(e instanceof Error ? e.message : "Upload failed. Please try again.", "err"); setBusy(false); return; }
          const ok = await send.run({
            audience: aud, toRole: aud === "role" ? toRole : undefined, toClassId: aud === "class" && classId ? (classId as Id<"classes">) : undefined,
            toUserId: aud === "user" && userId ? (userId as Id<"users">) : undefined, subject, body, attachments: files.length ? files : undefined,
          }, "Message sent.");
          setBusy(false);
          if (ok) { setSubject(""); setBody(""); att.clear(); onSent(); onClose(); }
        }}><i className="fa-solid fa-paper-plane" /> Send</Button></>
    }>
      <div className="space-y-4">
        <Field label="Send to"><Select value={aud} onChange={(e) => setAud(e.target.value as typeof aud)}>{opts.map((o) => <option key={o.v} value={o.v}>{o.l}</option>)}</Select></Field>
        {aud === "role" && <Field label="Role"><Select value={toRole} onChange={(e) => setToRole(e.target.value as Role)}><option value="teacher">All teachers</option><option value="student">All students</option><option value="parent">All parents</option><option value="admin">All administrators</option></Select></Field>}
        {aud === "class" && (
          <Field label="Class" hint="Students, their parents and the teachers of this class will receive it.">
            <Select value={classId} onChange={(e) => setClassId(e.target.value)}><option value="">Choose a class…</option>{(classes ?? []).map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}</Select>
          </Field>
        )}
        {aud === "user" && (
          <Field label="Recipient">
            <Select value={userId} onChange={(e) => setUserId(e.target.value)}>
              <option value="">Choose a person…</option>
              {(contacts ?? []).map((c) => <option key={c._id} value={c._id}>{c.name} — {ROLE_LABEL[c.role]}{c.detail ? ` (${c.detail})` : ""}</option>)}
            </Select>
          </Field>
        )}
        <Field label="Subject"><Input value={subject} onChange={(e) => setSubject(e.target.value)} maxLength={120} /></Field>
        <Field label="Message"><Textarea value={body} onChange={(e) => setBody(e.target.value)} rows={6} /></Field>
        <div className="space-y-3">
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-line px-4 py-2 text-sm transition hover:bg-light"><i className="fa-solid fa-paperclip" /> Attach images or documents<input type="file" multiple className="sr-only" onChange={(e) => { att.add(e.target.files); e.target.value = ""; }} /></label>
          <PendingFiles files={att.files} remove={att.remove} />
        </div>
      </div>
    </Modal>
  );
}

/* ───────────── Settings ───────────── */
async function squarePhoto(file: File): Promise<File> {
  if (!file.type.startsWith("image/")) throw new Error("Please choose an image file (JPG, PNG or WebP).");
  const bmp = await createImageBitmap(file);
  const side = Math.min(bmp.width, bmp.height), out = Math.min(480, side);
  const c = document.createElement("canvas");
  c.width = c.height = out;
  c.getContext("2d")!.drawImage(bmp, (bmp.width - side) / 2, (bmp.height - side) / 2, side, side, 0, 0, out, out);
  const blob: Blob = await new Promise((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error("Could not read that image."))), "image/jpeg", 0.86));
  return new File([blob], "profile.jpg", { type: "image/jpeg" });
}

function strength(pw: string) {
  let n = 0;
  if (pw.length >= 6) n++;
  if (pw.length >= 10) n++;
  if (/[a-z]/.test(pw) && /[A-Z]/.test(pw)) n++;
  if (/\d/.test(pw) && /[^A-Za-z0-9]/.test(pw)) n++;
  return pw ? Math.max(1, n) : 0;
}

function PasswordInput({ value, onChange, ...rest }: { value: string; onChange: (v: string) => void } & Omit<React.InputHTMLAttributes<HTMLInputElement>, "value" | "onChange">) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <Input {...rest} type={show ? "text" : "password"} value={value} onChange={(e) => onChange(e.target.value)} className="pr-11" />
      <button type="button" aria-label={show ? "Hide password" : "Show password"} onClick={() => setShow(!show)} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted transition hover:text-ink"><i className={`fa-solid ${show ? "fa-eye-slash" : "fa-eye"}`} /></button>
    </div>
  );
}

export function SettingsView() {
  const { user, token } = useAuth();
  const toast = useToast();
  const update = useM(api.auth.updateProfile);
  const change = useM(api.auth.changePassword);
  const getUrl = useM(api.auth.generateAvatarUploadUrl);
  const setAvatar = useM(api.auth.setAvatar);
  const removeAvatar = useM(api.auth.removeAvatar);
  const signOutOthers = useM(api.auth.signOutOthers);
  const sessions = useQ(api.auth.sessionCount) ?? 1;
  const [name, setName] = useState(user?.name ?? "");
  const [email, setEmail] = useState(user?.email ?? "");
  const [phone, setPhone] = useState(user?.phone ?? "");
  const [cur, setCur] = useState("");
  const [next, setNext] = useState("");
  const [again, setAgain] = useState("");
  const [busy, setBusy] = useState(false);
  const [saving, setSaving] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  if (!user) return null;
  const dirty = name.trim() !== user.name || email.trim() !== (user.email ?? "") || phone.trim() !== (user.phone ?? "");
  const score = strength(next);
  const label = ["", "Weak", "Fair", "Good", "Strong"][score];
  const mismatch = again.length > 0 && next !== again;

  const onPhoto = async (f?: File) => {
    if (!f) return;
    setBusy(true);
    try {
      const small = await squarePhoto(f);
      const id = await uploadFile(() => getUrl({}) as Promise<string>, small);
      await setAvatar.run({ storageId: id }, "Profile photo updated.");
    } catch (e) {
      toast((e as Error).message || "Could not upload the photo.", "err");
    }
    setBusy(false);
    if (fileRef.current) fileRef.current.value = "";
  };
  void token;

  return (
    <Page title="Settings" sub="Manage your profile, photo and security.">
      <div className="grid max-w-5xl gap-5">
        <section className="flex flex-col gap-5 rounded-3xl border border-line p-5 sm:flex-row sm:items-center sm:p-6">
          <div className="relative w-fit">
            <Avatar name={user.name} src={user.avatarUrl} size={104} />
            <button type="button" aria-label="Change profile photo" disabled={busy} onClick={() => fileRef.current?.click()} className="absolute -bottom-1 -right-1 grid h-9 w-9 place-items-center rounded-full border-2 border-white bg-ink text-sm text-white transition hover:opacity-85 disabled:opacity-50">
              <i className={`fa-solid ${busy ? "fa-spinner fa-spin" : "fa-camera"}`} />
            </button>
            <input ref={fileRef} type="file" accept="image/*" hidden onChange={(e) => onPhoto(e.target.files?.[0])} />
          </div>
          <div className="min-w-0 flex-1">
            <h2 className="font-display truncate text-3xl font-light tracking-tight">{user.name}</h2>
            <div className="mt-2 flex flex-wrap items-center gap-2"><Badge tone="green">{ROLE_LABEL[user.role]}</Badge><span className="text-sm text-muted">@{user.username}</span>{user.className && <Badge tone="gray">{user.className}</Badge>}</div>
            {user.createdAt && <p className="mt-2 text-xs text-muted">Member since {new Date(user.createdAt).toLocaleDateString(undefined, { day: "numeric", month: "long", year: "numeric" })}</p>}
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={() => fileRef.current?.click()} loading={busy}><i className="fa-solid fa-upload mr-2" />{user.avatarUrl ? "Change photo" : "Upload photo"}</Button>
            {user.avatarUrl && <Button variant="ghost" onClick={() => removeAvatar.run({}, "Profile photo removed.")}>Remove</Button>}
          </div>
        </section>

        <div className="grid gap-5 md:grid-cols-2">
          <section className="rounded-3xl border border-line p-5 sm:p-6">
            <h2 className="font-display text-xl">Personal information</h2>
            <p className="mb-4 mt-1 text-xs text-muted">This is how you appear to teachers, students and the school office.</p>
            <form className="space-y-4" onSubmit={async (e) => {
              e.preventDefault();
              setSaving(true);
              await update.run({ name, email, phone }, "Profile saved.");
              setSaving(false);
            }}>
              <Field label="Full name"><Input value={name} onChange={(e) => setName(e.target.value)} required /></Field>
              <Field label="Email address"><Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" /></Field>
              <Field label="Phone number"><Input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="080…" /></Field>
              <Field label="Username" hint="Usernames are set by the school and cannot be changed here."><Input value={user.username} disabled /></Field>
              <div className="flex items-center gap-3">
                <Button type="submit" loading={saving} disabled={!dirty}>Save changes</Button>
                {dirty && <button type="button" onClick={() => { setName(user.name); setEmail(user.email ?? ""); setPhone(user.phone ?? ""); }} className="text-xs text-muted hover:text-ink">Discard</button>}
              </div>
            </form>
          </section>

          <div className="grid content-start gap-5">
            <section className="rounded-3xl border border-line p-5 sm:p-6">
              <h2 className="font-display text-xl">Change password</h2>
              <p className="mb-4 mt-1 text-xs text-muted">Use at least 6 characters. A longer mix of letters, numbers and symbols is stronger.</p>
              <form className="space-y-4" onSubmit={async (e) => {
                e.preventDefault();
                if (next !== again) return toast("The new passwords do not match.", "err");
                if (await change.run({ current: cur, next }, "Password changed.")) { setCur(""); setNext(""); setAgain(""); }
              }}>
                <Field label="Current password"><PasswordInput value={cur} onChange={setCur} required autoComplete="current-password" /></Field>
                <Field label="New password">
                  <PasswordInput value={next} onChange={setNext} required minLength={6} autoComplete="new-password" />
                  {next && (
                    <div className="mt-2 flex items-center gap-2">
                      <div className="flex flex-1 gap-1">{[1, 2, 3, 4].map((k) => <span key={k} className={cx("h-1 flex-1 rounded-full", k <= score ? (score <= 1 ? "bg-red-400" : score === 2 ? "bg-amber-400" : "bg-[#8fd23f]") : "bg-black/10")} />)}</div>
                      <span className="text-[11px] text-muted">{label}</span>
                    </div>
                  )}
                </Field>
                <Field label="Repeat new password">
                  <PasswordInput value={again} onChange={setAgain} required autoComplete="new-password" />
                  {mismatch && <p className="mt-1.5 text-[11px] text-red-600">Passwords do not match yet.</p>}
                  {again && !mismatch && <p className="mt-1.5 text-[11px] text-emerald-700"><i className="fa-solid fa-check mr-1" />Passwords match</p>}
                </Field>
                <Button type="submit" disabled={!cur || !next || next !== again}>Update password</Button>
              </form>
            </section>

            <section className="rounded-3xl border border-line p-5 sm:p-6">
              <h2 className="font-display text-xl">Security</h2>
              <p className="mt-1 text-xs text-muted">You are signed in on {sessions} device{sessions === 1 ? "" : "s"}. If you used a shared or public computer, sign out of the others.</p>
              <Button className="mt-4" variant="outline" disabled={sessions < 2} onClick={async () => { const n = await signOutOthers.run({}); if (n !== undefined) toast(n ? `Signed out of ${n} other device${n === 1 ? "" : "s"}.` : "No other devices were signed in."); }}>
                <i className="fa-solid fa-right-from-bracket mr-2" />Sign out of other devices
              </Button>
            </section>
          </div>
        </div>
      </div>
    </Page>
  );
}

/* ───────────── Timetable (read-only) ───────────── */
export const DAYS = ["", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

type Slot = { _id: string; day: number; start: string; end: string; room?: string; subjectName: string; teacherName?: string };
export function WeekGrid({ slots, onRemove }: { slots: Slot[]; onRemove?: (id: string) => void }) {
  const days = [1, 2, 3, 4, 5, ...(slots.some((s) => s.day === 6) ? [6] : []), ...(slots.some((s) => s.day === 7) ? [7] : [])];
  const tones = ["bg-mint", "bg-sand", "bg-sky"];
  return (
    <div className="grid gap-3 md:grid-cols-5">
      {days.map((d) => {
        const list = slots.filter((s) => s.day === d);
        return (
          <div key={d} className="rounded-2xl border border-line bg-white p-3">
            <p className="mb-2 px-1 text-xs font-medium text-muted">{DAYS[d]}</p>
            <div className="space-y-2">
              {list.length === 0 && <p className="px-1 py-3 text-xs text-muted/70">No periods</p>}
              {list.map((s, i) => (
                <div key={s._id} className={cx("group relative rounded-xl p-3", tones[(s.subjectName.length + i) % 3])}>
                  <p className="text-[11px] text-ink/60">{s.start} – {s.end}</p>
                  <p className="text-sm font-medium">{s.subjectName}</p>
                  {(s.teacherName || s.room) && <p className="mt-0.5 text-[11px] text-ink/60">{[s.teacherName, s.room].filter(Boolean).join(" · ")}</p>}
                  {onRemove && <button aria-label="Remove period" onClick={() => onRemove(s._id)} className="absolute right-2 top-2 hidden h-6 w-6 place-items-center rounded-full bg-white/80 text-xs text-red-600 group-hover:grid"><i className="fa-solid fa-xmark" /></button>}
                </div>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function TimetableView() {
  const groups = useQ(api.timetable.mine);
  return (
    <Page title="Timetable" sub="Your weekly schedule.">
      {groups === undefined ? <Spinner /> : groups.length === 0 ? <Card><Empty icon="fa-calendar-days" title="No timetable yet" hint="The administrator has not added any periods for you." /></Card> : (
        <div className="space-y-8">
          {groups.map((g) => (
            <div key={g.classId}>
              {groups.length > 1 && <h2 className="mb-3 text-lg font-medium">{g.label}</h2>}
              {g.slots.length === 0 ? <Card><Empty icon="fa-calendar-days" title="No periods yet" /></Card> : <WeekGrid slots={g.slots} />}
            </div>
          ))}
        </div>
      )}
    </Page>
  );
}

/* ───────────── Report card ───────────── */
export function GradeChip({ grade }: { grade: string }) {
  const tone = grade === "A" || grade === "B" ? "green" : grade === "C" || grade === "D" ? "yellow" : grade === "—" ? "gray" : "red";
  return <Badge tone={tone}>{grade}</Badge>;
}
const pct = (n: number | null | undefined) => (n === null || n === undefined ? "—" : `${n}%`);

export function ReportCard({ studentId }: { studentId?: Id<"users"> }) {
  const r = useQ(api.reports.student, studentId ? { studentId } : {});
  if (r === undefined) return <Spinner />;
  const a = r.attendance;
  return (
    <div className="print-area space-y-4">
      <Card className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <Avatar name={r.student.name} size={56} />
          <div>
            <h2 className="text-xl font-medium">{r.student.name}</h2>
            <p className="text-sm text-muted">{r.className} · {r.student.username}</p>
          </div>
        </div>
        <div className="flex items-center gap-6 text-center">
          <div><p className="text-3xl font-normal">{pct(r.overall)}</p><p className="text-xs text-muted">Overall average</p></div>
          <div><p className="text-3xl font-normal">{r.grade}</p><p className="text-xs text-muted">{r.remark}</p></div>
          <Button variant="outline" className="no-print" onClick={() => window.print()}><i className="fa-solid fa-print" /> Print</Button>
        </div>
      </Card>
      <Table head={["Subject", "Teacher", "Assignments", "CBTs", "Exams", "Overall", "Grade"]}
        empty={r.subjects.length === 0 ? <Empty icon="fa-book" title="No subjects yet" hint="Subjects appear once the administrator assigns teachers to this class." /> : null}>
        {r.subjects.map((s) => (
          <tr key={s.subjectId}>
            <td className="font-medium">{s.name}</td>
            <td className="text-muted">{s.teacherName}</td>
            <td>{pct(s.assignmentAvg)}</td><td>{pct(s.cbtAvg)}</td><td>{pct(s.examAvg)}</td>
            <td className="font-medium">{pct(s.overall)}</td>
            <td><GradeChip grade={s.grade} /></td>
          </tr>
        ))}
      </Table>
      <p className="text-xs text-muted">Subject score = average of assignments and CBTs (continuous assessment). Where an exam has been written, it counts 60% and continuous assessment 40%. Grades: A 70+, B 60+, C 50+, D 45+, E 40+, F below 40.</p>
      <Card>
        <h3 className="mb-3 text-base font-medium">Attendance</h3>
        {a.total === 0 ? <p className="text-sm text-muted">No attendance has been recorded yet.</p> : (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
            {[["Attendance rate", pct(a.rate)], ["Present", a.present], ["Late", a.late], ["Absent", a.absent], ["Excused", a.excused]].map(([l, v]) => (
              <div key={l as string} className="rounded-xl bg-page px-4 py-3"><p className="text-xl">{v}</p><p className="text-xs text-muted">{l}</p></div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
