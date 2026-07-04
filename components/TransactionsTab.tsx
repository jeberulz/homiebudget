"use client";

import { usePaginatedQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { T, gbp } from "@/lib/theme";
import { GhostButton, Panel, PanelLabel } from "./ui";

export function TransactionsTab() {
  const { results, status, loadMore } = usePaginatedQuery(
    api.transactions.listAll,
    {},
    { initialNumItems: 40 },
  );

  return (
    <Panel>
      <PanelLabel>All transactions</PanelLabel>
      {status === "LoadingFirstPage" && <div style={{ fontSize: 13, color: T.dim }}>Loading…</div>}
      {status !== "LoadingFirstPage" && results.length === 0 && (
        <div style={{ fontSize: 13, color: T.dim }}>Nothing here yet — import a statement first.</div>
      )}
      {results.map((tx) => (
        <div
          key={tx._id}
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 12,
            fontSize: 13,
            padding: "9px 0",
            borderBottom: `1px solid ${T.line}`,
          }}
        >
          <span style={{ color: T.dim, fontSize: 11.5, fontVariantNumeric: "tabular-nums", minWidth: 80 }}>
            {tx.date}
          </span>
          <span style={{ flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
            {tx.description}
          </span>
          <span
            style={{
              fontSize: 11,
              color: tx.categoryName ? T.dim : T.gold,
              border: `1px solid ${T.line}`,
              borderRadius: 6,
              padding: "2px 8px",
              whiteSpace: "nowrap",
            }}
          >
            {tx.categoryName ?? "uncategorised"}
          </span>
          <span
            style={{
              fontVariantNumeric: "tabular-nums",
              color: tx.amount < 0 ? T.ink : T.green,
              minWidth: 90,
              textAlign: "right",
            }}
          >
            {tx.amount < 0 ? "−" : "+"}
            {gbp(tx.amount)}
          </span>
        </div>
      ))}
      {status === "CanLoadMore" && (
        <div style={{ marginTop: 14 }}>
          <GhostButton onClick={() => loadMore(40)}>Load more</GhostButton>
        </div>
      )}
      {status === "LoadingMore" && <div style={{ fontSize: 13, color: T.dim, marginTop: 14 }}>Loading…</div>}
    </Panel>
  );
}
