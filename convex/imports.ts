import { mutation, query } from "./_generated/server";
import { v } from "convex/values";
import { loadRulesSorted, matchCategory } from "./lib/matching";

const rowValidator = v.object({
  date: v.string(), // YYYY-MM-DD, validated client-side at parse time
  description: v.string(),
  amount: v.number(),
  type: v.optional(v.string()),
});

export const begin = mutation({
  args: { filename: v.string() },
  returns: v.id("imports"),
  handler: async (ctx, args) => {
    return await ctx.db.insert("imports", {
      filename: args.filename,
      dateFrom: "",
      dateTo: "",
      txCount: 0,
      skippedDuplicates: 0,
      status: "pending",
      createdAt: Date.now(),
    });
  },
});

// Rows are sent in batches. Dedupe key is date|description|amount|n where n is
// the occurrence index of that (date, description, amount) triple within the
// file — so re-uploading a statement is a no-op, but two genuine identical
// payments on the same day both survive. The client computes n; we trust it
// only as far as checking the key against the index.
export const appendRows = mutation({
  args: {
    importId: v.id("imports"),
    rows: v.array(
      v.object({
        date: v.string(),
        description: v.string(),
        amount: v.number(),
        type: v.optional(v.string()),
        occurrence: v.number(),
      }),
    ),
  },
  returns: v.object({ inserted: v.number(), skipped: v.number() }),
  handler: async (ctx, args) => {
    const imp = await ctx.db.get(args.importId);
    if (!imp) throw new Error("Import not found");
    if (imp.status !== "pending") throw new Error("Import already finalised");

    const rules = await loadRulesSorted(ctx);
    let inserted = 0;
    let skipped = 0;

    for (const row of args.rows) {
      const dedupeKey = `${row.date}|${row.description}|${row.amount}|${row.occurrence}`;
      const existing = await ctx.db
        .query("transactions")
        .withIndex("by_dedupeKey", (q) => q.eq("dedupeKey", dedupeKey))
        .first();
      if (existing !== null) {
        skipped += 1;
        continue;
      }
      const categoryId = matchCategory(row.description, rules);
      await ctx.db.insert("transactions", {
        date: row.date,
        month: row.date.slice(0, 7),
        description: row.description,
        amount: row.amount,
        type: row.type,
        categoryId: categoryId ?? undefined,
        importId: args.importId,
        dedupeKey,
      });
      inserted += 1;
    }

    await ctx.db.patch(args.importId, {
      txCount: imp.txCount + inserted,
      skippedDuplicates: imp.skippedDuplicates + skipped,
    });
    return { inserted, skipped };
  },
});

export const finalize = mutation({
  args: {
    importId: v.id("imports"),
    dateFrom: v.string(),
    dateTo: v.string(),
  },
  returns: v.object({
    txCount: v.number(),
    skippedDuplicates: v.number(),
    dateFrom: v.string(),
    dateTo: v.string(),
  }),
  handler: async (ctx, args) => {
    const imp = await ctx.db.get(args.importId);
    if (!imp) throw new Error("Import not found");
    await ctx.db.patch(args.importId, {
      status: "complete",
      dateFrom: args.dateFrom,
      dateTo: args.dateTo,
    });
    return {
      txCount: imp.txCount,
      skippedDuplicates: imp.skippedDuplicates,
      dateFrom: args.dateFrom,
      dateTo: args.dateTo,
    };
  },
});

export const list = query({
  args: {},
  returns: v.array(
    v.object({
      _id: v.id("imports"),
      _creationTime: v.number(),
      filename: v.string(),
      dateFrom: v.string(),
      dateTo: v.string(),
      txCount: v.number(),
      skippedDuplicates: v.number(),
      status: v.union(v.literal("pending"), v.literal("complete")),
      createdAt: v.number(),
    }),
  ),
  handler: async (ctx) => {
    return await ctx.db.query("imports").withIndex("by_createdAt").order("desc").take(50);
  },
});
