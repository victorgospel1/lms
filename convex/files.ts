import { v } from "convex/values";
import { mutation } from "./_generated/server";
import { requireUser } from "./lib";

export const generateUploadUrl = mutation({
  args: { token: v.string() },
  handler: async (ctx, { token }) => {
    await requireUser(ctx, token, ["admin", "teacher", "student", "parent"]);
    return await ctx.storage.generateUploadUrl();
  },
});
