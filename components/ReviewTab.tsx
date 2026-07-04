"use client";

import { useMutation, usePaginatedQuery, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Id } from "@/convex/_generated/dataModel";
import { useState } from "react";
import { T, gbp } from "@/lib/theme";
import { suggestPattern } from "@/lib/csv";
import { GoldButton, GhostButton, Panel, PanelLabel } from "./ui";

type RuleOffer = {
  description: string;
  pattern: string;
  categoryId: Id<"categories">;
  categoryName: string;
};

export function ReviewTab() {
  const { results, status, loadMore } = usePaginatedQuery(
    api.transactions.reviewQueue,
    {},
    { initialNumItems: 25 },
  );
  const categories = useQuery(api.categories.list);
  const assignCategory = useMutation(api.transactions.assignCategory);
  const createRule = useMutation(api.rules.create);

  const [ruleOffer, setRuleOffer] = useState<RuleOffer | null>(null);
  const [offerPattern, setOfferPattern] = useState("");
  const [notice, setNotice] = useState<string | null>(null);

  const onAssign = async (
    txId: Id<"transactions">,
    description: string,
    categoryId: Id<"categories">,
  ) => {
    await assignCategory({ transactionId: txId, categoryId });
    const categoryName = categories?.find((c) => c._id === categoryId)?.name ?? "";
    const pattern = suggestPattern(description);
    setOfferPattern(pattern);
    setRuleOffer({ description, pattern, categoryId, categoryName });
    setNotice(null);
  };

  const saveRule = async () => {
    if (!ruleOffer) return;
    const res = await createRule({
      pattern: offerPattern,
      categoryId: ruleOffer.categoryId,
      priority: 50,
    });
    setNotice(
      `Rule saved: "${offerPattern.toUpperCase()}" → ${ruleOffer.categoryName}. Applied retroactively to ${res.retroactivelyApplied} other transaction${res.retroactivelyApplied === 1 ? "" : "s"}.`,
    );
    setRuleOffer(null);
  };

  return (
    <>
      {ruleOffer && (
        <Panel style={{ marginBottom: 14, borderColor: `${T.gold}66` }}>
          <PanelLabel tone={T.gold}>Save as rule?</PanelLabel>
          <div style={{ fontSize: 13, color: T.dim, marginBottom: 12, lineHeight: 1.5 }}>
            Categorise everything matching this pattern as{" "}
            <span style={{ color: T.ink }}>{ruleOffer.categoryName}</span> — now and on future imports.
            <br />
            <span style={{ fontSize: 12 }}>From: “{ruleOffer.description}”</span>
          </div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
            <input
              value={offerPattern}
              onChange={(e) => setOfferPattern(e.target.value)}
              style={{ flex: "1 1 220px", textTransform: "uppercase" }}
              placeholder="Pattern (substring, case-insensitive)"
            />
            <GoldButton onClick={() => void saveRule()} disabled={offerPattern.trim().length < 2}>
              Save rule
            </GoldButton>
            <GhostButton onClick={() => setRuleOffer(null)}>No thanks</GhostButton>
          </div>
        </Panel>
      )}

      {notice && (
        <div
          style={{
            fontSize: 13,
            color: T.green,
            paddingLeft: 14,
            borderLeft: `2px solid ${T.green}55`,
            marginBottom: 14,
            lineHeight: 1.5,
          }}
        >
          {notice}
        </div>
      )}

      <Panel>
        <PanelLabel>Review queue — uncategorised transactions</PanelLabel>
        {status === "LoadingFirstPage" && <div style={{ fontSize: 13, color: T.dim }}>Loading…</div>}
        {status !== "LoadingFirstPage" && results.length === 0 && (
          <div style={{ fontSize: 13, color: T.green }}>Queue is clear — everything is categorised.</div>
        )}
        {results.map((tx) => (
          <div
            key={tx._id}
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              gap: 12,
              flexWrap: "wrap",
              fontSize: 13,
              padding: "10px 0",
              borderBottom: `1px solid ${T.line}`,
            }}
          >
            <span style={{ flex: "1 1 260px" }}>
              <span style={{ color: T.dim, fontSize: 11.5, marginRight: 10, fontVariantNumeric: "tabular-nums" }}>
                {tx.date}
              </span>
              {tx.description}
            </span>
            <span
              style={{
                fontVariantNumeric: "tabular-nums",
                color: tx.amount < 0 ? T.ink : T.green,
                minWidth: 84,
                textAlign: "right",
              }}
            >
              {tx.amount < 0 ? "−" : "+"}
              {gbp(tx.amount)}
            </span>
            <select
              defaultValue=""
              onChange={(e) => {
                const categoryId = e.target.value as Id<"categories">;
                if (categoryId) void onAssign(tx._id, tx.description, categoryId);
              }}
              style={{ minWidth: 180 }}
            >
              <option value="" disabled>
                Assign category…
              </option>
              {categories?.map((c) => (
                <option key={c._id} value={c._id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
        ))}
        {status === "CanLoadMore" && (
          <div style={{ marginTop: 14 }}>
            <GhostButton onClick={() => loadMore(25)}>Load more</GhostButton>
          </div>
        )}
        {status === "LoadingMore" && <div style={{ fontSize: 13, color: T.dim, marginTop: 14 }}>Loading…</div>}
      </Panel>
    </>
  );
}
