"use client";

import { ConvexProvider, ConvexReactClient } from "convex/react";
import { useMemo } from "react";
import { T } from "@/lib/theme";

export function Providers({ children }: { children: React.ReactNode }) {
  const url = process.env.NEXT_PUBLIC_CONVEX_URL;
  const client = useMemo(() => (url ? new ConvexReactClient(url) : null), [url]);

  if (!client) {
    return (
      <div style={{ minHeight: "100vh", display: "grid", placeItems: "center", padding: 24 }}>
        <div
          style={{
            background: T.panel,
            border: `1px solid ${T.line}`,
            borderRadius: 14,
            padding: 24,
            maxWidth: 520,
            fontSize: 14,
            lineHeight: 1.6,
          }}
        >
          <div style={{ color: T.gold, fontWeight: 600, marginBottom: 8 }}>Convex not configured</div>
          <div style={{ color: T.dim }}>
            Set <code style={{ color: T.ink }}>NEXT_PUBLIC_CONVEX_URL</code> in{" "}
            <code style={{ color: T.ink }}>.env.local</code> and run{" "}
            <code style={{ color: T.ink }}>npx convex dev</code>.
          </div>
        </div>
      </div>
    );
  }

  return <ConvexProvider client={client}>{children}</ConvexProvider>;
}
