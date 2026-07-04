import { mutation } from "./_generated/server";
import { v } from "convex/values";
import { Id } from "./_generated/dataModel";

// Categories and rules reconstructed from the prototype's cat() logic /
// statement data. isFixed mirrors the prototype's fixed badges.
const SEED_CATEGORIES: { name: string; isFixed: boolean }[] = [
  { name: "Mortgages", isFixed: true },
  { name: "Transfers to savings acct", isFixed: false },
  { name: "Car finance", isFixed: true },
  { name: "Groceries", isFixed: false },
  { name: "Council tax", isFixed: true },
  { name: "Energy & water", isFixed: true },
  { name: "Personal payments", isFixed: false },
  { name: "Subscriptions & bills", isFixed: false },
  { name: "Fuel", isFixed: false },
  { name: "Other shopping", isFixed: false },
  { name: "Investing", isFixed: false },
  { name: "Cleaning", isFixed: false },
  { name: "Health & pharmacy", isFixed: false },
  { name: "Eating out", isFixed: false },
  { name: "Parking", isFixed: false },
  { name: "Bank charges", isFixed: false },
  { name: "Income", isFixed: false },
];

// priority: fuel forecourts (90) must beat grocery brands (50);
// specific merchants (70) beat broad patterns (50).
const SEED_RULES: { pattern: string; category: string; priority: number }[] = [
  // Mortgages
  { pattern: "SANTANDER MORTGAGE", category: "Mortgages", priority: 100 },
  { pattern: "ACCORD MORTGAGES", category: "Mortgages", priority: 100 },
  { pattern: "LEEDS BUILDING SOC", category: "Mortgages", priority: 100 },
  // Savings + investing
  { pattern: "TO A/C 77540166", category: "Transfers to savings acct", priority: 100 },
  { pattern: "NATWEST INVEST", category: "Investing", priority: 90 },
  // Car
  { pattern: "LAND ROVER FS", category: "Car finance", priority: 100 },
  // Fuel — must outrank grocery brands
  { pattern: "TESCO PFS", category: "Fuel", priority: 90 },
  { pattern: "ASDA PETROL", category: "Fuel", priority: 90 },
  { pattern: "MFG ", category: "Fuel", priority: 90 },
  // Groceries
  { pattern: "TESCO", category: "Groceries", priority: 50 },
  { pattern: "ALDI", category: "Groceries", priority: 50 },
  { pattern: "CO-OP", category: "Groceries", priority: 50 },
  { pattern: "LIDL", category: "Groceries", priority: 50 },
  { pattern: "ASDA", category: "Groceries", priority: 50 },
  { pattern: "SAINSBURY", category: "Groceries", priority: 50 },
  { pattern: "MORRISONS", category: "Groceries", priority: 50 },
  { pattern: "MOTHERLAND", category: "Groceries", priority: 50 },
  // Bills
  { pattern: "CITY OF SALFORD", category: "Council tax", priority: 100 },
  { pattern: "OCTOPUS ENERGY", category: "Energy & water", priority: 100 },
  { pattern: "UNITED UTILITIES", category: "Energy & water", priority: 100 },
  { pattern: "PLANMYSERVICE", category: "Subscriptions & bills", priority: 70 },
  { pattern: "VIRGIN MEDIA", category: "Subscriptions & bills", priority: 70 },
  { pattern: "O2", category: "Subscriptions & bills", priority: 30 },
  { pattern: "NETFLIX", category: "Subscriptions & bills", priority: 70 },
  { pattern: "D&G", category: "Subscriptions & bills", priority: 70 },
  { pattern: "DOMESTIC & GENERAL", category: "Subscriptions & bills", priority: 70 },
  { pattern: "CURRYS", category: "Subscriptions & bills", priority: 70 },
  { pattern: "HUEL", category: "Subscriptions & bills", priority: 70 },
  // People
  { pattern: "VICTORIA BANJO", category: "Personal payments", priority: 80 },
  { pattern: "TAMMY OLUYORI", category: "Personal payments", priority: 80 },
  // Everyday
  { pattern: "QUALITY CLEAN", category: "Cleaning", priority: 70 },
  { pattern: "BOOTS", category: "Health & pharmacy", priority: 60 },
  { pattern: "SAVERS", category: "Health & pharmacy", priority: 60 },
  { pattern: "GREGGS", category: "Eating out", priority: 60 },
  { pattern: "WOK2GO", category: "Eating out", priority: 60 },
  { pattern: "BOOST JUICE", category: "Eating out", priority: 60 },
  { pattern: "POUNDLAND", category: "Other shopping", priority: 50 },
  { pattern: "B&M", category: "Other shopping", priority: 50 },
  { pattern: "PARKING", category: "Parking", priority: 60 },
  { pattern: "RINGGO", category: "Parking", priority: 60 },
  { pattern: "NCP", category: "Parking", priority: 60 },
  { pattern: "ACCOUNT FEE", category: "Bank charges", priority: 80 },
  // Known credits
  { pattern: "ISEGHOHI J", category: "Income", priority: 80 },
  { pattern: "KOMAL K", category: "Income", priority: 80 },
  { pattern: "OLUYORI TI", category: "Income", priority: 80 },
];

// The household's known income sources — expected amounts and landing days
// from the statement history. Editable in the Alerts tab.
const SEED_INCOME_SOURCES: {
  matchPattern: string;
  label: string;
  expectedAmount: number;
  expectedDayOfMonth: number;
}[] = [
  { matchPattern: "ISEGHOHI J", label: "J salary", expectedAmount: 2600, expectedDayOfMonth: 28 },
  { matchPattern: "KOMAL K", label: "Komal K (rental/other)", expectedAmount: 1350, expectedDayOfMonth: 28 },
  { matchPattern: "OLUYORI TI", label: "T salary", expectedAmount: 1200, expectedDayOfMonth: 28 },
];

// Idempotent: each section seeds only when its table is empty. Called on app load.
export const ensure = mutation({
  args: {},
  returns: v.object({
    seededCategories: v.number(),
    seededRules: v.number(),
    seededIncomeSources: v.number(),
  }),
  handler: async (ctx) => {
    let seededIncomeSources = 0;
    const existingSource = await ctx.db.query("incomeSources").first();
    if (existingSource === null) {
      for (const source of SEED_INCOME_SOURCES) {
        await ctx.db.insert("incomeSources", source);
        seededIncomeSources += 1;
      }
    }

    const existingCategory = await ctx.db.query("categories").first();
    if (existingCategory !== null) {
      return { seededCategories: 0, seededRules: 0, seededIncomeSources };
    }

    const idsByName = new Map<string, Id<"categories">>();
    for (const cat of SEED_CATEGORIES) {
      const id = await ctx.db.insert("categories", cat);
      idsByName.set(cat.name, id);
    }

    let seededRules = 0;
    for (const rule of SEED_RULES) {
      const categoryId = idsByName.get(rule.category);
      if (categoryId === undefined) continue;
      await ctx.db.insert("rules", {
        pattern: rule.pattern,
        categoryId,
        priority: rule.priority,
      });
      seededRules += 1;
    }

    return { seededCategories: idsByName.size, seededRules, seededIncomeSources };
  },
});
