"use client";

import { T } from "@/lib/theme";
import { CSSProperties, ReactNode } from "react";

export function Panel({ children, style }: { children: ReactNode; style?: CSSProperties }) {
  return (
    <div
      style={{
        background: T.panel,
        border: `1px solid ${T.line}`,
        borderRadius: 14,
        padding: 20,
        ...style,
      }}
    >
      {children}
    </div>
  );
}

export function PanelLabel({ children, tone }: { children: ReactNode; tone?: string }) {
  return (
    <div
      style={{
        fontSize: 12,
        color: tone ?? T.dim,
        letterSpacing: "0.08em",
        textTransform: "uppercase",
        marginBottom: 12,
      }}
    >
      {children}
    </div>
  );
}

export function Kpi({
  label,
  value,
  sub,
  tone,
}: {
  label: string;
  value: string;
  sub?: string;
  tone?: string;
}) {
  return (
    <div
      style={{
        background: T.panel,
        border: `1px solid ${T.line}`,
        borderRadius: 14,
        padding: "18px 20px",
        flex: 1,
        minWidth: 150,
      }}
    >
      <div
        style={{
          fontSize: 11,
          letterSpacing: "0.12em",
          textTransform: "uppercase",
          color: T.dim,
          marginBottom: 8,
        }}
      >
        {label}
      </div>
      <div
        style={{
          fontSize: 28,
          fontWeight: 600,
          color: tone ?? T.ink,
          fontVariantNumeric: "tabular-nums",
          letterSpacing: "-0.02em",
        }}
      >
        {value}
      </div>
      {sub && <div style={{ fontSize: 12, color: T.dim, marginTop: 6 }}>{sub}</div>}
    </div>
  );
}

export function GoldButton({
  children,
  onClick,
  disabled,
}: {
  children: ReactNode;
  onClick?: () => void;
  disabled?: boolean;
}) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      style={{
        background: disabled ? T.panelUp : T.gold,
        color: disabled ? T.dim : "#14110A",
        border: `1px solid ${disabled ? T.line : T.gold}`,
        borderRadius: 8,
        padding: "8px 16px",
        fontSize: 13,
        fontWeight: 600,
        cursor: disabled ? "default" : "pointer",
      }}
    >
      {children}
    </button>
  );
}

export function GhostButton({
  children,
  onClick,
  disabled,
}: {
  children: ReactNode;
  onClick?: () => void;
  disabled?: boolean;
}) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      style={{
        background: "transparent",
        color: disabled ? T.dim : T.ink,
        border: `1px solid ${T.line}`,
        borderRadius: 8,
        padding: "7px 14px",
        fontSize: 13,
        cursor: disabled ? "default" : "pointer",
      }}
    >
      {children}
    </button>
  );
}
