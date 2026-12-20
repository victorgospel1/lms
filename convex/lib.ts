import { ConvexError } from "convex/values";
import type { QueryCtx, MutationCtx } from "./_generated/server";
import type { Doc, Id } from "./_generated/dataModel";

export type Role = Doc<"users">["role"];
type Ctx = QueryCtx | MutationCtx;

export const fail = (msg: string): never => {
  throw new ConvexError(msg);
};

const enc = new TextEncoder();
const toHex = (buf: ArrayBuffer | Uint8Array) =>
  Array.from(buf instanceof Uint8Array ? buf : new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, "0")).join("");

export function randomHex(bytes: number) {
  const a = new Uint8Array(bytes);
  crypto.getRandomValues(a);
  return toHex(a);
}

export async function hashPassword(password: string, salt: string) {
  const key = await crypto.subtle.importKey("raw", enc.encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", hash: "SHA-256", salt: enc.encode(salt), iterations: 60000 },
    key,
    256
  );
  return toHex(bits);
}

export async function getUser(ctx: Ctx, token: string): Promise<Doc<"users"> | null> {
  if (!token) return null;
  const s = await ctx.db.query("sessions").withIndex("by_token", (q) => q.eq("token", token)).unique();
  if (!s || s.expires < Date.now()) return null;
  const u = await ctx.db.get(s.userId);
  if (!u || !u.active) return null;
  return u;
}

export async function requireUser(ctx: Ctx, token: string, roles?: Role[]): Promise<Doc<"users">> {
  const u = await getUser(ctx, token);
  if (!u) return fail("Your session has expired. Please sign in again.");
  if (roles && !roles.includes(u.role)) return fail("You do not have permission to do that.");
  return u;
}

export const publicUser = (u: Doc<"users">) => ({
  _id: u._id,
  name: u.name,
  username: u.username,
  role: u.role,
  email: u.email,
  phone: u.phone,
  classId: u.classId,
  childIds: u.childIds,
  mustChange: u.mustChange,
});

export function gradeLetter(pct: number) {
  if (pct >= 70) return { grade: "A", remark: "Excellent" };
  if (pct >= 60) return { grade: "B", remark: "Very good" };
  if (pct >= 50) return { grade: "C", remark: "Good" };
  if (pct >= 45) return { grade: "D", remark: "Fair" };
  if (pct >= 40) return { grade: "E", remark: "Pass" };
  return { grade: "F", remark: "Needs improvement" };
}

export const round1 = (n: number) => Math.round(n * 10) / 10;

export async function teachesClass(ctx: Ctx, teacherId: Id<"users">, classId: Id<"classes">, subjectId?: Id<"subjects">) {
  const rows = await ctx.db.query("teaching").withIndex("by_class", (q) => q.eq("classId", classId)).collect();
  return rows.some((r) => r.teacherId === teacherId && (!subjectId || r.subjectId === subjectId));
}

export async function teacherClassIds(ctx: Ctx, teacherId: Id<"users">): Promise<Id<"classes">[]> {
  const rows = await ctx.db.query("teaching").withIndex("by_teacher", (q) => q.eq("teacherId", teacherId)).collect();
  const ids = new Set<Id<"classes">>(rows.map((r) => r.classId));
  const classes = await ctx.db.query("classes").collect();
  for (const c of classes) if (c.formTeacherId === teacherId) ids.add(c._id);
  return [...ids];
}

export async function studentsOfClass(ctx: Ctx, classId: Id<"classes">) {
  const rows = await ctx.db.query("users").withIndex("by_class", (q) => q.eq("classId", classId)).collect();
  return rows.filter((u) => u.role === "student" && u.active).sort((a, b) => a.name.localeCompare(b.name));
}

/** Can this user view this student's records? */
export async function canViewStudent(ctx: Ctx, viewer: Doc<"users">, student: Doc<"users">) {
  if (viewer.role === "admin") return true;
  if (viewer.role === "student") return viewer._id === student._id;
  if (viewer.role === "parent") return !!viewer.childIds?.includes(student._id);
  if (viewer.role === "teacher" && student.classId) return (await teacherClassIds(ctx, viewer._id)).includes(student.classId);
  return false;
}

export async function nameMap(ctx: Ctx, ids: Id<"users">[]) {
  const m = new Map<string, string>();
  for (const id of new Set(ids)) {
    const u = await ctx.db.get(id);
    if (u) m.set(id, u.name);
  }
  return m;
}

/** publicUser plus the profile-photo URL, class name and join date (for the signed-in user only). */
export async function profileOf(ctx: QueryCtx, u: Doc<"users">) {
  const cls = u.classId ? await ctx.db.get(u.classId) : null;
  return {
    ...publicUser(u),
    avatarUrl: u.avatarId ? (await ctx.storage.getUrl(u.avatarId)) ?? undefined : undefined,
    className: cls?.name,
    createdAt: u.createdAt,
  };
}

export type Attachment = { storageId: Id<"_storage">; name: string; size: number; mime: string };
const BLOCKED = /\.(exe|bat|cmd|com|scr|msi|js|jse|vbs|ps1|sh|jar|apk|dll|reg|lnk)$/i;
const MAX_FILE = 15 * 1024 * 1024;

/** Validates and tidies attachments sent from the client: at most 5, 15 MB each, no program files. */
export function cleanAttachments(list: Attachment[] | undefined): Attachment[] {
  const out: Attachment[] = [];
  for (const a of list ?? []) {
    const name = a.name.split(/[\\/]/).pop()!.replace(/[\u0000-\u001f]/g, "").trim().slice(0, 120);
    if (!name) return fail("A file is missing its name.");
    if (BLOCKED.test(name)) return fail(`"${name}" cannot be sent. Program files are not allowed.`);
    if (!(a.size >= 0) || a.size > MAX_FILE) return fail(`"${name}" is larger than 15 MB.`);
    out.push({ storageId: a.storageId, name, size: Math.round(a.size), mime: (a.mime || "application/octet-stream").slice(0, 100) });
  }
  if (out.length > 5) return fail("You can send at most 5 files at a time.");
  return out;
}

export async function withUrls(ctx: QueryCtx, list: Attachment[] | undefined) {
  const out = [];
  for (const a of list ?? []) out.push({ name: a.name, size: a.size, mime: a.mime, url: await ctx.storage.getUrl(a.storageId) });
  return out;
}

export async function avatarOf(ctx: QueryCtx, u: Doc<"users"> | null) {
  return u?.avatarId ? (await ctx.storage.getUrl(u.avatarId)) ?? undefined : undefined;
}
