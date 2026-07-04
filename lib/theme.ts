// Design tokens from the prototype — do not change.
export const T = {
  bg: "#0C0E13",
  panel: "#12151D",
  panelUp: "#181C27",
  line: "#232837",
  ink: "#E9E6DC",
  dim: "#8A8FA3",
  gold: "#C9A961",
  green: "#7FB58A",
  red: "#C96A6A",
} as const;

export const gbp = (n: number): string =>
  "£" + Math.abs(n).toLocaleString("en-GB", { maximumFractionDigits: 2 });
