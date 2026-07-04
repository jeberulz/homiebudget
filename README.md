# Household Ledger

Personal finance app for UK households with multiple mortgages and multiple income sources.
Analyses NatWest CSV statement exports. Dark only, single household, no auth in v1.

## Status: features 1 & 2 shipped

- **Statement import** — CSV upload with drag-and-drop, NatWest format (`Date, Type, Description, Value, …`),
  robust to quoted commas and leading apostrophes. Idempotent re-uploads: dedupe on
  (date, description, amount, occurrence-in-file), so genuine same-day duplicate payments survive
  but re-importing a statement is a no-op. Import summary shows rows parsed, duplicates skipped,
  unparseable lines and date range.
- **Category rules engine** — substring rules (case-insensitive) with priority; `TESCO PFS` (90)
  beats `TESCO` (50) so fuel and groceries separate correctly. Seeded with the full rule set from
  the prototype. Uncategorised transactions land in a review queue; assigning a category offers to
  save a rule (with a cleaned pattern suggestion); new rules apply retroactively to uncategorised
  transactions only — manual assignments are never overwritten.

Not yet built (in order): overview page, monthly drill-down, credit dependency alerts,
recurring payment detector.

## Stack

Next.js 14 (App Router, TypeScript) · Convex · Recharts (for the upcoming charts) · Vercel target.

## Run it

```bash
npm install
npx convex dev        # terminal 1 — creates .env.local on first run
npm run dev           # terminal 2
```

Open http://localhost:3000. Categories and rules are seeded automatically on first load.

`samples/natwest-sample.csv` is a synthetic statement in NatWest export format for trying the
import flow (includes a duplicate same-day pair, a junk line, and two merchants with no rule
so the review queue has something in it).

## Structure

- `convex/schema.ts` — transactions, categories, rules, imports, incomeSources (reserved for feature 5)
- `convex/imports.ts` — begin / appendRows (batched, dedupes, applies rules) / finalize / list
- `convex/rules.ts` — list / create (retroactive) / remove / applyAll
- `convex/transactions.ts` — review queue (paginated), listAll, assignCategory, stats
- `convex/seed.ts` — idempotent category + rule seed from the prototype
- `lib/csv.ts` — NatWest CSV parser + rule-pattern suggester
- `lib/theme.ts` — design tokens from the prototype (do not change)
- `components/` — Import, Review queue, Transactions, Rules tabs
