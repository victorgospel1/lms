import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import type { MutationCtx, QueryCtx } from "./_generated/server";
import type { Doc, Id } from "./_generated/dataModel";
import { avatarOf, cleanAttachments, fail, requireUser, withUrls } from "./lib";
import { classIdsFor, contactsFor } from "./messages";

type Ctx = QueryCtx | MutationCtx;

const ONLINE_MS = 150_000;
async function onlineSet(ctx: Ctx) {
  const now = Date.now();
  return new Set((await ctx.db.query("presence").collect()).filter((p) => now - p.lastSeen < ONLINE_MS).map((p) => p.userId));
}

async function canAccess(ctx: Ctx, u: Doc<"users">, c: Doc<"chats">) {
  if (c.kind === "direct") return c.memberA === u._id || c.memberB === u._id;
  if (!c.classId || u.role === "admin") return true;
  return (await classIdsFor(ctx, u)).includes(c.classId);
}

async function myChats(ctx: Ctx, u: Doc<"users">) {
  const out: Doc<"chats">[] = [];
  for (const c of await ctx.db.query("chats").collect()) if (await canAccess(ctx, u, c)) out.push(c);
  return out;
}

async function unreadIn(ctx: Ctx, u: Doc<"users">, chatId: Id<"chats">) {
  const read = await ctx.db.query("chatReads").withIndex("by_chat_user", (q) => q.eq("chatId", chatId).eq("userId", u._id)).unique();
  const since = read?.lastReadAt ?? 0;
  const msgs = await ctx.db.query("chatMessages").withIndex("by_chat", (q) => q.eq("chatId", chatId)).order("desc").take(100);
  return msgs.filter((m) => m.createdAt > since && m.senderId !== u._id).length;
}

/** Makes sure the school-wide room and one room per class exist. Safe to call any time. */
export const ensureRooms = mutation({
  args: { token: v.string() },
  handler: async (ctx, { token }) => {
    await requireUser(ctx, token);
    const rooms = await ctx.db.query("chats").withIndex("by_kind", (q) => q.eq("kind", "general")).collect();
    if (!rooms.some((r) => !r.classId)) await ctx.db.insert("chats", { kind: "general", lastAt: 0, lastText: "" });
    for (const cl of await ctx.db.query("classes").collect()) {
      if (!rooms.some((r) => r.classId === cl._id)) await ctx.db.insert("chats", { kind: "general", classId: cl._id, lastAt: 0, lastText: "" });
    }
    return null;
  },
});

export const rooms = query({
  args: { token: v.string() },
  handler: async (ctx, { token }) => {
    const u = await requireUser(ctx, token);
    const out = [];
    const online = await onlineSet(ctx);
    for (const c of await myChats(ctx, u)) {
      let title = "Everyone", subtitle = "The whole school", avatarUrl: string | undefined, role: string | undefined, username: string | undefined, userOnline = false;
      if (c.kind === "general" && c.classId) {
        const cl = await ctx.db.get(c.classId);
        if (!cl) continue;
        title = cl.name; subtitle = "Class room";
      } else if (c.kind === "direct") {
        const other = await ctx.db.get(c.memberA === u._id ? c.memberB! : c.memberA!);
        title = other?.name ?? "Unknown"; role = other?.role; username = other?.username; userOnline = !!other && online.has(other._id); subtitle = "Private chat"; avatarUrl = await avatarOf(ctx, other);
      }
      out.push({ _id: c._id, kind: c.kind, title, subtitle, role, username, online: userOnline, avatarUrl, lastText: c.lastText, lastAt: c.lastAt, unread: await unreadIn(ctx, u, c._id) });
    }
    return out.sort((a, b) => b.lastAt - a.lastAt || a.title.localeCompare(b.title));
  },
});

export const unreadCount = query({
  args: { token: v.string() },
  handler: async (ctx, { token }) => {
    const u = await requireUser(ctx, token);
    let n = 0;
    for (const c of await myChats(ctx, u)) n += await unreadIn(ctx, u, c._id);
    return n;
  },
});

export const messages = query({
  args: { token: v.string(), chatId: v.id("chats") },
  handler: async (ctx, { token, chatId }) => {
    const u = await requireUser(ctx, token);
    const c = await ctx.db.get(chatId);
    if (!c || !(await canAccess(ctx, u, c))) return fail("You do not have access to this chat.");
    const rows = (await ctx.db.query("chatMessages").withIndex("by_chat", (q) => q.eq("chatId", chatId)).order("desc").take(150)).reverse();
    const cache = new Map<Id<"users">, Doc<"users"> | null>();
    const items = [];
    for (const m of rows) {
      if (!cache.has(m.senderId)) cache.set(m.senderId, await ctx.db.get(m.senderId));
      const s = cache.get(m.senderId) ?? null;
      items.push({
        _id: m._id, text: m.text, createdAt: m.createdAt, mine: m.senderId === u._id,
        senderName: s?.name ?? "Unknown", senderRole: s?.role ?? "student", senderAvatar: await avatarOf(ctx, s),
        canDelete: m.senderId === u._id || u.role === "admin" || (u.role === "teacher" && c.kind === "general"),
        attachments: await withUrls(ctx, m.attachments),
      });
    }
    return items;
  },
});

async function touchRead(ctx: MutationCtx, chatId: Id<"chats">, userId: Id<"users">, at: number) {
  const r = await ctx.db.query("chatReads").withIndex("by_chat_user", (q) => q.eq("chatId", chatId).eq("userId", userId)).unique();
  if (!r) await ctx.db.insert("chatReads", { chatId, userId, lastReadAt: at });
  else if (r.lastReadAt < at) await ctx.db.patch(r._id, { lastReadAt: at });
}

export const send = mutation({
  args: {
    token: v.string(), chatId: v.id("chats"), text: v.string(),
    attachments: v.optional(v.array(v.object({ storageId: v.id("_storage"), name: v.string(), size: v.number(), mime: v.string() }))),
  },
  handler: async (ctx, a) => {
    const u = await requireUser(ctx, a.token);
    const c = await ctx.db.get(a.chatId);
    if (!c || !(await canAccess(ctx, u, c))) return fail("You do not have access to this chat.");
    const text = a.text.trim();
    const files = cleanAttachments(a.attachments);
    if (!text && files.length === 0) return fail("Write a message or attach a file.");
    if (text.length > 2000) return fail("Messages can be at most 2000 characters.");
    const now = Date.now();
    await ctx.db.insert("chatMessages", { chatId: a.chatId, senderId: u._id, text, attachments: files, createdAt: now });
    await ctx.db.patch(a.chatId, { lastAt: now, lastText: text || (files[0]?.mime.startsWith("image/") ? "Photo" : files[0]?.name ?? "") });
    await touchRead(ctx, a.chatId, u._id, now);
    return null;
  },
});

export const markRead = mutation({
  args: { token: v.string(), chatId: v.id("chats") },
  handler: async (ctx, { token, chatId }) => {
    const u = await requireUser(ctx, token);
    const c = await ctx.db.get(chatId);
    if (!c || !(await canAccess(ctx, u, c))) return null;
    await touchRead(ctx, chatId, u._id, c.lastAt);
    return null;
  },
});

/** Opens (or creates) the private chat between the signed-in user and someone they are allowed to message. */
export const startDirect = mutation({
  args: { token: v.string(), userId: v.id("users") },
  handler: async (ctx, { token, userId }) => {
    const u = await requireUser(ctx, token);
    const other = await ctx.db.get(userId);
    if (!other || !other.active || other._id === u._id) return fail("You cannot chat with that person.");
    if (u.role !== "admin" && !(await contactsFor(ctx, u)).has(userId)) return fail("You cannot chat with that person.");
    for (const c of await ctx.db.query("chats").withIndex("by_kind", (q) => q.eq("kind", "direct")).collect()) {
      if ((c.memberA === u._id && c.memberB === userId) || (c.memberA === userId && c.memberB === u._id)) return c._id;
    }
    return await ctx.db.insert("chats", { kind: "direct", memberA: u._id, memberB: userId, lastAt: Date.now(), lastText: "" });
  },
});

export const deleteMessage = mutation({
  args: { token: v.string(), messageId: v.id("chatMessages") },
  handler: async (ctx, { token, messageId }) => {
    const u = await requireUser(ctx, token);
    const m = await ctx.db.get(messageId);
    if (!m) return null;
    const c = await ctx.db.get(m.chatId);
    if (!c || !(await canAccess(ctx, u, c))) return fail("You do not have access to this chat.");
    const ok = m.senderId === u._id || u.role === "admin" || (u.role === "teacher" && c.kind === "general");
    if (!ok) return fail("You can only delete your own messages.");
    for (const a of m.attachments) await ctx.storage.delete(a.storageId);
    await ctx.db.delete(messageId);
    const last = await ctx.db.query("chatMessages").withIndex("by_chat", (q) => q.eq("chatId", m.chatId)).order("desc").first();
    await ctx.db.patch(m.chatId, last ? { lastAt: last.createdAt, lastText: last.text || (last.attachments[0]?.mime.startsWith("image/") ? "Photo" : last.attachments[0]?.name ?? "") } : { lastText: "" });
    return null;
  },
});

/** Called every minute by the open app so others can see who is online. */
export const heartbeat = mutation({
  args: { token: v.string() },
  handler: async (ctx, { token }) => {
    const u = await requireUser(ctx, token);
    const p = await ctx.db.query("presence").withIndex("by_user", (q) => q.eq("userId", u._id)).unique();
    if (p) await ctx.db.patch(p._id, { lastSeen: Date.now() });
    else await ctx.db.insert("presence", { userId: u._id, lastSeen: Date.now() });
    return null;
  },
});

/** People you can chat with who are online right now (for the "Active" strip). */
export const active = query({
  args: { token: v.string() },
  handler: async (ctx, { token }) => {
    const u = await requireUser(ctx, token);
    const online = await onlineSet(ctx);
    const allowed = u.role === "admin" ? null : await contactsFor(ctx, u);
    const out = [];
    for (const id of online) {
      if (id === u._id || (allowed && !allowed.has(id))) continue;
      const x = await ctx.db.get(id);
      if (!x || !x.active) continue;
      out.push({ _id: x._id, name: x.name, username: x.username, role: x.role, avatarUrl: await avatarOf(ctx, x) });
    }
    return out.sort((a, b) => a.name.localeCompare(b.name)).slice(0, 12);
  },
});
