"use client";

import { useEffect, useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { T } from "@/lib/theme";
import { ImportTab } from "@/components/ImportTab";
import { ReviewTab } from "@/components/ReviewTab";
import { TransactionsTab } from "@/components/TransactionsTab";
import { RulesTab } from "@/components/RulesTab";
import { OverviewTab } from "@/components/OverviewTab";
import { MonthlyTab } from "@/components/MonthlyTab";
import { AlertsTab } from "@/components/AlertsTab";
import { RecurringTab } from "@/components/RecurringTab";

type Tab =
  | "overview"
  | "monthly"
  | "alerts"
  | "recurring"
  | "import"
  | "review"
  | "transactions"
  | "rules";

export default function Home() {
  const [tab, setTab] = useState<Tab>("overview");
  const ensureSeed = useMutation(api.seed.ensure);
  const stats = useQuery(api.transactions.stats);
  const reviewCount = useQuery(api.transactions.reviewQueueCount);

  useEffect(() => {
    void ensureSeed({});
  }, [ensureSeed]);

  const TabBtn = ({ id, children }: { id: Tab; children: React.ReactNode }) => (
    <button
      onClick={() => setTab(id)}
      style={{
        background: tab === id ? T.panelUp : "transparent",
        color: tab === id ? T.gold : T.dim,
        border: `1px solid ${tab === id ? T.line : "transparent"}`,
        borderRadius: 10,
        padding: "8px 16px",
        fontSize: 13,
        cursor: "pointer",
        fontFamily: "inherit",
        letterSpacing: "0.02em",
      }}
    >
      {children}
    </button>
  );

  return (
    <div style={{ minHeight: "100vh", background: T.bg, color: T.ink, padding: "28px 20px 60px" }}>
      <div style={{ maxWidth: 980, margin: "0 auto" }}>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "baseline",
            flexWrap: "wrap",
            gap: 8,
            marginBottom: 6,
          }}
        >
          <h1 style={{ fontSize: 26, fontWeight: 600, letterSpacing: "-0.02em", margin: 0 }}>
            Household <span style={{ color: T.gold }}>Ledger</span>
          </h1>
          <div style={{ fontSize: 12, color: T.dim, fontVariantNumeric: "tabular-nums" }}>
            {stats
              ? `${stats.total} transactions · ${stats.categorised} categorised · ${stats.uncategorised} to review`
              : "Loading…"}
          </div>
        </div>
        <div
          style={{
            height: 1,
            background: `linear-gradient(90deg, ${T.gold}66, transparent)`,
            marginBottom: 20,
          }}
        />

        <div style={{ display: "flex", gap: 8, marginBottom: 24, flexWrap: "wrap", alignItems: "center" }}>
          <TabBtn id="overview">Overview</TabBtn>
          <TabBtn id="monthly">Monthly</TabBtn>
          <TabBtn id="alerts">Alerts</TabBtn>
          <TabBtn id="recurring">Recurring</TabBtn>
          <TabBtn id="import">Import</TabBtn>
          <TabBtn id="review">
            Review queue
            {reviewCount !== undefined && reviewCount > 0 && (
              <span
                style={{
                  marginLeft: 8,
                  background: tab === "review" ? T.gold : T.panelUp,
                  color: tab === "review" ? "#14110A" : T.gold,
                  borderRadius: 8,
                  padding: "1px 7px",
                  fontSize: 11,
                  fontWeight: 600,
                  fontVariantNumeric: "tabular-nums",
                }}
              >
                {reviewCount}
              </span>
            )}
          </TabBtn>
          <TabBtn id="transactions">Transactions</TabBtn>
          <TabBtn id="rules">Rules</TabBtn>
        </div>

        {tab === "overview" && <OverviewTab />}
        {tab === "monthly" && <MonthlyTab />}
        {tab === "alerts" && <AlertsTab />}
        {tab === "recurring" && <RecurringTab />}
        {tab === "import" && <ImportTab />}
        {tab === "review" && <ReviewTab />}
        {tab === "transactions" && <TransactionsTab />}
        {tab === "rules" && <RulesTab />}
      </div>
    </div>
  );
}
