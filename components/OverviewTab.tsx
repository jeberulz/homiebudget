"use client";

import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import {
  ComposedChart,
  Bar,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
} from "recharts";
import { T, gbp } from "@/lib/theme";
import { monthLabel, signedGbp } from "@/lib/format";
import { Kpi, Panel, PanelLabel } from "./ui";

type TipEntry = { name?: string | number; value?: number | string; color?: string };

function ChartTip({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: TipEntry[];
  label?: string | number;
}) {
  if (!active || !payload?.length) return null;
  return (
    <div
      style={{
        background: T.panelUp,
        border: `1px solid ${T.line}`,
        borderRadius: 10,
        padding: "10px 14px",
        fontSize: 13,
      }}
    >
      <div style={{ color: T.dim, marginBottom: 4 }}>{label}</div>
      {payload.map((p) => {
        const value = typeof p.value === "number" ? p.value : 0;
        return (
          <div key={String(p.name)} style={{ color: p.color, fontVariantNumeric: "tabular-nums" }}>
            {p.name}: {value < 0 ? "−" : ""}
            {gbp(value)}
          </div>
        );
      })}
    </div>
  );
}

export function OverviewTab() {
  const data = useQuery(api.analytics.overview);

  if (data === undefined) {
    return <div style={{ fontSize: 13, color: T.dim }}>Loading…</div>;
  }
  if (data.months.length === 0) {
    return (
      <Panel>
        <div style={{ fontSize: 13, color: T.dim }}>
          No data yet — import a statement to see the overview.
        </div>
      </Panel>
    );
  }

  const monthCount = data.months.length;
  const chartData = data.months.map((m) => ({
    m: monthLabel(m.month),
    income: m.income,
    out: m.out,
    net: m.net,
  }));

  return (
    <>
      <div style={{ display: "flex", gap: 12, flexWrap: "wrap", marginBottom: 20 }}>
        <Kpi
          label="Total in"
          value={gbp(Math.round(data.totals.income))}
          sub={`≈ ${gbp(Math.round(data.totals.income / monthCount))}/mo avg`}
        />
        <Kpi
          label="Total out"
          value={gbp(Math.round(data.totals.out))}
          sub={`≈ ${gbp(Math.round(data.totals.out / monthCount))}/mo avg`}
        />
        <Kpi
          label="Net on account"
          value={signedGbp(Math.round(data.totals.net))}
          sub={Math.abs(data.totals.net) < data.totals.income * 0.02 ? "Essentially breakeven" : undefined}
          tone={data.totals.net < 0 ? T.red : T.green}
        />
        <Kpi
          label="Moved to savings"
          value={gbp(Math.round(data.totals.savings))}
          sub={`Transfers + investing ≈ ${(data.totals.savingsRate * 100).toFixed(1)}%`}
          tone={T.gold}
        />
      </div>

      <div
        style={{
          background: T.panel,
          border: `1px solid ${T.line}`,
          borderRadius: 14,
          padding: "20px 12px 8px",
          marginBottom: 20,
        }}
      >
        <div
          style={{
            fontSize: 13,
            color: T.dim,
            padding: "0 10px 12px",
            letterSpacing: "0.08em",
            textTransform: "uppercase",
          }}
        >
          Monthly cashflow
        </div>
        <ResponsiveContainer width="100%" height={280}>
          <ComposedChart data={chartData} margin={{ top: 5, right: 10, left: -10, bottom: 0 }}>
            <CartesianGrid stroke={T.line} vertical={false} />
            <XAxis dataKey="m" stroke={T.dim} fontSize={12} tickLine={false} />
            <YAxis
              stroke={T.dim}
              fontSize={11}
              tickLine={false}
              tickFormatter={(v: number) => "£" + v / 1000 + "k"}
            />
            <Tooltip content={<ChartTip />} />
            <ReferenceLine y={0} stroke={T.dim} />
            <Bar name="Income" dataKey="income" fill={T.gold} radius={[3, 3, 0, 0]} opacity={0.85} />
            <Bar name="Spend" dataKey="out" fill="#3A4156" radius={[3, 3, 0, 0]} />
            <Line name="Net" dataKey="net" stroke={T.green} strokeWidth={2} dot={{ r: 3, fill: T.green }} />
          </ComposedChart>
        </ResponsiveContainer>
      </div>

      <Panel>
        <PanelLabel>Months</PanelLabel>
        {[...data.months].reverse().map((m) => (
          <div
            key={m.month}
            style={{
              display: "flex",
              justifyContent: "space-between",
              gap: 12,
              fontSize: 13,
              padding: "8px 0",
              borderBottom: `1px solid ${T.line}`,
              fontVariantNumeric: "tabular-nums",
            }}
          >
            <span style={{ minWidth: 60 }}>{monthLabel(m.month)}</span>
            <span style={{ color: T.dim }}>in {gbp(Math.round(m.income))}</span>
            <span style={{ color: T.dim }}>out {gbp(Math.round(m.out))}</span>
            <span style={{ color: T.dim }}>saved {gbp(Math.round(m.savings))}</span>
            <span style={{ color: m.net < 0 ? T.red : T.green, minWidth: 76, textAlign: "right" }}>
              {signedGbp(Math.round(m.net))}
            </span>
          </div>
        ))}
      </Panel>
    </>
  );
}
