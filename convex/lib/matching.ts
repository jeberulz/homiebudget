import { QueryCtx, MutationCtx } from "../_generated/server";
import { Doc, Id } from "../_generated/dataModel";

export type LoadedRule = { pattern: string; categoryId: Id<"categories">; priority: number };

export async function loadRulesSorted(ctx: QueryCtx | MutationCtx): Promise<LoadedRule[]> {
  const rules = await ctx.db.query("rules").collect();
  return rules
    .map((r) => ({ pattern: r.pattern.toUpperCase(), categoryId: r.categoryId, priority: r.priority }))
    .sort((a, b) => b.priority - a.priority);
}

export function matchCategory(description: string, rules: LoadedRule[]): Id<"categories"> | null {
  const upper = description.toUpperCase();
  for (const rule of rules) {
    if (upper.includes(rule.pattern)) return rule.categoryId;
  }
  return null;
}

export async function getUncategorised(ctx: QueryCtx | MutationCtx): Promise<Doc<"transactions">[]> {
  return await ctx.db
    .query("transactions")
    .withIndex("by_category", (q) => q.eq("categoryId", undefined))
    .collect();
}
