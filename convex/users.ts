import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import type { MutationCtx } from "./_generated/server";
import type { Id } from "./_generated/dataModel";
import { fail, hashPassword, randomHex, requireUser } from "./lib";

const role = v.union(v.literal("teacher"), v.literal("student"), v.literal("parent"), v.literal("admin"));
const PREFIX = { admin: "adm", teacher: "tch", student: "stu", parent: "par" } as const;

async function nextUsername(ctx: MutationCtx, r: keyof typeof PREFIX) {
  const count = (await ctx.db.query("users").withIndex("by_role", (q) => q.eq("role", r)).collect()).length;
  let n = count + 1;
  for (;;) {
    const name = `${PREFIX[r]}${String(n).padStart(4, "0")}`;
    const hit = await ctx.db.query("users").withIndex("by_username", (q) => q.eq("username", name)).unique();
    if (!hit) return name;
    n++;
  }
}

export const list = query({
  args: { token: v.string(), role: v.optional(role) },
  handler: async (ctx, a) => {
    await requireUser(ctx, a.token, ["admin"]);
    const rows = a.role
      ? await ctx.db.query("users").withIndex("by_role", (q) => q.eq("role", a.role!)).collect()
      : await ctx.db.query("users").collect();
    const classes = new Map((await ctx.db.query("classes").collect()).map((c) => [c._id, c.name]));
    const byId = new Map(rows.map((u) => [u._id, u]));
    const out = [];
    for (const u of rows) {
      const children = (u.childIds ?? []).map((id) => byId.get(id) ?? null);
      const childNames: string[] = [];
      for (let i = 0; i < (u.childIds ?? []).length; i++) {
        const c = children[i] ?? (await ctx.db.get(u.childIds![i]));
        if (c) childNames.push(c.name);
      }
      out.push({
        _id: u._id, role: u.role, name: u.name, username: u.username, email: u.email, phone: u.phone,
        active: u.active, classId: u.classId, className: u.classId ? classes.get(u.classId) : undefined,
        childIds: u.childIds ?? [], childNames, createdAt: u.createdAt,
      });
    }
    return out.sort((x, y) => x.name.localeCompare(y.name));
  },
});

export const create = mutation({
  args: {
    token: v.string(), role, name: v.string(), username: v.optional(v.string()), password: v.string(),
    email: v.optional(v.string()), phone: v.optional(v.string()),
    classId: v.optional(v.id("classes")), childIds: v.optional(v.array(v.id("users"))),
  },
  handler: async (ctx, a) => {
    await requireUser(ctx, a.token, ["admin"]);
    if (!a.name.trim()) return fail("Name is required.");
    if (a.password.length < 6) return fail("Password must be at least 6 characters.");
    let username = a.username?.trim().toLowerCase();
    if (username) {
      if (!/^[a-z0-9._-]{3,}$/.test(username)) return fail("Username must be 3+ characters: letters, numbers, dot, dash or underscore.");
      const hit = await ctx.db.query("users").withIndex("by_username", (q) => q.eq("username", username!)).unique();
      if (hit) return fail("That username is already taken.");
    } else username = await nextUsername(ctx, a.role);
    if (a.role === "student" && !a.classId) return fail("Choose a class for the student.");
    const salt = randomHex(16);
    const id = await ctx.db.insert("users", {
      role: a.role, name: a.name.trim(), username, email: a.email?.trim() || undefined, phone: a.phone?.trim() || undefined,
      passHash: await hashPassword(a.password, salt), salt, mustChange: true, active: true,
      classId: a.role === "student" ? a.classId : undefined,
      childIds: a.role === "parent" ? a.childIds ?? [] : undefined,
      createdAt: Date.now(),
    });
    return { id, username };
  },
});

export const update = mutation({
  args: {
    token: v.string(), id: v.id("users"), name: v.string(), email: v.optional(v.string()), phone: v.optional(v.string()),
    classId: v.optional(v.id("classes")), childIds: v.optional(v.array(v.id("users"))), active: v.boolean(),
  },
  handler: async (ctx, a) => {
    const admin = await requireUser(ctx, a.token, ["admin"]);
    const u = await ctx.db.get(a.id);
    if (!u) return fail("User not found.");
    if (!a.name.trim()) return fail("Name is required.");
    if (u._id === admin._id && !a.active) return fail("You cannot disable your own account.");
    await ctx.db.patch(u._id, {
      name: a.name.trim(), email: a.email?.trim() || undefined, phone: a.phone?.trim() || undefined, active: a.active,
      classId: u.role === "student" ? a.classId ?? u.classId : undefined,
      childIds: u.role === "parent" ? a.childIds ?? [] : undefined,
    });
    if (!a.active) {
      for (const s of await ctx.db.query("sessions").withIndex("by_user", (q) => q.eq("userId", u._id)).collect()) await ctx.db.delete(s._id);
    }
    return true;
  },
});

export const resetPassword = mutation({
  args: { token: v.string(), id: v.id("users"), password: v.string() },
  handler: async (ctx, a) => {
    await requireUser(ctx, a.token, ["admin"]);
    if (a.password.length < 6) return fail("Password must be at least 6 characters.");
    const u = await ctx.db.get(a.id);
    if (!u) return fail("User not found.");
    const salt = randomHex(16);
    await ctx.db.patch(u._id, { salt, passHash: await hashPassword(a.password, salt), mustChange: true });
    for (const s of await ctx.db.query("sessions").withIndex("by_user", (q) => q.eq("userId", u._id)).collect()) await ctx.db.delete(s._id);
    return true;
  },
});

export const remove = mutation({
  args: { token: v.string(), id: v.id("users") },
  handler: async (ctx, a) => {
    const admin = await requireUser(ctx, a.token, ["admin"]);
    const u = await ctx.db.get(a.id);
    if (!u) return fail("User not found.");
    if (u._id === admin._id) return fail("You cannot delete your own account.");
    if (u.role === "teacher") {
      for (const t of await ctx.db.query("teaching").withIndex("by_teacher", (q) => q.eq("teacherId", u._id)).collect()) await ctx.db.delete(t._id);
      const owned = await ctx.db.query("assignments").withIndex("by_teacher", (q) => q.eq("teacherId", u._id)).collect();
      const cbts = await ctx.db.query("cbts").withIndex("by_teacher", (q) => q.eq("teacherId", u._id)).collect();
      if (owned.length || cbts.length) return fail("This teacher has assignments or CBTs. Disable the account instead of deleting it.");
      for (const c of await ctx.db.query("classes").collect()) if (c.formTeacherId === u._id) await ctx.db.patch(c._id, { formTeacherId: undefined });
    }
    if (u.role === "student") {
      for (const s of await ctx.db.query("submissions").withIndex("by_student", (q) => q.eq("studentId", u._id)).collect()) await ctx.db.delete(s._id);
      for (const s of await ctx.db.query("attempts").withIndex("by_student", (q) => q.eq("studentId", u._id)).collect()) await ctx.db.delete(s._id);
      for (const p of await ctx.db.query("users").withIndex("by_role", (q) => q.eq("role", "parent")).collect()) {
        if (p.childIds?.includes(u._id)) await ctx.db.patch(p._id, { childIds: p.childIds.filter((c: Id<"users">) => c !== u._id) });
      }
    }
    for (const s of await ctx.db.query("sessions").withIndex("by_user", (q) => q.eq("userId", u._id)).collect()) await ctx.db.delete(s._id);
    await ctx.db.delete(u._id);
    return true;
  },
});

export const bulkCreateStudents = mutation({
  args: {
    token: v.string(), classId: v.id("classes"),
    rows: v.array(v.object({ name: v.string(), password: v.string(), username: v.optional(v.string()), email: v.optional(v.string()), phone: v.optional(v.string()) })),
  },
  handler: async (ctx, a) => {
    await requireUser(ctx, a.token, ["admin"]);
    if (a.rows.length === 0) return fail("No rows to import.");
    if (a.rows.length > 300) return fail("Import at most 300 students at a time.");
    const created: { name: string; username: string; password: string }[] = [];
    for (const r of a.rows) {
      if (!r.name.trim() || r.password.length < 6) return fail(`Row for "${r.name || "(no name)"}" needs a name and a password of 6+ characters.`);
      let username = r.username?.trim().toLowerCase();
      if (username) {
        const hit = await ctx.db.query("users").withIndex("by_username", (q) => q.eq("username", username!)).unique();
        if (hit) return fail(`Username "${username}" is already taken.`);
      } else username = await nextUsername(ctx, "student");
      const salt = randomHex(16);
      await ctx.db.insert("users", {
        role: "student", name: r.name.trim(), username, email: r.email?.trim() || undefined, phone: r.phone?.trim() || undefined,
        passHash: await hashPassword(r.password, salt), salt, mustChange: true, active: true, classId: a.classId, createdAt: Date.now(),
      });
      created.push({ name: r.name.trim(), username, password: r.password });
    }
    return created;
  },
});
