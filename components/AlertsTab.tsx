"use client";

import { useMutation, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { useMemo, useState } from "react";
import { T, gbp } from "@/lib/theme";
import { monthLabel, signedGbp } from "@/lib/format";
import { GoldButton, Panel, PanelLabel } from "./ui";

const STATUS_STYLE: Record<string, { color: string; label: string }> = {
  landed: { color: "#7FB58A", label: "landed" },
  late: { color: "#C9A961", label: "late" },
  missing: { color: "#C96A6A", label: "missing" },
};

export function AlertsTab() {
  // Stable per mount; queries must stay deterministic so the date comes from the client
  const today = useMemo(() => new Date().toISOString().slice(0, 10), []);
  const data = useQuery(api.analytics.alerts, { today });
  const sources = useQuery(api.incomeSources.list);
  const createSource = useMutation(api.incomeSources.create);
  const removeSource = useMutation(api.incomeSources.remove);

  const [label, setLabel] = useState("");
  const [pattern, setPattern] = useState("");
  const [amount, setAmount] = useState("");
  const [day, setDay] = useState("28");
  const [error, setError] = useState<string | null>(null);

  const add = async () => {
    setError(null);
    try {
      await createSource({
        label,
        matchPattern: pattern,
        expectedAmount: Number(amount),
        expectedDayOfMonth: Number(day),
      });
      setLabel("");
      setPattern("");
      setAmount("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not add source");
    }
  };

  if (data === undefined || sources === undefined) {
    return <div style={{ fontSize: 13, color: T.dim }}>Loading…</div>;
  }

  const p = data.projection;

  return (
    <>
      {p && (
        <Panel
          style={{
            marginBottom: 14,
            borderColor: p.projectedNetWithoutPending < 0 ? `${T.red}66` : T.line,
          }}
        >
          <PanelLabel tone={p.projectedNetWithoutPending < 0 ? T.red : T.gold}>
            {monthLabel(p.month)} projection — from fixed outgoings already known
          </PanelLabel>
          <div style={{ display: "flex", gap: 12, flexWrap: "wrap", marginBottom: 14 }}>
            <div style={{ flex: 1, minWidth: 140 }}>
              <div style={{ fontSize: 11, color: T.dim, textTransform: "uppercase", letterSpacing: "0.1em" }}>
                If pending credits land
              </div>
              <div
                style={{
                  fontSize: 24,
                  fontWeight: 600,
                  fontVariantNumeric: "tabular-nums",
                  color: p.projectedNet < 0 ? T.red : T.green,
                }}
              >
                {signedGbp(Math.round(p.projectedNet))}
              </div>
            </div>
            <div style={{ flex: 1, minWidth: 140 }}>
              <div style={{ fontSize: 11, color: T.dim, textTransform: "uppercase", letterSpacing: "0.1em" }}>
                If they don&apos;t
              </div>
              <div
                style={{
                  fontSize: 24,
                  fontWeight: 600,
                  fontVariantNumeric: "tabular-nums",
                  color: p.projectedNetWithoutPending < 0 ? T.red : T.green,
                }}
              >
                {signedGbp(Math.round(p.projectedNetWithoutPending))}
              </div>
            </div>
          </div>
          <div style={{ fontSize: 13, color: T.dim, lineHeight: 1.6 }}>
            In so far {gbp(Math.round(p.inSoFar))} · out so far {gbp(Math.round(p.outSoFar))} · fixed bills
            still expected {gbp(Math.round(p.fixedRemaining))}
            {p.fixedRemainingDetail.length > 0 && (
              <> ({p.fixedRemainingDetail.map((f) => `${f.name} ${gbp(Math.round(f.remaining))}`).join(", ")})</>
            )}
            {p.pendingSources.length > 0 && (
              <>
                {" "}
                · awaiting {gbp(Math.round(p.pendingIncome))} from {p.pendingSources.join(", ")}
              </>
            )}
          </div>
        </Panel>
      )}

      <Panel style={{ marginBottom: 14 }}>
        <PanelLabel tone={T.gold}>Credit dependency</PanelLabel>
        {data.dependency.length === 0 && (
          <div style={{ fontSize: 13, color: T.dim }}>Define income sources below to see dependency analysis.</div>
        )}
        {data.dependency.map((d) => (
          <div
            key={d.sourceId}
            style={{
              fontSize: 13.5,
              lineHeight: 1.55,
              padding: "6px 0 6px 14px",
              borderLeft: `2px solid ${d.redMonthsMissing > 0 ? T.red : T.green}55`,
              marginBottom: 6,
            }}
          >
            {d.redMonthsTotal > 0 && d.redMonthsMissing > 0 ? (
              <>
                <span style={{ fontWeight: 600 }}>
                  {d.redMonthsMissing} of your last {d.redMonthsTotal} red month
                  {d.redMonthsTotal === 1 ? "" : "s"} happened when the {gbp(d.expectedAmount)} credit ({d.label})
                  was absent.
                </span>{" "}
                <span style={{ color: T.dim }}>
                  Missed {d.monthsMissing} of {d.monthsChecked} months overall.
                </span>
              </>
            ) : (
              <span style={{ color: T.dim }}>
                {d.label} ({gbp(d.expectedAmount)}) — missed {d.monthsMissing} of {d.monthsChecked} months
                {d.redMonthsTotal > 0 ? `, none of the ${d.redMonthsTotal} red months` : ""}.
              </span>
            )}
          </div>
        ))}
      </Panel>

      <Panel style={{ marginBottom: 14 }}>
        <PanelLabel>Which credits landed, month by month</PanelLabel>
        {data.matrix.length === 0 && <div style={{ fontSize: 13, color: T.dim }}>No full months yet.</div>}
        {data.matrix.map((row) => (
          <div
            key={row.month}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 14,
              flexWrap: "wrap",
              fontSize: 13,
              padding: "9px 0",
              borderBottom: `1px solid ${T.line}`,
            }}
          >
            <span style={{ minWidth: 56, fontVariantNumeric: "tabular-nums" }}>{monthLabel(row.month)}</span>
            <span
              style={{
                minWidth: 72,
                fontVariantNumeric: "tabular-nums",
                color: row.net < 0 ? T.red : T.green,
              }}
            >
              {signedGbp(Math.round(row.net))}
            </span>
            <span style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
              {row.entries.map((e) => {
                const s = STATUS_STYLE[e.status] ?? STATUS_STYLE.missing!;
                return (
                  <span key={e.sourceId} style={{ display: "inline-flex", alignItems: "center", gap: 5, fontSize: 12 }}>
                    <span style={{ width: 8, height: 8, borderRadius: 4, background: s.color, display: "inline-block" }} />
                    <span style={{ color: T.dim }}>
                      {e.label}
                      {e.status === "late" && e.day !== null && ` (day ${e.day})`}
                      {e.status === "missing" && " ✕"}
                    </span>
                  </span>
                );
              })}
            </span>
          </div>
        ))}
      </Panel>

      <Panel>
        <PanelLabel>Expected income sources</PanelLabel>
        {sources.map((s) => (
          <div
            key={s._id}
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              gap: 12,
              fontSize: 13,
              padding: "8px 0",
              borderBottom: `1px solid ${T.line}`,
            }}
          >
            <span>
              {s.label}{" "}
              <span style={{ color: T.dim, fontFamily: "ui-monospace, monospace", fontSize: 12 }}>
                {s.matchPattern}
              </span>
            </span>
            <span style={{ color: T.dim, fontVariantNumeric: "tabular-nums" }}>
              {gbp(s.expectedAmount)} · ~day {s.expectedDayOfMonth}
            </span>
            <button
              onClick={() => void removeSource({ sourceId: s._id })}
              style={{ background: "transparent", color: T.dim, border: "none", cursor: "pointer", fontSize: 15 }}
              title="Delete source"
            >
              ×
            </button>
          </div>
        ))}
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center", marginTop: 14 }}>
          <input value={label} onChange={(e) => setLabel(e.target.value)} placeholder="Label" style={{ flex: "1 1 120px" }} />
          <input
            value={pattern}
            onChange={(e) => setPattern(e.target.value)}
            placeholder="Match pattern, e.g. ISEGHOHI J"
            style={{ flex: "1 1 160px", textTransform: "uppercase" }}
          />
          <input value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="£/mo" type="number" style={{ width: 90 }} />
          <input value={day} onChange={(e) => setDay(e.target.value)} placeholder="Day" type="number" style={{ width: 70 }} />
          <GoldButton onClick={() => void add()} disabled={!label.trim() || pattern.trim().length < 2 || !amount}>
            Add
          </GoldButton>
        </div>
        {error && <div style={{ fontSize: 13, color: T.red, marginTop: 8 }}>{error}</div>}
      </Panel>
    </>
  );
}
