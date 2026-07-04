# Household Ledger

Personal finance app for UK households with multiple mortgages and multiple income sources.
Analyses NatWest CSV statement exports. Dark only, single household, no auth in v1.

## Status: all six v1 features shipped

1. **Statement import** — CSV upload with drag-and-drop, NatWest format (`Date, Type, Description, Value, …`),
   robust to quoted commas and leading apostrophes. Idempotent re-uploads: dedupe on
   (date, description, amount, occurrence-in-file), so genuine same-day duplicate payments survive
   but re-importing a statement is a no-op. Import summary shows rows parsed, duplicates skipped,
   unparseable lines and date range.
2. **Category rules engine** — substring rules (case-insensitive) with priority; `TESCO PFS` (90)
   beats `TESCO` (50) so fuel and groceries separate correctly. Seeded with the full rule set from
   the prototype. Uncategorised transactions land in a review queue; assigning a category offers to
   save a rule (with a cleaned pattern suggestion); new rules apply retroactively to uncategorised
   transactions only — manual assignments are never overwritten.
3. **Overview** — KPIs (total in/out, net, moved to savings, savings rate) and the monthly
   cashflow chart (income bars, spend bars, net line). Transfers to savings and investing count as
   savings, not spend, in the savings rate.
4. **Monthly drill-down** — month picker, in/out/net, category bars, six biggest outgoings, all
   credits, and auto-generated observations from three detectors: missing/late expected income,
   single-day outflow concentration (>50% of the month's spend), and savings sent before the
   month's largest credit landed.
5. **Credit dependency alerts** — user-defined income sources (pattern, expected amount, expected
   day); month-by-month landed/late/missing matrix; dependency stats ("4 of your last 5 red months
   happened when the £1,350 credit was absent"); current-month projection from fixed outgoings
   already known, shown both with and without pending credits.
6. **Recurring payment detector** — merchants repeating monthly within ±10% of a typical amount
   (with a stability gate so groceries/fuel don't false-positive); flags month-over-month price
   changes and never-categorised payments ("do you know what this is?").

## Stack

Next.js 14 (App Router, TypeScript) · Convex · Recharts (for the upcoming charts) · Vercel target.

## Run it

```bash
npm install
npx convex dev        # terminal 1 — creates .env.local on first run
npm run dev           # terminal 2
```

Open http://localhost:3000. Categories and rules are seeded automatically on first load.

Sample data:

- `samples/natwest-sample.csv` — small fixture (duplicate same-day pair, junk line, two rule-less
  merchants for the review queue)
- `samples/natwest-9months.csv` — full 9-month statement shaped on the real data the prototype was
  built from (regenerate with `npx tsx scripts/generate-statement.ts`)
- `npx tsx scripts/e2e-check.ts` — imports the 9-month fixture into the local deployment and
  exercises every analytics query (`npx convex run dev:wipe` first for a clean slate)

## Structure

- `convex/schema.ts` — transactions, categories, rules, imports, incomeSources
- `convex/imports.ts` — begin / appendRows (batched, dedupes, applies rules) / finalize / list
- `convex/rules.ts` — list / create (retroactive) / remove / applyAll
- `convex/transactions.ts` — review queue (paginated), listAll, assignCategory, stats
- `convex/analytics.ts` — overview, monthly drill-down + observation detectors, alerts, recurring
- `convex/incomeSources.ts` — expected-income CRUD for the dependency alerts
- `convex/seed.ts` — idempotent seed: categories, rules, income sources
- `lib/csv.ts` — NatWest CSV parser + rule-pattern suggester
- `lib/theme.ts` — design tokens from the prototype (do not change)
- `components/` — Overview, Monthly, Alerts, Recurring, Import, Review queue, Transactions, Rules
