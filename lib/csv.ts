// NatWest CSV statement parser.
//
// Expected export format:
//   Date, Type, Description, Value, Balance, Account Name, Account Number
// Dates are DD/MM/YYYY; descriptions often carry a leading apostrophe;
// values are quoted and may contain commas. A generic header with
// date/description/amount columns is also accepted.

export type ParsedRow = {
  date: string; // ISO YYYY-MM-DD
  description: string;
  amount: number; // negative = out
  type?: string;
  occurrence: number; // nth identical (date, description, amount) in this file
};

export type ParseResult = {
  rows: ParsedRow[];
  skippedLines: number;
  totalDataLines: number;
  dateFrom: string;
  dateTo: string;
};

const MONTHS: Record<string, string> = {
  jan: "01", feb: "02", mar: "03", apr: "04", may: "05", jun: "06",
  jul: "07", aug: "08", sep: "09", oct: "10", nov: "11", dec: "12",
};

function parseDate(raw: string): string | null {
  const s = raw.trim().replace(/^'+/, "");
  let m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/); // DD/MM/YYYY
  if (m) return `${m[3]}-${m[2]!.padStart(2, "0")}-${m[1]!.padStart(2, "0")}`;
  m = s.match(/^(\d{4})-(\d{2})-(\d{2})$/); // already ISO
  if (m) return s;
  m = s.match(/^(\d{1,2})\s+([A-Za-z]{3})\w*\s+(\d{4})$/); // DD MMM YYYY
  if (m) {
    const mo = MONTHS[m[2]!.toLowerCase()];
    if (mo) return `${m[3]}-${mo}-${m[1]!.padStart(2, "0")}`;
  }
  return null;
}

function parseAmount(raw: string): number | null {
  const s = raw.replace(/["'£\s,]/g, "").replace(/^−/, "-");
  if (s === "" || s === "-") return null;
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}

// Splits CSV text into records of fields, respecting quoted fields
// (including embedded commas and newlines).
function tokenise(text: string): string[][] {
  const records: string[][] = [];
  let field = "";
  let record: string[] = [];
  let inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      record.push(field);
      field = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && text[i + 1] === "\n") i++;
      record.push(field);
      field = "";
      if (record.some((f) => f.trim() !== "")) records.push(record);
      record = [];
    } else {
      field += ch;
    }
  }
  record.push(field);
  if (record.some((f) => f.trim() !== "")) records.push(record);
  return records;
}

function cleanDescription(raw: string): string {
  return raw.trim().replace(/^'+/, "").replace(/\s+/g, " ").trim();
}

export function parseStatementCsv(text: string): ParseResult {
  const records = tokenise(text);
  if (records.length === 0) {
    return { rows: [], skippedLines: 0, totalDataLines: 0, dateFrom: "", dateTo: "" };
  }

  // Column mapping: from header if present, else NatWest positional layout.
  let dateIdx = 0, typeIdx: number | null = 1, descIdx = 2, amountIdx = 3;
  let startAt = 0;
  const header = records[0]!.map((c) => c.trim().toLowerCase());
  const findCol = (...names: string[]) =>
    header.findIndex((h) => names.some((n) => h === n || h.startsWith(n)));
  const hDate = findCol("date");
  const hDesc = findCol("description", "narrative", "details");
  const hAmount = findCol("value", "amount");
  if (hDate >= 0 && hDesc >= 0 && hAmount >= 0) {
    dateIdx = hDate;
    descIdx = hDesc;
    amountIdx = hAmount;
    const hType = findCol("type");
    typeIdx = hType >= 0 ? hType : null;
    startAt = 1;
  }

  const rows: ParsedRow[] = [];
  let skippedLines = 0;
  const occurrenceCounter = new Map<string, number>();

  for (let i = startAt; i < records.length; i++) {
    const rec = records[i]!;
    const date = parseDate(rec[dateIdx] ?? "");
    const amount = parseAmount(rec[amountIdx] ?? "");
    const description = cleanDescription(rec[descIdx] ?? "");
    if (date === null || amount === null || description === "") {
      skippedLines += 1;
      continue;
    }
    const key = `${date}|${description}|${amount}`;
    const occurrence = occurrenceCounter.get(key) ?? 0;
    occurrenceCounter.set(key, occurrence + 1);
    const type = typeIdx !== null ? cleanDescription(rec[typeIdx] ?? "") || undefined : undefined;
    rows.push({ date, description, amount, type, occurrence });
  }

  const dates = rows.map((r) => r.date).sort();
  return {
    rows,
    skippedLines,
    totalDataLines: records.length - startAt,
    dateFrom: dates[0] ?? "",
    dateTo: dates[dates.length - 1] ?? "",
  };
}

// Suggests a rule pattern from a transaction description: strips reference
// numbers, dates and card-terminal noise, keeps the merchant-looking prefix.
export function suggestPattern(description: string): string {
  const cleaned = description
    .toUpperCase()
    .replace(/\b\d{2}[A-Z]{3}\d{2}\b/g, " ") // 04JUL26-style dates
    .replace(/\b\d{4,}\b/g, " ") // long reference numbers
    .replace(/\bVIA MOBILE\b|\bCONTACTLESS\b|\bREF\b.*$/g, " ")
    .replace(/[,]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  const words = cleaned.split(" ").filter((w) => w.length > 1);
  return words.slice(0, 3).join(" ").slice(0, 30).trim();
}
