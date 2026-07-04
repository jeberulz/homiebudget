import { internalMutation } from "./_generated/server";
import { v } from "convex/values";

// Dev utility: wipe all data. Internal only — not callable from clients.
// Run with: npx convex run dev:wipe
export const wipe = internalMutation({
  args: {},
  returns: v.null(),
  handler: async (ctx) => {
    for (const table of ["transactions", "imports", "rules", "categories", "incomeSources"] as const) {
      const docs = await ctx.db.query(table).collect();
      for (const doc of docs) {
        await ctx.db.delete(doc._id);
      }
    }
    return null;
  },
});
