import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import type { QueryCtx } from "./_generated/server";
import type { Doc, Id } from "./_generated/dataModel";
import { avatarOf, cleanAttachments, fail, requireUser, studentsOfClass, teacherClassIds, withUrls } from "./lib";

const role = v.union(v.literal("admin"), v.literal("teacher"), v.literal("student"), v.literal("parent"));

export async function classIdsFor(ctx: QueryCtx, u: Doc<"users">): Promise<Id<"classes">[]> {
  if (u.role === "student") return u.classId ? [u.classId] : [];
  if (u.role === "teacher") return await teacherClassIds(ctx, u._id);
  if (u.role === "parent") {
    const ids = new Set<Id<"classes">>();
    for (const c of u.childIds ?? []) {
      const ch = await ctx.db.get(c);
      if (ch?.classId) ids.add(ch.classId);
    }
    return [...ids];
  }
  return [];
}

async function visible(ctx: QueryCtx, u: Doc<"users">) {
  const classIds = new Set(await classIdsFor(ctx, u));
  const recent = await ctx.db.query("messages").order("desc").take(400);
  return recent.filter(
    (m) =>
      m.fromId === u._id ||
      m.audience === "all" ||
      (m.audience === "role" && m.toRole === u.role) ||
      (m.audience === "user" && m.toUserId === u._id) ||
      (m.audience === "class" && m.toClassId && classIds.has(m.toClassId))
  );
}

export const inbox = query({
  args: { token: v.string() },
  handler: async (ctx, { token }) => {
    const u = await requireUser(ctx, token);
    const msgs = await visible(ctx, u);
    const reads = new Set((await ctx.db.query("messageReads").withIndex("by_user", (q) => q.eq("userId", u._id)).collect()).map((r) => r.messageId));
    const out = [];
    for (const m of msgs) {
      const from = await ctx.db.get(m.fromId);
      let to = "Everyone";
      if (m.audience === "role") to = `All ${m.toRole}s`;
      if (m.audience === "class") to = `Class: ${(m.toClassId && (await ctx.db.get(m.toClassId))?.name) || "?"}`;
      if (m.audience === "user") to = (m.toUserId && (await ctx.db.get(m.toUserId))?.name) || "?";
      out.push({
        _id: m._id, subject: m.subject, body: m.body, createdAt: m.createdAt, fromId: m.fromId, fromAvatar: await avatarOf(ctx, from), attachments: await withUrls(ctx, m.attachments), fromName: from?.name ?? "Unknown", fromRole: from?.role ?? "admin",
        to, sent: m.fromId === u._id, read: m.fromId === u._id || reads.has(m._id),
      });
    }
    return out;
  },
});

export const unreadCount = query({
  args: { token: v.string() },
  handler: async (ctx, { token }) => {
    const u = await requireUser(ctx, token);
    const msgs = (await visible(ctx, u)).filter((m) => m.fromId !== u._id);
    const reads = new Set((await ctx.db.query("messageReads").withIndex("by_user", (q) => q.eq("userId", u._id)).collect()).map((r) => r.messageId));
    return msgs.filter((m) => !reads.has(m._id)).length;
  },
});

export const markRead = mutation({
  args: { token: v.string(), messageId: v.id("messages") },
  handler: async (ctx, a) => {
    const u = await requireUser(ctx, a.token);
    const hit = await ctx.db.query("messageReads").withIndex("by_message_user", (q) => q.eq("messageId", a.messageId).eq("userId", u._id)).unique();
    if (!hit) await ctx.db.insert("messageReads", { messageId: a.messageId, userId: u._id });
    return true;
  },
});

export const markAllRead = mutation({
  args: { token: v.string() },
  handler: async (ctx, { token }) => {
    const u = await requireUser(ctx, token);
    const reads = new Set((await ctx.db.query("messageReads").withIndex("by_user", (q) => q.eq("userId", u._id)).collect()).map((r) => r.messageId));
    for (const m of await visible(ctx, u)) if (m.fromId !== u._id && !reads.has(m._id)) await ctx.db.insert("messageReads", { messageId: m._id, userId: u._id });
    return true;
  },
});

/** People the signed-in user is allowed to message directly. */
export const contacts = query({
  args: { token: v.string() },
  handler: async (ctx, { token }) => {
    const u = await requireUser(ctx, token);
    const admins = (await ctx.db.query("users").withIndex("by_role", (q) => q.eq("role", "admin")).collect()).filter((a) => a.active && a._id !== u._id);
    const out: { _id: Id<"users">; name: string; role: Doc<"users">["role"]; detail?: string }[] = [];
    if (u.role === "admin") {
      for (const x of await ctx.db.query("users").collect()) if (x._id !== u._id && x.active) out.push({ _id: x._id, name: x.name, role: x.role });
    } else if (u.role === "teacher") {
      for (const a of admins) out.push({ _id: a._id, name: a.name, role: "admin" });
      for (const cid of await teacherClassIds(ctx, u._id)) {
        const c = await ctx.db.get(cid);
        for (const s of await studentsOfClass(ctx, cid)) out.push({ _id: s._id, name: s.name, role: "student", detail: c?.name });
      }
    } else {
      for (const a of admins) out.push({ _id: a._id, name: a.name, role: "admin" });
      const teachers = new Map<string, { _id: Id<"users">; name: string }>();
      for (const cid of await classIdsFor(ctx, u)) {
        for (const t of await ctx.db.query("teaching").withIndex("by_class", (q) => q.eq("classId", cid)).collect()) {
          const tu = await ctx.db.get(t.teacherId);
          if (tu && tu.active) teachers.set(tu._id, { _id: tu._id, name: tu.name });
        }
      }
      for (const t of teachers.values()) out.push({ ...t, role: "teacher" });
    }
    return out.sort((a, b) => a.name.localeCompare(b.name));
  },
});

export const send = mutation({
  args: {
    token: v.string(), audience: v.union(v.literal("all"), v.literal("role"), v.literal("class"), v.literal("user")),
    toRole: v.optional(role), toClassId: v.optional(v.id("classes")), toUserId: v.optional(v.id("users")),
    subject: v.string(), body: v.string(),
    attachments: v.optional(v.array(v.object({ storageId: v.id("_storage"), name: v.string(), size: v.number(), mime: v.string() }))),
  },
  handler: async (ctx, a) => {
    const u = await requireUser(ctx, a.token);
    const files = cleanAttachments(a.attachments);
    if (!a.subject.trim() || (!a.body.trim() && files.length === 0)) return fail("Write a subject and a message.");
    if (u.role !== "admin") {
      if (a.audience === "all" || a.audience === "role") return fail("Only administrators can message everyone.");
      if (a.audience === "class") {
        if (u.role !== "teacher" || !a.toClassId || !(await teacherClassIds(ctx, u._id)).includes(a.toClassId)) return fail("You can only message classes you teach.");
      }
    }
    if (a.audience === "role" && !a.toRole) return fail("Choose who should receive this.");
    if (a.audience === "class" && !a.toClassId) return fail("Choose a class.");
    if (a.audience === "user") {
      if (!a.toUserId) return fail("Choose a recipient.");
      if (u.role !== "admin") {
        const allowed = (await contactsFor(ctx, u)).has(a.toUserId);
        if (!allowed) return fail("You cannot message that person.");
      }
    }
    return await ctx.db.insert("messages", {
      fromId: u._id, audience: a.audience, toRole: a.audience === "role" ? a.toRole : undefined,
      toClassId: a.audience === "class" ? a.toClassId : undefined, toUserId: a.audience === "user" ? a.toUserId : undefined,
      subject: a.subject.trim(), body: a.body.trim(), attachments: files.length ? files : undefined, createdAt: Date.now(),
    });
  },
});

export async function contactsFor(ctx: QueryCtx, u: Doc<"users">) {
  const ids = new Set<Id<"users">>();
  for (const a of await ctx.db.query("users").withIndex("by_role", (q) => q.eq("role", "admin")).collect()) ids.add(a._id);
  if (u.role === "teacher") {
    for (const cid of await teacherClassIds(ctx, u._id)) for (const s of await studentsOfClass(ctx, cid)) ids.add(s._id);
  } else {
    for (const cid of await classIdsFor(ctx, u)) for (const t of await ctx.db.query("teaching").withIndex("by_class", (q) => q.eq("classId", cid)).collect()) ids.add(t.teacherId);
  }
  return ids;
}
