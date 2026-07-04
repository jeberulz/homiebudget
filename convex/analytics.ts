import { query } from "./_generated/server";
import { v } from "convex/values";
import {
  loadCategoryMaps,
  normaliseMerchant,
  median,
  fmtGbp,
  dayOfMonth,
} from "./lib/finance";

// ————————————————————————————————— Feature 3: overview —————————————————————————————————

export const overview = query({
  args: {},
  returns: v.object({
    months: v.array(
      v.object({
        month: v.string(),
        income: v.number(),
        out: v.number(), // all outflows, incl. savings transfers (matches prototype chart)
        net: v.number(),
        savings: v.number(), // outflows to savings categories
      }),
    ),
    totals: v.object({
      income: v.number(),
      out: v.number(),
      net: v.number(),
      savings: v.number(),
      savingsRate: v.number(), // savings / income — transfers+investing are savings, not spend
    }),
  }),
  handler: async (ctx) => {
    const txs = await ctx.db.query("transactions").collect();
    const { savingsIds } = await loadCategoryMaps(ctx);

    const byMonth = new Map<string, { income: number; out: number; savings: number }>();
    for (const tx of txs) {
      let entry = byMonth.get(tx.month);
      if (!entry) {
        entry = { income: 0, out: 0, savings: 0 };
        byMonth.set(tx.month, entry);
      }
      if (tx.amount > 0) {
        entry.income += tx.amount;
      } else {
        entry.out += -tx.amount;
        if (tx.categoryId !== undefined && savingsIds.has(tx.categoryId as string)) {
          entry.savings += -tx.amount;
        }
      }
    }

    const months = [...byMonth.entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([month, e]) => ({
        month,
        income: e.income,
        out: e.out,
        net: e.income - e.out,
        savings: e.savings,
      }));

    const totals = months.reduce(
      (acc, m) => ({
        income: acc.income + m.income,
        out: acc.out + m.out,
        net: acc.net + m.net,
        savings: acc.savings + m.savings,
        savingsRate: 0,
      }),
      { income: 0, out: 0, net: 0, savings: 0, savingsRate: 0 },
    );
    totals.savingsRate = totals.income > 0 ? totals.savings / totals.income : 0;

    return { months, totals };
  },
});

// ————————————————————————————— Feature 4: monthly drill-down —————————————————————————————

export const month = query({
  args: { month: v.string() },
  returns: v.object({
    income: v.number(),
    out: v.number(),
    net: v.number(),
    txCount: v.number(),
    cats: v.array(v.object({ name: v.string(), value: v.number() })),
    biggest: v.array(v.object({ date: v.string(), description: v.string(), value: v.number() })),
    credits: v.array(v.object({ date: v.string(), description: v.string(), value: v.number() })),
    observations: v.array(v.string()),
  }),
  handler: async (ctx, args) => {
    const txs = await ctx.db
      .query("transactions")
      .withIndex("by_month", (q) => q.eq("month", args.month))
      .collect();
    const { nameById, savingsIds } = await loadCategoryMaps(ctx);
    const sources = await ctx.db.query("incomeSources").collect();

    const outflows = txs.filter((t) => t.amount < 0);
    const creditTxs = txs.filter((t) => t.amount > 0);
    const income = creditTxs.reduce((s, t) => s + t.amount, 0);
    const out = outflows.reduce((s, t) => s + -t.amount, 0);

    const catTotals = new Map<string, number>();
    for (const tx of outflows) {
      const name =
        tx.categoryId !== undefined
          ? (nameById.get(tx.categoryId as string) ?? "Uncategorised")
          : "Uncategorised";
      catTotals.set(name, (catTotals.get(name) ?? 0) + -tx.amount);
    }
    const cats = [...catTotals.entries()]
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value);

    const biggest = [...outflows]
      .sort((a, b) => a.amount - b.amount)
      .slice(0, 6)
      .map((t) => ({ date: t.date, description: t.description, value: -t.amount }));

    const credits = [...creditTxs]
      .sort((a, b) => a.date.localeCompare(b.date) || b.amount - a.amount)
      .map((t) => ({ date: t.date, description: t.description, value: t.amount }));

    // ——— Observation detectors ———
    const observations: string[] = [];

    // 1. Missing / late expected income
    const LATE_GRACE_DAYS = 3;
    for (const source of sources) {
      const pattern = source.matchPattern.toUpperCase();
      const landed = creditTxs.filter((t) => t.description.toUpperCase().includes(pattern));
      if (landed.length === 0) {
        observations.push(
          `Expected ${fmtGbp(source.expectedAmount)} from ${source.label} (~day ${source.expectedDayOfMonth}) did not land this month.`,
        );
      } else {
        const firstDay = Math.min(...landed.map((t) => dayOfMonth(t.date)));
        if (firstDay > source.expectedDayOfMonth + LATE_GRACE_DAYS) {
          observations.push(
            `${source.label} landed on day ${firstDay} — ${firstDay - source.expectedDayOfMonth} days later than usual (~day ${source.expectedDayOfMonth}).`,
          );
        }
      }
    }

    // 2. Single-day outflow concentration (any day over 50% of the month's spend)
    if (out > 0) {
      const byDay = new Map<string, number>();
      for (const tx of outflows) {
        byDay.set(tx.date, (byDay.get(tx.date) ?? 0) + -tx.amount);
      }
      const [topDate, topSum] = [...byDay.entries()].sort((a, b) => b[1] - a[1])[0] ?? ["", 0];
      if (topSum > out * 0.5) {
        observations.push(
          `${Math.round((topSum / out) * 100)}% of the month's outgoings (${fmtGbp(topSum)}) left on ${topDate} alone.`,
        );
      }
    }

    // 3. Savings sent before the largest credit landed
    const largestCredit = creditTxs.reduce<(typeof creditTxs)[number] | null>(
      (best, t) => (best === null || t.amount > best.amount ? t : best),
      null,
    );
    if (largestCredit) {
      const earlySavings = outflows.filter(
        (t) =>
          t.categoryId !== undefined &&
          savingsIds.has(t.categoryId as string) &&
          t.date < largestCredit.date,
      );
      const earlyTotal = earlySavings.reduce((s, t) => s + -t.amount, 0);
      if (earlyTotal > 0) {
        observations.push(
          `${fmtGbp(earlyTotal)} went to savings before the month's largest credit (${fmtGbp(largestCredit.amount)} on ${largestCredit.date}) had landed.`,
        );
      }
    }

    return { income, out, net: income - out, txCount: txs.length, cats, biggest, credits, observations };
  },
});

// ———————————————————————— Feature 5: credit dependency alerts ————————————————————————

const sourceStatusValidator = v.union(v.literal("landed"), v.literal("late"), v.literal("missing"));

export const alerts = query({
  // `today` comes from the client — queries must stay deterministic.
  args: { today: v.string() },
  returns: v.object({
    matrix: v.array(
      v.object({
        month: v.string(),
        net: v.number(),
        entries: v.array(
          v.object({
            sourceId: v.id("incomeSources"),
            label: v.string(),
            status: sourceStatusValidator,
            amount: v.union(v.number(), v.null()),
            day: v.union(v.number(), v.null()),
          }),
        ),
      }),
    ),
    dependency: v.array(
      v.object({
        sourceId: v.id("incomeSources"),
        label: v.string(),
        expectedAmount: v.number(),
        redMonthsTotal: v.number(),
        redMonthsMissing: v.number(),
        monthsMissing: v.number(),
        monthsChecked: v.number(),
      }),
    ),
    projection: v.union(
      v.null(),
      v.object({
        month: v.string(),
        inSoFar: v.number(),
        outSoFar: v.number(),
        pendingIncome: v.number(),
        pendingSources: v.array(v.string()),
        fixedRemaining: v.number(),
        fixedRemainingDetail: v.array(v.object({ name: v.string(), remaining: v.number() })),
        projectedNet: v.number(), // if all pending credits land
        projectedNetWithoutPending: v.number(), // if none of them do
      }),
    ),
  }),
  handler: async (ctx, args) => {
    const txs = await ctx.db.query("transactions").collect();
    const sources = await ctx.db.query("incomeSources").collect();
    const { nameById, fixedIds } = await loadCategoryMaps(ctx);
    const LATE_GRACE_DAYS = 3;

    const currentMonth = args.today.slice(0, 7);
    const monthsAsc = [...new Set(txs.map((t) => t.month))].sort();
    // Full months = everything except the in-progress calendar month
    const fullMonths = monthsAsc.filter((m) => m !== currentMonth);

    const netByMonth = new Map<string, number>();
    for (const tx of txs) {
      netByMonth.set(tx.month, (netByMonth.get(tx.month) ?? 0) + tx.amount);
    }

    type Landing = { amount: number; day: number };
    const landings = new Map<string, Map<string, Landing>>(); // month -> sourceId -> landing
    for (const tx of txs) {
      if (tx.amount <= 0) continue;
      const upper = tx.description.toUpperCase();
      for (const source of sources) {
        if (!upper.includes(source.matchPattern.toUpperCase())) continue;
        let perMonth = landings.get(tx.month);
        if (!perMonth) {
          perMonth = new Map();
          landings.set(tx.month, perMonth);
        }
        const key = source._id as string;
        const existing = perMonth.get(key);
        const day = dayOfMonth(tx.date);
        if (!existing || day < existing.day) {
          perMonth.set(key, { amount: tx.amount, day });
        }
      }
    }

    const matrix = [...fullMonths].reverse().map((m) => ({
      month: m,
      net: netByMonth.get(m) ?? 0,
      entries: sources.map((source) => {
        const landing = landings.get(m)?.get(source._id as string);
        if (!landing) {
          return { sourceId: source._id, label: source.label, status: "missing" as const, amount: null, day: null };
        }
        const status =
          landing.day > source.expectedDayOfMonth + LATE_GRACE_DAYS ? ("late" as const) : ("landed" as const);
        return { sourceId: source._id, label: source.label, status, amount: landing.amount, day: landing.day };
      }),
    }));

    const redMonths = fullMonths.filter((m) => (netByMonth.get(m) ?? 0) < 0);
    const dependency = sources.map((source) => {
      const key = source._id as string;
      const missingIn = (months: string[]) => months.filter((m) => !landings.get(m)?.has(key)).length;
      return {
        sourceId: source._id,
        label: source.label,
        expectedAmount: source.expectedAmount,
        redMonthsTotal: redMonths.length,
        redMonthsMissing: missingIn(redMonths),
        monthsMissing: missingIn(fullMonths),
        monthsChecked: fullMonths.length,
      };
    });

    // Projection for the in-progress month, from fixed outgoings already known
    let projection = null;
    if (monthsAsc.includes(currentMonth)) {
      const currentTxs = txs.filter((t) => t.month === currentMonth);
      const inSoFar = currentTxs.filter((t) => t.amount > 0).reduce((s, t) => s + t.amount, 0);
      const outSoFar = currentTxs.filter((t) => t.amount < 0).reduce((s, t) => s + -t.amount, 0);

      const pending = sources.filter((s) => !landings.get(currentMonth)?.has(s._id as string));
      const pendingIncome = pending.reduce((s, src) => s + src.expectedAmount, 0);

      // Expected monthly bill per fixed category = median of the last 3 full months
      const recentFull = fullMonths.slice(-3);
      const fixedRemainingDetail: { name: string; remaining: number }[] = [];
      for (const fixedId of fixedIds) {
        const monthlyTotals = recentFull.map((m) =>
          txs
            .filter((t) => t.month === m && t.amount < 0 && (t.categoryId as string | undefined) === fixedId)
            .reduce((s, t) => s + -t.amount, 0),
        );
        const expected = median(monthlyTotals.filter((t) => t > 0));
        if (expected === 0) continue;
        const paid = currentTxs
          .filter((t) => t.amount < 0 && (t.categoryId as string | undefined) === fixedId)
          .reduce((s, t) => s + -t.amount, 0);
        const remaining = Math.max(0, expected - paid);
        if (remaining > 1) {
          fixedRemainingDetail.push({ name: nameById.get(fixedId) ?? "?", remaining });
        }
      }
      fixedRemainingDetail.sort((a, b) => b.remaining - a.remaining);
      const fixedRemaining = fixedRemainingDetail.reduce((s, f) => s + f.remaining, 0);

      projection = {
        month: currentMonth,
        inSoFar,
        outSoFar,
        pendingIncome,
        pendingSources: pending.map((s) => s.label),
        fixedRemaining,
        fixedRemainingDetail,
        projectedNet: inSoFar + pendingIncome - outSoFar - fixedRemaining,
        projectedNetWithoutPending: inSoFar - outSoFar - fixedRemaining,
      };
    }

    return { matrix, dependency, projection };
  },
});

// ———————————————————————— Feature 6: recurring payment detector ————————————————————————

export const recurring = query({
  args: {},
  returns: v.array(
    v.object({
      merchantKey: v.string(),
      label: v.string(),
      categoryName: v.union(v.string(), v.null()),
      monthsSeen: v.number(),
      typicalAmount: v.number(),
      lastAmount: v.number(),
      lastMonth: v.string(),
      priceChanges: v.array(
        v.object({
          fromMonth: v.string(),
          toMonth: v.string(),
          from: v.number(),
          to: v.number(),
        }),
      ),
      unknown: v.boolean(), // never categorised — "do you know what this is?"
    }),
  ),
  handler: async (ctx) => {
    const txs = await ctx.db.query("transactions").collect();
    const { nameById, savingsIds } = await loadCategoryMaps(ctx);

    type Group = { txs: { month: string; date: string; description: string; amount: number; categoryId: string | undefined }[] };
    const groups = new Map<string, Group>();
    for (const tx of txs) {
      if (tx.amount >= 0) continue;
      // Savings transfers are deliberately irregular; they're handled elsewhere
      if (tx.categoryId !== undefined && savingsIds.has(tx.categoryId as string)) continue;
      const key = normaliseMerchant(tx.description);
      if (key.length < 3) continue;
      let group = groups.get(key);
      if (!group) {
        group = { txs: [] };
        groups.set(key, group);
      }
      group.txs.push({
        month: tx.month,
        date: tx.date,
        description: tx.description,
        amount: -tx.amount,
        categoryId: tx.categoryId as string | undefined,
      });
    }

    const results = [];
    for (const [merchantKey, group] of groups) {
      const amounts = group.txs.map((t) => t.amount);
      const med = median(amounts);
      if (med < 1) continue;

      // Months with at least one payment within ±10% of the typical amount
      const closeMonths = new Set(
        group.txs.filter((t) => Math.abs(t.amount - med) / med <= 0.1).map((t) => t.month),
      );
      if (closeMonths.size < 3) continue;

      // Representative amount per month = the payment closest to the median
      const perMonth = new Map<string, number>();
      for (const t of group.txs) {
        const current = perMonth.get(t.month);
        if (current === undefined || Math.abs(t.amount - med) < Math.abs(current - med)) {
          perMonth.set(t.month, t.amount);
        }
      }
      const monthsSorted = [...perMonth.keys()].sort();

      // Stability gate: a genuinely recurring payment sits near its typical
      // amount most months. Groceries hit ±10% occasionally by chance but
      // fail this — keeps Tesco/Aldi out of the direct-debit list.
      const inBandMonths = monthsSorted.filter((m) => {
        const rep = perMonth.get(m);
        return rep !== undefined && Math.abs(rep - med) / med <= 0.1;
      });
      if (inBandMonths.length / monthsSorted.length < 0.75) continue;

      const priceChanges = [];
      for (let i = 1; i < monthsSorted.length; i++) {
        const prevMonth = monthsSorted[i - 1];
        const thisMonth = monthsSorted[i];
        if (prevMonth === undefined || thisMonth === undefined) continue;
        const from = perMonth.get(prevMonth);
        const to = perMonth.get(thisMonth);
        if (from === undefined || to === undefined || from === 0) continue;
        if (Math.abs(to - from) / from > 0.02) {
          priceChanges.push({ fromMonth: prevMonth, toMonth: thisMonth, from, to });
        }
      }

      const lastTx = [...group.txs].sort((a, b) => a.date.localeCompare(b.date))[group.txs.length - 1];
      if (!lastTx) continue;
      const lastMonth = monthsSorted[monthsSorted.length - 1] ?? lastTx.month;
      const lastAmount = perMonth.get(lastMonth) ?? lastTx.amount;

      results.push({
        merchantKey,
        label: lastTx.description,
        categoryName:
          lastTx.categoryId !== undefined ? (nameById.get(lastTx.categoryId) ?? null) : null,
        monthsSeen: closeMonths.size,
        typicalAmount: med,
        lastAmount,
        lastMonth,
        priceChanges,
        unknown: group.txs.some((t) => t.categoryId === undefined),
      });
    }

    return results.sort((a, b) => b.typicalAmount - a.typicalAmount);
  },
});
