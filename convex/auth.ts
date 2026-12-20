import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { fail, getUser, hashPassword, profileOf, randomHex, requireUser } from "./lib";

const role = v.union(v.literal("admin"), v.literal("teacher"), v.literal("student"), v.literal("parent"));
const SESSION_MS = 30 * 24 * 60 * 60 * 1000;

export const setupNeeded = query({
  args: {},
  handler: async (ctx) => (await ctx.db.query("users").first()) === null,
});

export const setupAdmin = mutation({
  args: { name: v.string(), username: v.string(), password: v.string() },
  handler: async (ctx, a) => {
    if ((await ctx.db.query("users").first()) !== null) return fail("Setup has already been completed.");
    if (a.password.length < 6) return fail("Password must be at least 6 characters.");
    if (!a.name.trim() || !a.username.trim()) return fail("Name and username are required.");
    const salt = randomHex(16);
    await ctx.db.insert("users", {
      role: "admin",
      name: a.name.trim(),
      username: a.username.trim().toLowerCase(),
      passHash: await hashPassword(a.password, salt),
      salt,
      mustChange: false,
      active: true,
      createdAt: Date.now(),
    });
    return true;
  },
});

export const login = mutation({
  args: { username: v.string(), password: v.string(), role },
  handler: async (ctx, a) => {
    const user = await ctx.db.query("users").withIndex("by_username", (q) => q.eq("username", a.username.trim().toLowerCase())).unique();
    if (!user || user.role !== a.role) return fail("Invalid username or password.");
    if (!user.active) return fail("This account has been disabled. Contact the administrator.");
    if ((await hashPassword(a.password, user.salt)) !== user.passHash) return fail("Invalid username or password.");
    const token = randomHex(32);
    await ctx.db.insert("sessions", { userId: user._id, token, expires: Date.now() + SESSION_MS });
    return { token, user: await profileOf(ctx, user) };
  },
});

export const logout = mutation({
  args: { token: v.string() },
  handler: async (ctx, { token }) => {
    const s = await ctx.db.query("sessions").withIndex("by_token", (q) => q.eq("token", token)).unique();
    if (s) await ctx.db.delete(s._id);
  },
});

export const me = query({
  args: { token: v.string() },
  handler: async (ctx, { token }) => {
    const u = await getUser(ctx, token);
    return u ? await profileOf(ctx, u) : null;
  },
});

export const changePassword = mutation({
  args: { token: v.string(), current: v.string(), next: v.string() },
  handler: async (ctx, a) => {
    const u = await requireUser(ctx, a.token);
    if ((await hashPassword(a.current, u.salt)) !== u.passHash) return fail("Current password is incorrect.");
    if (a.next.length < 6) return fail("New password must be at least 6 characters.");
    if (a.next === a.current) return fail("Choose a password different from the current one.");
    const salt = randomHex(16);
    await ctx.db.patch(u._id, { salt, passHash: await hashPassword(a.next, salt), mustChange: false });
    return true;
  },
});

export const updateProfile = mutation({
  args: { token: v.string(), name: v.string(), email: v.optional(v.string()), phone: v.optional(v.string()) },
  handler: async (ctx, a) => {
    const u = await requireUser(ctx, a.token);
    if (!a.name.trim()) return fail("Name is required.");
    await ctx.db.patch(u._id, { name: a.name.trim(), email: a.email?.trim() || undefined, phone: a.phone?.trim() || undefined });
    return true;
  },
});

export const generateAvatarUploadUrl = mutation({
  args: { token: v.string() },
  handler: async (ctx, { token }) => {
    await requireUser(ctx, token);
    return await ctx.storage.generateUploadUrl();
  },
});

export const setAvatar = mutation({
  args: { token: v.string(), storageId: v.id("_storage") },
  handler: async (ctx, a) => {
    const u = await requireUser(ctx, a.token);
    const meta = await ctx.db.system.get(a.storageId);
    if (!meta || !meta.contentType?.startsWith("image/")) {
      await ctx.storage.delete(a.storageId);
      return fail("Please choose an image file (JPG, PNG or WebP).");
    }
    if (meta.size > 3 * 1024 * 1024) {
      await ctx.storage.delete(a.storageId);
      return fail("The photo must be 3 MB or smaller.");
    }
    if (u.avatarId && u.avatarId !== a.storageId) await ctx.storage.delete(u.avatarId);
    await ctx.db.patch(u._id, { avatarId: a.storageId });
    return true;
  },
});

export const removeAvatar = mutation({
  args: { token: v.string() },
  handler: async (ctx, { token }) => {
    const u = await requireUser(ctx, token);
    if (u.avatarId) await ctx.storage.delete(u.avatarId);
    await ctx.db.patch(u._id, { avatarId: undefined });
    return true;
  },
});

/** Signs the account out of every other browser or device, keeping the current session. */
export const signOutOthers = mutation({
  args: { token: v.string() },
  handler: async (ctx, { token }) => {
    const u = await requireUser(ctx, token);
    const all = await ctx.db.query("sessions").withIndex("by_user", (q) => q.eq("userId", u._id)).collect();
    let n = 0;
    for (const s of all) if (s.token !== token) { await ctx.db.delete(s._id); n++; }
    return n;
  },
});

export const sessionCount = query({
  args: { token: v.string() },
  handler: async (ctx, { token }) => {
    const u = await getUser(ctx, token);
    if (!u) return 0;
    const all = await ctx.db.query("sessions").withIndex("by_user", (q) => q.eq("userId", u._id)).collect();
    return all.filter((s) => s.expires > Date.now()).length;
  },
});
