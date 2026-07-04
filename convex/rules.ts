import { mutation, query } from "./_generated/server";
import { v } from "convex/values";
import { getUncategorised, matchCategory } from "./lib/matching";

export const list = query({
  args: {},
  returns: v.array(
    v.object({
      _id: v.id("rules"),
      _creationTime: v.number(),
      pattern: v.string(),
      categoryId: v.id("categories"),
      categoryName: v.string(),
      priority: v.number(),
    }),
  ),
  handler: async (ctx) => {
    const rules = await ctx.db.query("rules").collect();
    const out = [];
    for (const rule of rules) {
      const cat = await ctx.db.get(rule.categoryId);
      out.push({
        _id: rule._id,
        _creationTime: rule._creationTime,
        pattern: rule.pattern,
        categoryId: rule.categoryId,
        categoryName: cat?.name ?? "(deleted)",
        priority: rule.priority,
      });
    }
    return out.sort((a, b) => b.priority - a.priority || a.pattern.localeCompare(b.pattern));
  },
});

// Creates a rule and applies it retroactively — to uncategorised transactions
// only, so manual categorisations are never overwritten by a new rule.
export const create = mutation({
  args: {
    pattern: v.string(),
    categoryId: v.id("categories"),
    priority: v.number(),
  },
  returns: v.object({ ruleId: v.id("rules"), retroactivelyApplied: v.number() }),
  handler: async (ctx, args) => {
    const pattern = args.pattern.trim().toUpperCase();
    if (pattern.length < 2) throw new Error("Pattern must be at least 2 characters");
    const cat = await ctx.db.get(args.categoryId);
    if (!cat) throw new Error("Category not found");

    const ruleId = await ctx.db.insert("rules", {
      pattern,
      categoryId: args.categoryId,
      priority: args.priority,
    });

    let retroactivelyApplied = 0;
    const uncategorised = await getUncategorised(ctx);
    for (const tx of uncategorised) {
      if (tx.description.toUpperCase().includes(pattern)) {
        await ctx.db.patch(tx._id, { categoryId: args.categoryId });
        retroactivelyApplied += 1;
      }
    }
    return { ruleId, retroactivelyApplied };
  },
});

export const remove = mutation({
  args: { ruleId: v.id("rules") },
  returns: v.null(),
  handler: async (ctx, args) => {
    await ctx.db.delete(args.ruleId);
    return null;
  },
});

// Re-runs the full rule set against everything still uncategorised.
export const applyAll = mutation({
  args: {},
  returns: v.object({ applied: v.number(), remaining: v.number() }),
  handler: async (ctx) => {
    const rules = await ctx.db.query("rules").collect();
    const sorted = rules
      .map((r) => ({ pattern: r.pattern.toUpperCase(), categoryId: r.categoryId, priority: r.priority }))
      .sort((a, b) => b.priority - a.priority);

    const uncategorised = await getUncategorised(ctx);
    let applied = 0;
    for (const tx of uncategorised) {
      const categoryId = matchCategory(tx.description, sorted);
      if (categoryId !== null) {
        await ctx.db.patch(tx._id, { categoryId });
        applied += 1;
      }
    }
    return { applied, remaining: uncategorised.length - applied };
  },
});
