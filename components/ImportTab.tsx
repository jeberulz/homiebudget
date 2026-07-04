"use client";

import { useMutation, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { useRef, useState } from "react";
import { T, gbp } from "@/lib/theme";
import { parseStatementCsv, ParseResult } from "@/lib/csv";
import { GoldButton, GhostButton, Panel, PanelLabel } from "./ui";

const BATCH_SIZE = 250;

type ImportSummary = {
  filename: string;
  inserted: number;
  skippedDuplicates: number;
  skippedLines: number;
  dateFrom: string;
  dateTo: string;
};

const fmtDate = (iso: string) =>
  iso ? new Date(iso + "T00:00:00").toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }) : "—";

export function ImportTab() {
  const begin = useMutation(api.imports.begin);
  const appendRows = useMutation(api.imports.appendRows);
  const finalize = useMutation(api.imports.finalize);
  const pastImports = useQuery(api.imports.list);

  const [filename, setFilename] = useState<string | null>(null);
  const [parsed, setParsed] = useState<ParseResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [importing, setImporting] = useState(false);
  const [summary, setSummary] = useState<ImportSummary | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const handleFile = async (file: File) => {
    setError(null);
    setSummary(null);
    try {
      const text = await file.text();
      const result = parseStatementCsv(text);
      if (result.rows.length === 0) {
        setError("No transactions found. Expected a NatWest CSV with Date, Description and Value columns.");
        setParsed(null);
        setFilename(null);
        return;
      }
      setFilename(file.name);
      setParsed(result);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not read file");
    }
  };

  const runImport = async () => {
    if (!parsed || !filename) return;
    setImporting(true);
    setError(null);
    try {
      const importId = await begin({ filename });
      let inserted = 0;
      let skipped = 0;
      for (let i = 0; i < parsed.rows.length; i += BATCH_SIZE) {
        const batch = parsed.rows.slice(i, i + BATCH_SIZE);
        const res = await appendRows({ importId, rows: batch });
        inserted += res.inserted;
        skipped += res.skipped;
      }
      await finalize({ importId, dateFrom: parsed.dateFrom, dateTo: parsed.dateTo });
      setSummary({
        filename,
        inserted,
        skippedDuplicates: skipped,
        skippedLines: parsed.skippedLines,
        dateFrom: parsed.dateFrom,
        dateTo: parsed.dateTo,
      });
      setParsed(null);
      setFilename(null);
      if (fileRef.current) fileRef.current.value = "";
    } catch (e) {
      setError(e instanceof Error ? e.message : "Import failed");
    } finally {
      setImporting(false);
    }
  };

  return (
    <>
      <Panel style={{ marginBottom: 14 }}>
        <PanelLabel>Upload statement CSV</PanelLabel>
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragOver(true);
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragOver(false);
            const file = e.dataTransfer.files[0];
            if (file) void handleFile(file);
          }}
          onClick={() => fileRef.current?.click()}
          style={{
            border: `1.5px dashed ${dragOver ? T.gold : T.line}`,
            borderRadius: 10,
            padding: "34px 20px",
            textAlign: "center",
            cursor: "pointer",
            background: dragOver ? `${T.gold}0D` : T.panelUp,
            transition: "border-color 120ms, background 120ms",
          }}
        >
          <div style={{ fontSize: 14, marginBottom: 4 }}>
            Drop a NatWest CSV export here, or <span style={{ color: T.gold }}>browse</span>
          </div>
          <div style={{ fontSize: 12, color: T.dim }}>
            Date, Type, Description, Value… — re-uploads are safe, duplicates are skipped
          </div>
          <input
            ref={fileRef}
            type="file"
            accept=".csv,text/csv"
            style={{ display: "none" }}
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) void handleFile(file);
            }}
          />
        </div>

        {error && (
          <div style={{ marginTop: 12, fontSize: 13, color: T.red, paddingLeft: 14, borderLeft: `2px solid ${T.red}55` }}>
            {error}
          </div>
        )}

        {parsed && filename && (
          <div style={{ marginTop: 16 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10, marginBottom: 12 }}>
              <div style={{ fontSize: 13 }}>
                <span style={{ color: T.gold, fontWeight: 600 }}>{filename}</span>
                <span style={{ color: T.dim }}>
                  {" "}
                  — {parsed.rows.length} rows parsed
                  {parsed.skippedLines > 0 && `, ${parsed.skippedLines} unparseable skipped`} ·{" "}
                  {fmtDate(parsed.dateFrom)} → {fmtDate(parsed.dateTo)}
                </span>
              </div>
              <div style={{ display: "flex", gap: 8 }}>
                <GhostButton
                  onClick={() => {
                    setParsed(null);
                    setFilename(null);
                    if (fileRef.current) fileRef.current.value = "";
                  }}
                  disabled={importing}
                >
                  Cancel
                </GhostButton>
                <GoldButton onClick={() => void runImport()} disabled={importing}>
                  {importing ? "Importing…" : `Import ${parsed.rows.length} transactions`}
                </GoldButton>
              </div>
            </div>
            <div style={{ maxHeight: 220, overflowY: "auto", border: `1px solid ${T.line}`, borderRadius: 10 }}>
              {parsed.rows.slice(0, 30).map((r, i) => (
                <div
                  key={i}
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    gap: 12,
                    fontSize: 12.5,
                    padding: "7px 12px",
                    borderBottom: `1px solid ${T.line}`,
                  }}
                >
                  <span style={{ color: T.dim, fontVariantNumeric: "tabular-nums", minWidth: 78 }}>{r.date}</span>
                  <span style={{ flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                    {r.description}
                  </span>
                  <span style={{ fontVariantNumeric: "tabular-nums", color: r.amount < 0 ? T.ink : T.green }}>
                    {r.amount < 0 ? "−" : "+"}
                    {gbp(r.amount)}
                  </span>
                </div>
              ))}
              {parsed.rows.length > 30 && (
                <div style={{ fontSize: 12, color: T.dim, padding: "8px 12px" }}>
                  …and {parsed.rows.length - 30} more
                </div>
              )}
            </div>
          </div>
        )}

        {summary && (
          <div style={{ marginTop: 16, paddingLeft: 14, borderLeft: `2px solid ${T.green}55` }}>
            <div style={{ fontSize: 14, fontWeight: 600, color: T.green }}>Import complete — {summary.filename}</div>
            <div style={{ fontSize: 13, color: T.dim, marginTop: 4, lineHeight: 1.6 }}>
              {summary.inserted} inserted · {summary.skippedDuplicates} duplicates skipped
              {summary.skippedLines > 0 && ` · ${summary.skippedLines} unparseable lines`} ·{" "}
              {fmtDate(summary.dateFrom)} → {fmtDate(summary.dateTo)}
            </div>
          </div>
        )}
      </Panel>

      <Panel>
        <PanelLabel>Past imports</PanelLabel>
        {pastImports === undefined && <div style={{ fontSize: 13, color: T.dim }}>Loading…</div>}
        {pastImports?.length === 0 && <div style={{ fontSize: 13, color: T.dim }}>Nothing imported yet.</div>}
        {pastImports?.map((imp) => (
          <div
            key={imp._id}
            style={{
              display: "flex",
              justifyContent: "space-between",
              gap: 12,
              flexWrap: "wrap",
              fontSize: 13,
              padding: "9px 0",
              borderBottom: `1px solid ${T.line}`,
            }}
          >
            <span>
              {imp.filename}
              {imp.status === "pending" && (
                <span style={{ color: T.dim, fontSize: 11, marginLeft: 8, border: `1px solid ${T.line}`, borderRadius: 6, padding: "1px 6px" }}>
                  incomplete
                </span>
              )}
            </span>
            <span style={{ color: T.dim, fontVariantNumeric: "tabular-nums" }}>
              {imp.txCount} tx · {imp.skippedDuplicates} dupes · {fmtDate(imp.dateFrom)} → {fmtDate(imp.dateTo)}
            </span>
          </div>
        ))}
      </Panel>
    </>
  );
}
