import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
  transactions: defineTable({
    date: v.string(), // ISO YYYY-MM-DD
    month: v.string(), // YYYY-MM, denormalised for monthly queries
    description: v.string(),
    amount: v.number(), // negative = money out
    type: v.optional(v.string()), // bank tx type: POS, D/D, BAC, TFR...
    categoryId: v.optional(v.id("categories")),
    importId: v.id("imports"),
    // date|description|amount|occurrenceIndexWithinFile — makes re-uploads
    // idempotent without dropping legitimate same-day duplicate payments
    dedupeKey: v.string(),
  })
    .index("by_dedupeKey", ["dedupeKey"])
    .index("by_month", ["month"])
    .index("by_category", ["categoryId"])
    .index("by_date", ["date"]),

  categories: defineTable({
    name: v.string(),
    isFixed: v.boolean(),
  }).index("by_name", ["name"]),

  rules: defineTable({
    pattern: v.string(), // substring match on description, case-insensitive
    categoryId: v.id("categories"),
    priority: v.number(), // higher wins (fuel "TESCO PFS" must beat groceries "TESCO")
  }).index("by_priority", ["priority"]),

  imports: defineTable({
    filename: v.string(),
    dateFrom: v.string(),
    dateTo: v.string(),
    txCount: v.number(),
    skippedDuplicates: v.number(),
    status: v.union(v.literal("pending"), v.literal("complete")),
    createdAt: v.number(),
  }).index("by_createdAt", ["createdAt"]),

  // Feature 5 (credit dependency alerts) — table reserved per data model, no functions yet
  incomeSources: defineTable({
    matchPattern: v.string(),
    label: v.string(),
    expectedAmount: v.number(),
    expectedDayOfMonth: v.number(),
  }),
});
