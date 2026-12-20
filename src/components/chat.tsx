"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { api } from "../../convex/_generated/api";
import type { Id } from "../../convex/_generated/dataModel";
import { useAuth } from "@/lib/auth";
import { ROLE_LABEL, type Role } from "@/lib/config";
import { useM, useQ } from "@/lib/hooks";
import { AttachButton, AttachmentList, PendingFiles, useAttachments } from "./attachments";
import { MenuButton } from "./Shell";
import { useToast } from "./Toast";
import { Avatar, Confirm, Empty, Input, Modal, Spinner, cx } from "./ui";

const clock = (t: number) => new Date(t).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
const listTime = (t: number) => {
  if (!t) return "";
  const d = new Date(t), n = new Date();
  if (d.toDateString() === n.toDateString()) return clock(t);
  return d.toLocaleDateString("en-GB", d.getFullYear() === n.getFullYear() ? { day: "numeric", month: "short" } : { day: "numeric", month: "short", year: "2-digit" });
};
const stamp = (t: number) => {
  const d = new Date(t), n = new Date(), y = new Date(Date.now() - 86400000);
  const time = d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" }).replace(" ", "").toLowerCase();
  if (d.toDateString() === n.toDateString()) return `Today ${time}`;
  if (d.toDateString() === y.toDateString()) return `Yesterday ${time}`;
  return `${d.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" })} ${time}`;
};
const EMOJI = ["😀", "😂", "😊", "😍", "🙏", "👍", "👏", "🎉", "❤️", "🔥", "😢", "😮", "🤔", "😎", "✅", "📚", "✏️", "⭐", "💯", "🙌"];

function Face({ name, src, size = 44, online }: { name: string; src?: string; size?: number; online?: boolean }) {
  return (
    <span className="relative inline-block shrink-0">
      <Avatar name={name} size={size} src={src} />
      {online !== undefined && <span className={cx("absolute bottom-0 right-0 rounded-full border-2 border-white", online ? "bg-green-500" : "bg-gray-300")} style={{ width: Math.max(10, size * 0.28), height: Math.max(10, size * 0.28) }} />}
    </span>
  );
}

const dayLabel = (t: number) => {
  const d = new Date(t), n = new Date(), y = new Date(Date.now() - 86400000);
  if (d.toDateString() === n.toDateString()) return "Today";
  if (d.toDateString() === y.toDateString()) return "Yesterday";
  return d.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" });
};

type Room = NonNullable<ReturnType<typeof useRooms>>[number];
function useRooms() { return useQ(api.chat.rooms); }

function RoomIcon({ r, size = 44 }: { r: { kind: string; title: string; avatarUrl?: string; classTone?: boolean }; size?: number }) {
  if (r.kind === "direct") return <Face name={r.title} src={r.avatarUrl} size={size} online={(r as { online?: boolean }).online} />;
  const school = r.title === "Everyone";
  return (
    <span style={{ width: size, height: size }} className={cx("grid shrink-0 place-items-center rounded-full text-base", school ? "bg-brand text-white" : "bg-accent text-ink")}>
      <i className={`fa-solid ${school ? "fa-school" : "fa-chalkboard"}`} />
    </span>
  );
}

export function ChatsView({ switcher }: { switcher?: React.ReactNode }) {
  const { token } = useAuth();
  const ensure = useM(api.chat.ensureRooms);
  const start = useM(api.chat.startDirect);
  const rooms = useRooms();
  const active = useQ(api.chat.active);
  const [sel, setSel] = useState<Id<"chats"> | null>(null);
  const [q, setQ] = useState("");
  const [picker, setPicker] = useState(false);
  useEffect(() => { if (token) ensure({}).catch(() => {}); }, [token]); // eslint-disable-line react-hooks/exhaustive-deps
  const needle = q.trim().toLowerCase();
  const shown = useMemo(() => (rooms ?? []).filter((r) => !needle || r.title.toLowerCase().includes(needle) || r.lastText.toLowerCase().includes(needle)), [rooms, needle]);
  const current = rooms?.find((r) => r._id === sel) ?? null;
  const open = async (id: Id<"users">) => { const c = await start.run({ userId: id }); if (c) { setSel(c); setPicker(false); } };

  return (
    <>
      <div className="grid h-[calc(100vh-var(--bh,0px))] min-h-[520px] lg:grid-cols-[380px_1fr]">
        <div className={cx("flex min-h-0 flex-col border-r border-line", current && "hidden lg:flex")}>
          <div className="px-5 pb-3 pt-5">
            <div className="flex items-center gap-3"><MenuButton />{/* eslint-disable-next-line @next/next/no-img-element */}<img src="/logo-mark.png" alt="" className="h-10 w-10 rounded-xl bg-light object-contain p-1" /><h1 className="font-display text-3xl font-medium tracking-tight">Messages</h1></div>
            {switcher}
            <div className="relative mt-3">
              <i className="fa-solid fa-magnifying-glass pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-xs text-muted" />
              <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search" className="!rounded-xl !pl-9" />
            </div>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto">
            {active && active.length > 0 && !needle && (
              <div className="border-b border-line px-5 pb-4">
                <p className="mb-3 text-[15px] font-semibold">Active</p>
                <div className="flex gap-3 overflow-x-auto pb-1">
                  {active.map((a) => <button key={a._id} title={`${a.name} · ${ROLE_LABEL[a.role as Role]}`} onClick={() => open(a._id)} className="shrink-0 transition hover:-translate-y-0.5"><Face name={a.name} src={a.avatarUrl} size={46} online /></button>)}
                </div>
              </div>
            )}
            <div className="flex items-center justify-between px-5 pb-2 pt-4">
              <p className="flex items-center gap-2 text-[15px] font-semibold">Messages <span className="rounded-full border border-line px-2 py-0.5 text-[11px] font-medium text-muted">{rooms?.length ?? 0}</span></p>
              <button aria-label="New private chat" title="New private chat" onClick={() => setPicker(true)} className="grid h-9 w-9 place-items-center rounded-xl border border-line text-sm text-ink/70 transition hover:bg-light"><i className="fa-regular fa-pen-to-square" /></button>
            </div>
            {rooms === undefined ? <Spinner /> : shown.length === 0 ? (
              <Empty icon="fa-comments" title={needle ? "No chats match your search" : "No chats yet"} hint="Start a private chat with the compose button." />
            ) : (
              <ul className="px-2 pb-4">
                {shown.map((r) => (
                  <li key={r._id}>
                    <button onClick={() => setSel(r._id)} className={cx("flex w-full items-start gap-3 rounded-xl px-3 py-3 text-left transition", sel === r._id ? "bg-light" : "hover:bg-light/60")}>
                      <RoomIcon r={r} size={42} />
                      <span className="min-w-0 flex-1">
                        <span className="flex items-baseline justify-between gap-2"><span className={cx("truncate text-sm", r.unread ? "font-semibold" : "font-medium")}>{r.title}</span><span className="shrink-0 text-xs text-muted">{listTime(r.lastAt)}</span></span>
                        <span className="block truncate text-[13px] text-muted">{r.kind === "direct" ? `@${r.username ?? ""}` : r.subtitle}</span>
                        <span className="mt-1 flex items-start justify-between gap-2"><span className={cx("line-clamp-2 text-[13px] leading-snug", r.unread ? "text-ink" : "text-muted")}>{r.lastText || "No messages yet"}</span>{r.unread > 0 && <span className="grid h-5 min-w-5 shrink-0 place-items-center rounded-full bg-brand px-1.5 text-[11px] font-medium text-white">{r.unread}</span>}</span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        <div className={cx("flex min-h-0 flex-col", !current && "hidden lg:flex")}>
          {!current ? <div className="grid flex-1 place-items-center p-6"><Empty icon="fa-comments" title="Pick a chat to start talking" hint="Share messages, photos and documents in school rooms or privately." /></div> : <Conversation key={current._id} room={current} onBack={() => setSel(null)} />}
        </div>
      </div>
      <NewChat open={picker} onClose={() => setPicker(false)} onPick={open} />
    </>
  );
}

function NewChat({ open, onClose, onPick }: { open: boolean; onClose: () => void; onPick: (id: Id<"users">) => void }) {
  const contacts = useQ(api.messages.contacts, open ? {} : "skip");
  const [q, setQ] = useState("");
  const list = (contacts ?? []).filter((c) => !q.trim() || `${c.name} ${c.detail ?? ""} ${ROLE_LABEL[c.role as Role]}`.toLowerCase().includes(q.trim().toLowerCase()));
  return (
    <Modal open={open} onClose={onClose} title="New private chat">
      <Input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search people" className="mb-3 !rounded-full" />
      {contacts === undefined ? <Spinner /> : list.length === 0 ? <p className="py-6 text-center text-sm text-muted">No one found.</p> : (
        <ul className="max-h-[50vh] space-y-1 overflow-y-auto">
          {list.map((c) => (
            <li key={c._id}><button onClick={() => onPick(c._id)} className="flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-left transition hover:bg-light"><Avatar name={c.name} size={38} /><span className="min-w-0 flex-1"><span className="block truncate text-sm font-medium">{c.name}</span><span className="block text-xs text-muted">{ROLE_LABEL[c.role as Role]}{c.detail ? ` · ${c.detail}` : ""}</span></span></button></li>
          ))}
        </ul>
      )}
    </Modal>
  );
}

function Conversation({ room, onBack }: { room: Room; onBack: () => void }) {
  const toast = useToast();
  const msgs = useQ(api.chat.messages, { chatId: room._id });
  const send = useM(api.chat.send);
  const markRead = useM(api.chat.markRead);
  const del = useM(api.chat.deleteMessage);
  const att = useAttachments();
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [rm, setRm] = useState<Id<"chatMessages"> | null>(null);
  const [emoji, setEmoji] = useState(false);
  const [profile, setProfile] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const stick = useRef(true);
  const lastId = msgs?.[msgs.length - 1]?._id;
  const direct = room.kind === "direct";

  useEffect(() => { if (room.unread > 0) markRead({ chatId: room._id }).catch(() => {}); }, [room.unread, lastId]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { const el = box.current; if (el && stick.current) el.scrollTop = el.scrollHeight; }, [lastId, msgs?.length]);

  const submit = async () => {
    if (busy || (!text.trim() && att.files.length === 0)) return;
    setBusy(true);
    try {
      const files = await att.upload();
      await send({ chatId: room._id, text, attachments: files.length ? files : undefined });
      setText(""); att.clear(); setEmoji(false); stick.current = true;
    } catch (e) {
      toast(e instanceof Error && e.message && !e.message.includes("Server Error") ? e.message : "Could not send. Please try again.", "err");
    }
    setBusy(false);
  };

  let prevDay = "", prevKey = "";
  return (
    <>
      <div className="flex items-center gap-3 border-b border-line px-5 py-3.5">
        <button aria-label="Back" onClick={onBack} className="grid h-10 w-10 place-items-center rounded-full text-ink/70 transition hover:bg-light lg:hidden"><i className="fa-solid fa-arrow-left" /></button>
        <RoomIcon r={room} size={46} />
        <div className="min-w-0 flex-1">
          <p className="flex flex-wrap items-center gap-2"><b className="truncate text-[17px] font-semibold">{room.title}</b>
            {direct && room.online && <span className="inline-flex items-center gap-1.5 rounded-full border border-green-200 bg-green-50 px-2 py-0.5 text-[11px] font-medium text-green-700"><span className="h-1.5 w-1.5 rounded-full bg-green-500" />Online</span>}
          </p>
          <p className="truncate text-sm text-muted">{direct ? `@${room.username ?? ""}` : room.subtitle}</p>
        </div>
        {direct && <button onClick={() => setProfile(true)} className="rounded-xl bg-brand px-4 py-2 text-sm font-medium text-white transition hover:bg-brand-dark">View profile</button>}
      </div>

      <div ref={box} onScroll={(e) => { const el = e.currentTarget; stick.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80; }} className="min-h-0 flex-1 overflow-y-auto px-4 py-5 md:px-8">
        {msgs === undefined ? <Spinner /> : msgs.length === 0 ? (
          <Empty icon="fa-hand-peace" title="No messages yet" hint="Say hello, or share a photo or document." />
        ) : (
          <div className="mx-auto max-w-3xl">
            {msgs.map((m) => {
              const day = dayLabel(m.createdAt);
              const head = day !== prevDay; const key = m.senderName + m.mine;
              const first = head || prevKey !== key;
              prevDay = day; prevKey = key;
              return (
                <div key={m._id}>
                  {head && <div className="my-6 flex items-center gap-4 text-xs text-muted"><span className="h-px flex-1 bg-line" />{day}<span className="h-px flex-1 bg-line" /></div>}
                  <div className={cx("group flex items-end gap-3", m.mine ? "justify-end" : "justify-start", first ? "mt-5" : "mt-1.5")}>
                    {!m.mine && (first ? <Face name={m.senderName} src={m.senderAvatar} size={40} /> : <span className="w-10 shrink-0" />)}
                    {m.mine && m.canDelete && <button aria-label="Delete message" onClick={() => setRm(m._id)} className="mb-1 hidden h-7 w-7 place-items-center rounded-full text-[11px] text-muted hover:bg-light hover:text-red-600 group-hover:grid"><i className="fa-solid fa-trash" /></button>}
                    <div className={cx("flex max-w-[80%] flex-col md:max-w-[68%]", m.mine ? "items-end" : "items-start")}>
                      {first && (
                        <p className="mb-1 flex items-baseline gap-2 text-xs">
                          <b className="font-semibold text-ink/80">{m.mine ? "You" : m.senderName}</b>
                          {!m.mine && !direct && <span className="text-muted">{ROLE_LABEL[m.senderRole as Role]}</span>}
                          <span className="text-brand">{stamp(m.createdAt)}</span>
                        </p>
                      )}
                      <div className={cx("rounded-xl px-4 py-2.5", m.mine ? "bg-brand text-white" : "bg-light text-ink")}>
                        {m.attachments.length > 0 && <div className={cx(m.text && "mb-2")}><AttachmentList items={m.attachments} onDark={m.mine} /></div>}
                        {m.text && <p className="whitespace-pre-wrap break-words text-[15px] leading-relaxed">{m.text}</p>}
                      </div>
                    </div>
                    {!m.mine && m.canDelete && <button aria-label="Delete message" onClick={() => setRm(m._id)} className="mb-1 hidden h-7 w-7 place-items-center rounded-full text-[11px] text-muted hover:bg-light hover:text-red-600 group-hover:grid"><i className="fa-solid fa-trash" /></button>}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <div className="px-4 pb-4 pt-2 md:px-8">
        <div className="relative mx-auto max-w-3xl rounded-xl border border-line bg-white shadow-sm transition focus-within:border-brand focus-within:ring-2 focus-within:ring-brand/15">
          {att.files.length > 0 && <div className="px-3 pt-3"><PendingFiles files={att.files} remove={att.remove} /></div>}
          <textarea value={text} onChange={(e) => setText(e.target.value)} rows={2} maxLength={2000} placeholder="Send a message"
            onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); submit(); } }}
            className="block max-h-40 min-h-[64px] w-full resize-none rounded-xl bg-transparent px-4 pb-1 pt-3 text-sm outline-none placeholder:text-muted/70" />
          <div className="flex items-center justify-between px-2 pb-2">
            <AttachButton onPick={att.add} className="!h-9 !w-9" />
            <div className="flex items-center gap-1.5">
              <button type="button" aria-label="Emoji" onClick={() => setEmoji(!emoji)} className="grid h-9 w-9 place-items-center rounded-full text-ink/60 transition hover:bg-light"><i className="fa-regular fa-face-smile" /></button>
              <button aria-label="Send" onClick={submit} disabled={busy || (!text.trim() && att.files.length === 0)} className="inline-flex items-center gap-2 rounded-lg bg-brand px-5 py-2 text-sm font-medium text-white transition hover:bg-brand-dark disabled:opacity-40">{busy && <i className="fa-solid fa-circle-notch fa-spin text-xs" />}Send</button>
            </div>
          </div>
          {emoji && (
            <div className="anim-scale absolute bottom-14 right-14 z-10 grid w-60 grid-cols-5 gap-1 rounded-2xl border border-line bg-white p-2 shadow-xl">
              {EMOJI.map((e) => <button key={e} type="button" onClick={() => setText((t) => t + e)} className="grid h-10 place-items-center rounded-lg text-xl transition hover:bg-light">{e}</button>)}
            </div>
          )}
        </div>
      </div>

      <Modal open={profile} onClose={() => setProfile(false)} title="Profile">
        <div className="flex flex-col items-center py-2 text-center">
          <Face name={room.title} src={room.avatarUrl} size={88} online={room.online} />
          <p className="mt-4 text-lg font-semibold">{room.title}</p>
          <p className="text-sm text-muted">@{room.username}</p>
          <p className="mt-3 flex items-center gap-2"><span className="rounded-md bg-sky px-2.5 py-0.5 text-xs font-medium text-brand">{ROLE_LABEL[room.role as Role]}</span>{room.online && <span className="inline-flex items-center gap-1.5 rounded-full border border-green-200 bg-green-50 px-2.5 py-0.5 text-xs font-medium text-green-700"><span className="h-1.5 w-1.5 rounded-full bg-green-500" />Online</span>}</p>
        </div>
      </Modal>
      <Confirm open={!!rm} title="Delete message?" body="This message and its files will be removed for everyone." onClose={() => setRm(null)} onConfirm={async () => { if (rm) { await del({ messageId: rm }).catch(() => {}); setRm(null); } }} />
    </>
  );
}
