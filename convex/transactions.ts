import { mutation, query } from "./_generated/server";
import { v } from "convex/values";
import { paginationOptsValidator } from "convex/server";

export const reviewQueue = query({
  args: { paginationOpts: paginationOptsValidator },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("transactions")
      .withIndex("by_category", (q) => q.eq("categoryId", undefined))
      .order("desc")
      .paginate(args.paginationOpts);
  },
});

export const reviewQueueCount = query({
  args: {},
  returns: v.number(),
  handler: async (ctx) => {
    const uncategorised = await ctx.db
      .query("transactions")
      .withIndex("by_category", (q) => q.eq("categoryId", undefined))
      .collect();
    return uncategorised.length;
  },
});

export const listAll = query({
  args: { paginationOpts: paginationOptsValidator },
  handler: async (ctx, args) => {
    const page = await ctx.db
      .query("transactions")
      .withIndex("by_date")
      .order("desc")
      .paginate(args.paginationOpts);
    const categoryNames = new Map<string, string>();
    const enriched = [];
    for (const tx of page.page) {
      let categoryName: string | null = null;
      if (tx.categoryId !== undefined) {
        const key = tx.categoryId as string;
        if (!categoryNames.has(key)) {
          const cat = await ctx.db.get(tx.categoryId);
          categoryNames.set(key, cat?.name ?? "(deleted)");
        }
        categoryName = categoryNames.get(key) ?? null;
      }
      enriched.push({ ...tx, categoryName });
    }
    return { ...page, page: enriched };
  },
});

export const stats = query({
  args: {},
  returns: v.object({
    total: v.number(),
    categorised: v.number(),
    uncategorised: v.number(),
  }),
  handler: async (ctx) => {
    const all = await ctx.db.query("transactions").collect();
    const uncategorised = all.filter((t) => t.categoryId === undefined).length;
    return { total: all.length, categorised: all.length - uncategorised, uncategorised };
  },
});

export const assignCategory = mutation({
  args: { transactionId: v.id("transactions"), categoryId: v.id("categories") },
  returns: v.null(),
  handler: async (ctx, args) => {
    const tx = await ctx.db.get(args.transactionId);
    if (!tx) throw new Error("Transaction not found");
    const cat = await ctx.db.get(args.categoryId);
    if (!cat) throw new Error("Category not found");
    await ctx.db.patch(args.transactionId, { categoryId: args.categoryId });
    return null;
  },
});
