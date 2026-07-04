"use client";

import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { useState } from "react";
import { T, gbp } from "@/lib/theme";
import { monthLabel, shortDate, signedGbp } from "@/lib/format";
import { Kpi, Panel, PanelLabel } from "./ui";

export function MonthlyTab() {
  const overview = useQuery(api.analytics.overview);
  const [selected, setSelected] = useState<string | null>(null);

  const months = overview?.months.map((m) => m.month) ?? [];
  const mo = selected ?? months[months.length - 1] ?? null;
  const data = useQuery(api.analytics.month, mo !== null ? { month: mo } : "skip");

  if (overview === undefined) {
    return <div style={{ fontSize: 13, color: T.dim }}>Loading…</div>;
  }
  if (months.length === 0 || mo === null) {
    return (
      <Panel>
        <div style={{ fontSize: 13, color: T.dim }}>No data yet — import a statement first.</div>
      </Panel>
    );
  }

  const maxCat = data && data.cats.length > 0 ? (data.cats[0]?.value ?? 1) : 1;

  return (
    <>
      <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 18 }}>
        {months.map((k) => (
          <button
            key={k}
            onClick={() => setSelected(k)}
            style={{
              background: mo === k ? T.gold : T.panel,
              color: mo === k ? "#14110A" : T.dim,
              border: `1px solid ${mo === k ? T.gold : T.line}`,
              borderRadius: 8,
              padding: "6px 11px",
              fontSize: 12,
              cursor: "pointer",
              fontFamily: "inherit",
              fontWeight: mo === k ? 600 : 400,
            }}
          >
            {monthLabel(k)}
          </button>
        ))}
      </div>

      {data === undefined && <div style={{ fontSize: 13, color: T.dim }}>Loading…</div>}
      {data && (
        <>
          <div style={{ display: "flex", gap: 12, flexWrap: "wrap", marginBottom: 18 }}>
            <Kpi
              label="In"
              value={gbp(Math.round(data.income))}
              sub={data.credits.length ? `${data.credits.length} credit${data.credits.length === 1 ? "" : "s"}` : "No credits"}
            />
            <Kpi label="Out" value={gbp(Math.round(data.out))} sub={`${data.txCount} transactions`} />
            <Kpi
              label="Net"
              value={signedGbp(Math.round(data.net))}
              tone={data.net < 0 ? T.red : T.green}
            />
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
              gap: 14,
              marginBottom: 18,
            }}
          >
            <Panel>
              <PanelLabel>Spend by category</PanelLabel>
              {data.cats.map((c) => (
                <div key={c.name} style={{ marginBottom: 11 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12.5, marginBottom: 4 }}>
                    <span style={{ color: c.name === "Uncategorised" ? T.gold : T.ink }}>{c.name}</span>
                    <span style={{ fontVariantNumeric: "tabular-nums", color: T.dim }}>{gbp(c.value)}</span>
                  </div>
                  <div style={{ height: 5, background: T.panelUp, borderRadius: 3 }}>
                    <div
                      style={{
                        height: "100%",
                        width: `${(c.value / maxCat) * 100}%`,
                        background: T.gold,
                        borderRadius: 3,
                        opacity: 0.85,
                      }}
                    />
                  </div>
                </div>
              ))}
            </Panel>

            <Panel>
              <PanelLabel>Biggest outgoings</PanelLabel>
              {data.biggest.map((t, i) => (
                <div
                  key={i}
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    fontSize: 13,
                    padding: "8px 0",
                    borderBottom: `1px solid ${T.line}`,
                  }}
                >
                  <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                    <span style={{ color: T.dim, fontSize: 11.5, marginRight: 8, fontVariantNumeric: "tabular-nums" }}>
                      {shortDate(t.date)}
                    </span>
                    {t.description}
                  </span>
                  <span style={{ fontVariantNumeric: "tabular-nums", marginLeft: 10 }}>{gbp(t.value)}</span>
                </div>
              ))}
              {data.credits.length > 0 && (
                <>
                  <div
                    style={{
                      fontSize: 12,
                      color: T.dim,
                      letterSpacing: "0.08em",
                      textTransform: "uppercase",
                      margin: "16px 0 6px",
                    }}
                  >
                    Credits
                  </div>
                  {data.credits.map((t, i) => (
                    <div
                      key={i}
                      style={{ display: "flex", justifyContent: "space-between", fontSize: 13, padding: "6px 0" }}
                    >
                      <span style={{ color: T.dim, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                        <span style={{ fontSize: 11.5, marginRight: 8, fontVariantNumeric: "tabular-nums" }}>
                          {shortDate(t.date)}
                        </span>
                        {t.description}
                      </span>
                      <span style={{ color: T.green, fontVariantNumeric: "tabular-nums", marginLeft: 10 }}>
                        +{gbp(t.value)}
                      </span>
                    </div>
                  ))}
                </>
              )}
            </Panel>
          </div>

          <Panel>
            <PanelLabel tone={T.gold}>{monthLabel(mo)} — what happened</PanelLabel>
            {data.observations.length === 0 && (
              <div style={{ fontSize: 13, color: T.dim }}>Nothing unusual detected this month.</div>
            )}
            {data.observations.map((n, i) => (
              <div
                key={i}
                style={{
                  fontSize: 13.5,
                  color: T.ink,
                  lineHeight: 1.55,
                  padding: "6px 0 6px 14px",
                  borderLeft: `2px solid ${T.gold}55`,
                  marginBottom: 6,
                }}
              >
                {n}
              </div>
            ))}
          </Panel>
        </>
      )}
    </>
  );
}
