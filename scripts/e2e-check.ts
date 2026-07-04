// End-to-end check against a running local Convex deployment:
// wipes nothing itself — run `npx convex run dev:wipe` first if you want a clean slate.
// Imports samples/natwest-9months.csv, then exercises every analytics query.
//
// Run: npx tsx scripts/e2e-check.ts

import { readFileSync } from "fs";
import { ConvexHttpClient } from "convex/browser";
import { api } from "../convex/_generated/api";
import { parseStatementCsv } from "../lib/csv";

const client = new ConvexHttpClient(process.env.CONVEX_URL ?? "http://127.0.0.1:3210");

async function main() {
  await client.mutation(api.seed.ensure, {});

  const parsed = parseStatementCsv(readFileSync("samples/natwest-9months.csv", "utf8"));
  console.log(`parsed ${parsed.rows.length} rows, ${parsed.skippedLines} skipped, ${parsed.dateFrom} → ${parsed.dateTo}`);

  const importId = await client.mutation(api.imports.begin, { filename: "natwest-9months.csv" });
  let inserted = 0;
  let skipped = 0;
  for (let i = 0; i < parsed.rows.length; i += 250) {
    const res = await client.mutation(api.imports.appendRows, {
      importId,
      rows: parsed.rows.slice(i, i + 250),
    });
    inserted += res.inserted;
    skipped += res.skipped;
  }
  await client.mutation(api.imports.finalize, { importId, dateFrom: parsed.dateFrom, dateTo: parsed.dateTo });
  console.log(`imported: ${inserted} inserted, ${skipped} duplicates skipped`);

  const stats = await client.query(api.transactions.stats, {});
  console.log("stats:", stats);

  console.log("\n—— overview ——");
  const overview = await client.query(api.analytics.overview, {});
  console.log("totals:", {
    income: Math.round(overview.totals.income),
    out: Math.round(overview.totals.out),
    net: Math.round(overview.totals.net),
    savings: Math.round(overview.totals.savings),
    savingsRate: (overview.totals.savingsRate * 100).toFixed(1) + "%",
  });
  for (const m of overview.months) {
    console.log(
      `  ${m.month}  in ${Math.round(m.income).toString().padStart(5)}  out ${Math.round(m.out).toString().padStart(5)}  net ${Math.round(m.net).toString().padStart(6)}  saved ${Math.round(m.savings)}`,
    );
  }

  console.log("\n—— month 2026-02 (the bad one) ——");
  const feb = await client.query(api.analytics.month, { month: "2026-02" });
  console.log(`in ${Math.round(feb.income)} out ${Math.round(feb.out)} net ${Math.round(feb.net)}`);
  console.log("top cats:", feb.cats.slice(0, 3).map((c) => `${c.name} £${Math.round(c.value)}`).join(", "));
  console.log("observations:");
  for (const o of feb.observations) console.log("  •", o);

  console.log("\n—— month 2026-05 (single-day concentration) ——");
  const may = await client.query(api.analytics.month, { month: "2026-05" });
  for (const o of may.observations) console.log("  •", o);

  console.log("\n—— alerts (today = 2026-07-04) ——");
  const alerts = await client.query(api.analytics.alerts, { today: "2026-07-04" });
  for (const d of alerts.dependency) {
    console.log(
      `  ${d.label}: missing in ${d.redMonthsMissing}/${d.redMonthsTotal} red months (${d.monthsMissing}/${d.monthsChecked} overall)`,
    );
  }
  const p = alerts.projection;
  if (p) {
    console.log(
      `  projection ${p.month}: inSoFar ${Math.round(p.inSoFar)}, outSoFar ${Math.round(p.outSoFar)}, fixedRemaining ${Math.round(p.fixedRemaining)}, pending ${Math.round(p.pendingIncome)} (${p.pendingSources.join("; ")})`,
    );
    console.log(
      `  projectedNet if credits land: ${Math.round(p.projectedNet)} · if not: ${Math.round(p.projectedNetWithoutPending)}`,
    );
  } else {
    console.log("  no projection (no current-month data)");
  }
  console.log("  matrix (latest 3):");
  for (const row of alerts.matrix.slice(0, 3)) {
    console.log(
      `    ${row.month} net ${Math.round(row.net)}: ${row.entries.map((e) => `${e.label}=${e.status}${e.day !== null ? `(d${e.day})` : ""}`).join("  ")}`,
    );
  }

  console.log("\n—— recurring ——");
  const recurring = await client.query(api.analytics.recurring, {});
  for (const r of recurring) {
    const changes = r.priceChanges.map((c) => `${c.fromMonth}→${c.toMonth} £${c.from}→£${c.to}`).join(", ");
    console.log(
      `  ${r.merchantKey.padEnd(24)} £${r.typicalAmount.toFixed(2).padStart(8)}/mo  ${r.monthsSeen}mo  [${r.categoryName ?? "UNKNOWN"}]${r.unknown ? " ⚑unreviewed" : ""}${changes ? "  changes: " + changes : ""}`,
    );
  }
}

void main();
