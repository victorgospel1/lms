import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import type { Id } from "./_generated/dataModel";
import { fail, requireUser } from "./lib";

const COLORS = ["lime", "blue", "yellow", "purple", "orange", "slate"];

/** Everyone signed in can read; admins and teachers can add and organise. */
export const list = query({
  args: { token: v.string(), folderId: v.optional(v.id("folders")) },
  handler: async (ctx, { token, folderId }) => {
    const me = await requireUser(ctx, token);
    const canManage = me.role === "admin" || me.role === "teacher";
    const allFolders = await ctx.db.query("folders").collect();
    const allDocs = await ctx.db.query("documents").collect();

    const current = folderId ? allFolders.find((f) => f._id === folderId) ?? null : null;
    if (folderId && !current) return fail("That folder no longer exists.");

    const path: { _id: Id<"folders">; name: string }[] = [];
    for (let f = current; f; f = f.parentId ? allFolders.find((x) => x._id === f!.parentId) ?? null : null) path.unshift({ _id: f._id, name: f.name });

    // every file inside a folder, however deep, for the counts and "updated" time
    const within = (id: Id<"folders">): Id<"folders">[] => [id, ...allFolders.filter((f) => f.parentId === id).flatMap((f) => within(f._id))];
    const folders = allFolders
      .filter((f) => (f.parentId ?? null) === (folderId ?? null))
      .sort((a, b) => a.name.localeCompare(b.name))
      .map((f) => {
        const ids = new Set(within(f._id));
        const docs = allDocs.filter((d) => d.folderId && ids.has(d.folderId));
        return {
          _id: f._id, name: f.name, color: f.color,
          fileCount: docs.length,
          subCount: allFolders.filter((x) => x.parentId === f._id).length,
          updatedAt: Math.max(f.createdAt, ...docs.map((d) => d.createdAt)),
          canDelete: me.role === "admin" || f.createdBy === me._id,
        };
      });

    const files = [];
    for (const d of allDocs.filter((d) => (d.folderId ?? null) === (folderId ?? null)).sort((a, b) => b.createdAt - a.createdAt)) {
      const by = await ctx.db.get(d.addedBy);
      files.push({
        _id: d._id, name: d.name, size: d.size, mime: d.mime, createdAt: d.createdAt,
        url: await ctx.storage.getUrl(d.fileId),
        addedByName: by?.name ?? "Unknown",
        canDelete: me.role === "admin" || d.addedBy === me._id,
      });
    }
    return { canManage, current: current ? { _id: current._id, name: current.name } : null, path, folders, files };
  },
});

export const createFolder = mutation({
  args: { token: v.string(), name: v.string(), color: v.optional(v.string()), parentId: v.optional(v.id("folders")) },
  handler: async (ctx, a) => {
    const me = await requireUser(ctx, a.token, ["admin", "teacher"]);
    const name = a.name.trim();
    if (!name) return fail("Give the folder a name.");
    if (name.length > 60) return fail("Folder names can be at most 60 characters.");
    if (a.parentId && !(await ctx.db.get(a.parentId))) return fail("That folder no longer exists.");
    const siblings = await ctx.db.query("folders").withIndex("by_parent", (q) => q.eq("parentId", a.parentId)).collect();
    if (siblings.some((f) => f.name.toLowerCase() === name.toLowerCase())) return fail("A folder with that name already exists here.");
    const color = a.color && COLORS.includes(a.color) ? a.color : COLORS[siblings.length % COLORS.length];
    return await ctx.db.insert("folders", { name, color, parentId: a.parentId, createdBy: me._id, createdAt: Date.now() });
  },
});

export const deleteFolder = mutation({
  args: { token: v.string(), folderId: v.id("folders") },
  handler: async (ctx, { token, folderId }) => {
    const me = await requireUser(ctx, token, ["admin", "teacher"]);
    const f = await ctx.db.get(folderId);
    if (!f) return null;
    if (me.role !== "admin" && f.createdBy !== me._id) return fail("You can only delete folders you created.");
    const kill = async (id: Id<"folders">) => {
      for (const sub of await ctx.db.query("folders").withIndex("by_parent", (q) => q.eq("parentId", id)).collect()) await kill(sub._id);
      for (const d of await ctx.db.query("documents").withIndex("by_folder", (q) => q.eq("folderId", id)).collect()) {
        await ctx.storage.delete(d.fileId);
        await ctx.db.delete(d._id);
      }
      await ctx.db.delete(id);
    };
    await kill(folderId);
    return null;
  },
});

export const addDocument = mutation({
  args: { token: v.string(), folderId: v.optional(v.id("folders")), name: v.string(), storageId: v.id("_storage"), size: v.number(), mime: v.string() },
  handler: async (ctx, a) => {
    const me = await requireUser(ctx, a.token, ["admin", "teacher"]);
    if (a.folderId && !(await ctx.db.get(a.folderId))) return fail("That folder no longer exists.");
    const name = a.name.trim().slice(0, 120);
    if (!name) return fail("The file needs a name.");
    return await ctx.db.insert("documents", { folderId: a.folderId, name, fileId: a.storageId, size: a.size, mime: a.mime, addedBy: me._id, createdAt: Date.now() });
  },
});

export const deleteDocument = mutation({
  args: { token: v.string(), documentId: v.id("documents") },
  handler: async (ctx, { token, documentId }) => {
    const me = await requireUser(ctx, token, ["admin", "teacher"]);
    const d = await ctx.db.get(documentId);
    if (!d) return null;
    if (me.role !== "admin" && d.addedBy !== me._id) return fail("You can only delete files you added.");
    await ctx.storage.delete(d.fileId);
    await ctx.db.delete(documentId);
    return null;
  },
});
