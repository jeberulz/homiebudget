import { QueryCtx, MutationCtx } from "../_generated/server";

// Categories whose outflows count as savings, not spend, in the savings rate.
export const SAVINGS_CATEGORY_NAMES = ["Transfers to savings acct", "Investing"];

export type CategoryMaps = {
  nameById: Map<string, string>;
  savingsIds: Set<string>;
  fixedIds: Set<string>;
};

export async function loadCategoryMaps(ctx: QueryCtx | MutationCtx): Promise<CategoryMaps> {
  const cats = await ctx.db.query("categories").collect();
  const nameById = new Map<string, string>();
  const savingsIds = new Set<string>();
  const fixedIds = new Set<string>();
  for (const cat of cats) {
    const id = cat._id as string;
    nameById.set(id, cat.name);
    if (SAVINGS_CATEGORY_NAMES.includes(cat.name)) savingsIds.add(id);
    if (cat.isFixed) fixedIds.add(id);
  }
  return { nameById, savingsIds, fixedIds };
}

// Merchant grouping key for the recurring detector: strips reference numbers,
// dates and terminal noise so "TESCO STORES 6512 , SALFORD" and
// "TESCO STORES 3391 , MANCHESTER" collapse to the same merchant.
export function normaliseMerchant(description: string): string {
  return description
    .toUpperCase()
    .replace(/\b\d{2}[A-Z]{3}\d{2}\b/g, " ")
    .replace(/\bVIA MOBILE\b|\bCONTACTLESS\b/g, " ")
    .replace(/[0-9]/g, " ")
    .replace(/[^A-Z&/ ]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .split(" ")
    .slice(0, 3)
    .join(" ");
}

export function median(nums: number[]): number {
  if (nums.length === 0) return 0;
  const sorted = [...nums].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  const lower = sorted[mid - 1];
  const upper = sorted[mid];
  if (sorted.length % 2 === 0 && lower !== undefined && upper !== undefined) {
    return (lower + upper) / 2;
  }
  return upper ?? 0;
}

// Deterministic GBP formatter — avoids relying on ICU in the Convex runtime.
export function fmtGbp(n: number): string {
  const rounded = Math.round(Math.abs(n));
  return "£" + rounded.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}

export function dayOfMonth(isoDate: string): number {
  return Number(isoDate.slice(8, 10));
}
