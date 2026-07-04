"use client";

import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { T, gbp } from "@/lib/theme";
import { monthLabel } from "@/lib/format";
import { Panel } from "./ui";

export function RecurringTab() {
  const recurring = useQuery(api.analytics.recurring);

  if (recurring === undefined) {
    return <div style={{ fontSize: 13, color: T.dim }}>Loading…</div>;
  }
  if (recurring.length === 0) {
    return (
      <Panel>
        <div style={{ fontSize: 13, color: T.dim }}>
          No recurring payments detected yet. Needs the same merchant at a similar amount (±10%) in at
          least 3 months.
        </div>
      </Panel>
    );
  }

  const total = recurring.reduce((s, r) => s + r.typicalAmount, 0);
  const unknown = recurring.filter((r) => r.unknown);

  return (
    <>
      <div style={{ fontSize: 13, color: T.dim, marginBottom: 14, lineHeight: 1.6 }}>
        {recurring.length} recurring payments detected ·{" "}
        <span style={{ color: T.ink, fontVariantNumeric: "tabular-nums" }}>≈ {gbp(Math.round(total))}/mo</span>{" "}
        combined
        {unknown.length > 0 && (
          <>
            {" "}
            · <span style={{ color: T.gold }}>{unknown.length} unreviewed</span>
          </>
        )}
      </div>

      {recurring.map((r) => (
        <Panel key={r.merchantKey} style={{ marginBottom: 12, padding: "16px 20px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", gap: 16, flexWrap: "wrap", alignItems: "flex-start" }}>
            <div style={{ flex: "1 1 260px" }}>
              <div style={{ fontSize: 15, fontWeight: 600 }}>
                {r.merchantKey}
                {r.unknown && (
                  <span
                    style={{
                      color: T.gold,
                      fontSize: 11,
                      marginLeft: 10,
                      border: `1px solid ${T.gold}55`,
                      borderRadius: 6,
                      padding: "1px 7px",
                      fontWeight: 400,
                    }}
                  >
                    do you know what this is?
                  </span>
                )}
              </div>
              <div style={{ fontSize: 12.5, color: T.dim, marginTop: 4 }}>
                {r.categoryName ?? "Uncategorised"} · seen in {r.monthsSeen} months · last: {monthLabel(r.lastMonth)}
              </div>
              {r.priceChanges.length > 0 && (
                <div style={{ marginTop: 8 }}>
                  {r.priceChanges.map((c, i) => (
                    <div
                      key={i}
                      style={{
                        fontSize: 12.5,
                        color: c.to > c.from ? T.red : T.green,
                        paddingLeft: 12,
                        borderLeft: `2px solid ${(c.to > c.from ? T.red : T.green)}55`,
                        marginBottom: 4,
                        fontVariantNumeric: "tabular-nums",
                      }}
                    >
                      {monthLabel(c.fromMonth)} → {monthLabel(c.toMonth)}: £{c.from.toFixed(2)} → £{c.to.toFixed(2)} (
                      {c.to > c.from ? "+" : "−"}
                      {Math.abs(((c.to - c.from) / c.from) * 100).toFixed(0)}%)
                    </div>
                  ))}
                </div>
              )}
            </div>
            <div style={{ textAlign: "right", minWidth: 110 }}>
              <div style={{ fontSize: 20, fontWeight: 600, fontVariantNumeric: "tabular-nums" }}>
                £{r.typicalAmount.toFixed(2)}
                <span style={{ fontSize: 12, color: T.dim, fontWeight: 400 }}>/mo</span>
              </div>
              <div style={{ fontSize: 11, color: T.dim, marginTop: 2, fontVariantNumeric: "tabular-nums" }}>
                ≈ £{Math.round(r.typicalAmount * 12).toLocaleString("en-GB")}/yr
              </div>
            </div>
          </div>
        </Panel>
      ))}
    </>
  );
}
