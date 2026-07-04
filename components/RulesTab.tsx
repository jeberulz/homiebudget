"use client";

import { useMutation, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Id } from "@/convex/_generated/dataModel";
import { useState } from "react";
import { T } from "@/lib/theme";
import { GoldButton, GhostButton, Panel, PanelLabel } from "./ui";

export function RulesTab() {
  const rules = useQuery(api.rules.list);
  const categories = useQuery(api.categories.list);
  const createRule = useMutation(api.rules.create);
  const removeRule = useMutation(api.rules.remove);
  const applyAll = useMutation(api.rules.applyAll);

  const [pattern, setPattern] = useState("");
  const [categoryId, setCategoryId] = useState<Id<"categories"> | "">("");
  const [priority, setPriority] = useState("50");
  const [notice, setNotice] = useState<string | null>(null);

  const add = async () => {
    if (!categoryId || pattern.trim().length < 2) return;
    const res = await createRule({
      pattern,
      categoryId,
      priority: Number(priority) || 50,
    });
    setNotice(`Rule added. Applied retroactively to ${res.retroactivelyApplied} transaction${res.retroactivelyApplied === 1 ? "" : "s"}.`);
    setPattern("");
  };

  const reapply = async () => {
    const res = await applyAll();
    setNotice(`Re-ran all rules: ${res.applied} categorised, ${res.remaining} still in review.`);
  };

  return (
    <>
      <Panel style={{ marginBottom: 14 }}>
        <PanelLabel>Add rule</PanelLabel>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
          <input
            value={pattern}
            onChange={(e) => setPattern(e.target.value)}
            placeholder="Pattern — substring match, e.g. OCTOPUS ENERGY"
            style={{ flex: "2 1 220px", textTransform: "uppercase" }}
          />
          <select
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value as Id<"categories"> | "")}
            style={{ flex: "1 1 160px" }}
          >
            <option value="" disabled>
              Category…
            </option>
            {categories?.map((c) => (
              <option key={c._id} value={c._id}>
                {c.name}
              </option>
            ))}
          </select>
          <input
            value={priority}
            onChange={(e) => setPriority(e.target.value)}
            placeholder="Priority"
            type="number"
            style={{ width: 90 }}
            title="Higher priority wins. Fuel forecourt rules (90) beat grocery brand rules (50)."
          />
          <GoldButton onClick={() => void add()} disabled={!categoryId || pattern.trim().length < 2}>
            Add
          </GoldButton>
        </div>
        <div style={{ fontSize: 12, color: T.dim, marginTop: 10, lineHeight: 1.5 }}>
          Higher priority wins when several rules match — that&apos;s how TESCO PFS lands in Fuel while TESCO
          stays in Groceries. New rules apply retroactively to uncategorised transactions only; manual
          assignments are never overwritten.
        </div>
        {notice && (
          <div style={{ fontSize: 13, color: T.green, marginTop: 10, paddingLeft: 14, borderLeft: `2px solid ${T.green}55` }}>
            {notice}
          </div>
        )}
      </Panel>

      <Panel>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
          <PanelLabel>Rules ({rules?.length ?? "…"})</PanelLabel>
          <GhostButton onClick={() => void reapply()}>Re-run all rules</GhostButton>
        </div>
        {rules?.map((r) => (
          <div
            key={r._id}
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
            <span style={{ fontVariantNumeric: "tabular-nums", color: T.dim, minWidth: 34 }}>{r.priority}</span>
            <span style={{ flex: 1, fontFamily: "ui-monospace, monospace", fontSize: 12.5 }}>{r.pattern}</span>
            <span style={{ color: T.gold }}>{r.categoryName}</span>
            <button
              onClick={() => void removeRule({ ruleId: r._id })}
              style={{
                background: "transparent",
                color: T.dim,
                border: "none",
                cursor: "pointer",
                fontSize: 15,
                padding: "0 4px",
              }}
              title="Delete rule"
            >
              ×
            </button>
          </div>
        ))}
      </Panel>
    </>
  );
}
