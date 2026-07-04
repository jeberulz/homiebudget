import { mutation, query } from "./_generated/server";
import { v } from "convex/values";

export const list = query({
  args: {},
  returns: v.array(
    v.object({
      _id: v.id("incomeSources"),
      _creationTime: v.number(),
      matchPattern: v.string(),
      label: v.string(),
      expectedAmount: v.number(),
      expectedDayOfMonth: v.number(),
    }),
  ),
  handler: async (ctx) => {
    const sources = await ctx.db.query("incomeSources").collect();
    return sources.sort((a, b) => b.expectedAmount - a.expectedAmount);
  },
});

export const create = mutation({
  args: {
    matchPattern: v.string(),
    label: v.string(),
    expectedAmount: v.number(),
    expectedDayOfMonth: v.number(),
  },
  returns: v.id("incomeSources"),
  handler: async (ctx, args) => {
    const matchPattern = args.matchPattern.trim().toUpperCase();
    const label = args.label.trim();
    if (matchPattern.length < 2) throw new Error("Match pattern must be at least 2 characters");
    if (label.length === 0) throw new Error("Label is required");
    if (args.expectedAmount <= 0) throw new Error("Expected amount must be positive");
    if (args.expectedDayOfMonth < 1 || args.expectedDayOfMonth > 31) {
      throw new Error("Expected day must be between 1 and 31");
    }
    return await ctx.db.insert("incomeSources", {
      matchPattern,
      label,
      expectedAmount: args.expectedAmount,
      expectedDayOfMonth: args.expectedDayOfMonth,
    });
  },
});

export const remove = mutation({
  args: { sourceId: v.id("incomeSources") },
  returns: v.null(),
  handler: async (ctx, args) => {
    await ctx.db.delete(args.sourceId);
    return null;
  },
});
