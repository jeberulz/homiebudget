const MONTH_NAMES = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

// "2026-02" → "Feb 26"
export function monthLabel(month: string): string {
  const name = MONTH_NAMES[Number(month.slice(5, 7)) - 1] ?? "?";
  return `${name} ${month.slice(2, 4)}`;
}

// "2026-02-05" → "05 Feb"
export function shortDate(isoDate: string): string {
  const name = MONTH_NAMES[Number(isoDate.slice(5, 7)) - 1] ?? "?";
  return `${isoDate.slice(8, 10)} ${name}`;
}

export function signedGbp(n: number): string {
  const abs = "£" + Math.abs(n).toLocaleString("en-GB", { maximumFractionDigits: 0 });
  return (n < 0 ? "−" : "+") + abs;
}
