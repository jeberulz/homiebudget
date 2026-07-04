// Generates samples/natwest-9months.csv — a synthetic 9-month statement in
// NatWest export format, shaped on the real statement the prototype was built
// from (same merchants, amounts and month-by-month patterns: Komal K absent in
// Nov/Feb/May/Jun, February salary slipping to 2 March, the Leeds DD becoming
// a manual "Tammy Oluyori" payment from March, Octopus price changes, etc.)
//
// Run: npx tsx scripts/generate-statement.ts

import { writeFileSync } from "fs";

type Row = { d: string; t: string; n: string; v: number };
const rows: Row[] = [];
const add = (d: string, t: string, n: string, v: number) => rows.push({ d, t, n, v });

const eachMonth = (mm: string, yy: string, opts: { santander?: boolean; accord?: boolean }) => {
  if (opts.santander !== false) add(`05/${mm}/${yy}`, "D/D", "SANTANDER MORTGAGE", -1436.08);
  if (opts.accord !== false) add(`05/${mm}/${yy}`, "D/D", "ACCORD MORTGAGES", -726.17);
  add(`04/${mm}/${yy}`, "D/D", "LAND ROVER FS", -384.96);
  add(`01/${mm}/${yy}`, "D/D", "PLANMYSERVICE LLP", -53.46);
  add(`02/${mm}/${yy}`, "D/D", "STARLING MEMBERSHIP", -9.99);
  add(`26/${mm}/${yy}`, "CHG", "ACCOUNT FEE", -2.0);
};

// ——— Oct 2025 (partial month — record starts 06/10) ———
add("06/10/2025", "D/D", "ACCORD MORTGAGES", -726.17);
add("06/10/2025", "D/D", "LEEDS BUILDING SOC", -472.14);
add("06/10/2025", "D/D", "LAND ROVER FS", -384.96);
add("07/10/2025", "TFR", "To A/C 77540166", -650.0);
add("09/10/2025", "OTR", "VICTORIA BANJO", -190.0);
add("28/10/2025", "TFR", "To A/C 77540166", -100.0);
add("12/10/2025", "POS", "TESCO PFS 3327 , MANCHESTER", -40.0);
add("20/10/2025", "POS", "ASDA PETROL 4425 , SALFORD", -32.17);
add("15/10/2025", "POS", "TESCO STORES 6512 , SALFORD", -35.2);
add("22/10/2025", "POS", "CO-OP GROUP 070635 , SALFORD", -26.27);
add("01/10/2025", "D/D", "OCTOPUS ENERGY", -54.83);
add("15/10/2025", "D/D", "NATWEST INVEST", -50.0);
add("01/10/2025", "D/D", "PLANMYSERVICE LLP", -53.46);
add("02/10/2025", "D/D", "STARLING MEMBERSHIP", -9.99);
add("26/10/2025", "CHG", "ACCOUNT FEE", -2.0);
add("09/10/2025", "BAC", "KOMAL K RENT", 1350.0);
add("28/10/2025", "BAC", "ISEGHOHI J SALARY", 2600.0);
add("28/10/2025", "BAC", "OLUYORI TI SALARY", 1200.0);

// ——— Nov 2025 (red: no Komal K) ———
eachMonth("11", "2025", {});
add("05/11/2025", "D/D", "LEEDS BUILDING SOC", -472.14);
add("03/11/2025", "DPC", "CITY OF SALFORD", -295.0);
add("07/11/2025", "TFR", "To A/C 77540166", -595.0);
add("01/11/2025", "D/D", "OCTOPUS ENERGY", -216.51);
add("10/11/2025", "D/D", "UNITED UTILITIES WATER", -54.83);
add("12/11/2025", "POS", "QUALITY CLEAN SERVICES", -72.0);
add("08/11/2025", "POS", "TESCO STORES 6512 , SALFORD", -112.4);
add("14/11/2025", "POS", "ALDI 775 , PENDLETON", -96.13);
add("21/11/2025", "POS", "LIDL GB M/CR , MANCHESTER", -78.4);
add("25/11/2025", "POS", "CO-OP GROUP 070635 , SALFORD", -48.45);
add("11/11/2025", "POS", "TESCO PFS 3327 , MANCHESTER", -72.97);
add("18/11/2025", "POS", "BOOTS 1663 , SALFORD", -46.04);
add("28/11/2025", "BAC", "ISEGHOHI J SALARY", 2600.0);
add("28/11/2025", "BAC", "OLUYORI TI SALARY", 1200.0);

// ——— Dec 2025 (green: double Komal K) ———
eachMonth("12", "2025", {});
add("05/12/2025", "D/D", "LEEDS BUILDING SOC", -472.14);
add("02/12/2025", "DPC", "CITY OF SALFORD", -295.0);
add("07/12/2025", "TFR", "To A/C 77540166", -280.0);
add("01/12/2025", "OTR", "VICTORIA BANJO", -250.0);
add("01/12/2025", "D/D", "OCTOPUS ENERGY", -216.51);
add("10/12/2025", "D/D", "UNITED UTILITIES WATER", -54.83);
add("15/12/2025", "D/D", "NATWEST INVEST", -100.0);
add("12/12/2025", "POS", "QUALITY CLEAN SERVICES", -72.0);
add("06/12/2025", "POS", "TESCO STORES 6512 , SALFORD", -134.6);
add("13/12/2025", "POS", "ALDI 775 , PENDLETON", -102.88);
add("20/12/2025", "POS", "TESCO STORES 6512 , SALFORD", -98.2);
add("23/12/2025", "POS", "LIDL GB M/CR , MANCHESTER", -54.32);
add("28/12/2025", "POS", "CO-OP GROUP 070635 , SALFORD", -24.22);
add("09/12/2025", "POS", "TESCO PFS 3327 , MANCHESTER", -75.15);
add("18/12/2025", "POS", "GREGGS PLC 1234 , MANCHESTER", -9.9);
add("01/12/2025", "BAC", "KOMAL K RENT", 1350.0);
add("28/12/2025", "BAC", "ISEGHOHI J SALARY", 2600.0);
add("28/12/2025", "BAC", "OLUYORI TI SALARY", 1200.0);
add("31/12/2025", "BAC", "KOMAL K RENT", 1350.0);

// ——— Jan 2026 (near flat) ———
eachMonth("01", "2026", {});
add("05/01/2026", "D/D", "LEEDS BUILDING SOC", -472.14);
add("05/01/2026", "D/D", "LAND ROVER FS", -60.0); // one-off top-up (444.96 total car finance)
add("02/01/2026", "DPC", "CITY OF SALFORD", -295.0);
add("05/01/2026", "TFR", "To A/C 77540166", -610.0);
add("20/01/2026", "TFR", "To A/C 77540166", -253.0);
add("09/01/2026", "OTR", "VICTORIA BANJO", -250.0);
add("01/01/2026", "D/D", "OCTOPUS ENERGY", -216.51);
add("10/01/2026", "D/D", "UNITED UTILITIES WATER", -51.99);
add("05/01/2026", "POS", "QUALITY CLEAN SERVICES", -72.0);
add("19/01/2026", "POS", "QUALITY CLEAN SERVICES", -72.0);
add("08/01/2026", "POS", "TESCO STORES 6512 , SALFORD", -118.3);
add("17/01/2026", "POS", "ALDI 775 , PENDLETON", -89.0);
add("24/01/2026", "POS", "CO-OP GROUP 070635 , SALFORD", -44.0);
add("11/01/2026", "POS", "TESCO PFS 3327 , MANCHESTER", -75.86);
add("02/01/2026", "BAC", "KOMAL K RENT", 1350.0);
add("28/01/2026", "BAC", "ISEGHOHI J SALARY", 2600.0);
add("28/01/2026", "BAC", "OLUYORI TI SALARY", 1200.0);

// ——— Feb 2026 (the bad one: salaries slip to 2 March) ———
eachMonth("02", "2026", {});
add("05/02/2026", "D/D", "LEEDS BUILDING SOC", -472.14);
add("02/02/2026", "DPC", "CITY OF SALFORD", -295.0);
add("03/02/2026", "TFR", "To A/C 77540166", -311.0);
add("09/02/2026", "OTR", "VICTORIA BANJO", -215.0);
add("01/02/2026", "D/D", "OCTOPUS ENERGY", -218.61);
add("10/02/2026", "D/D", "UNITED UTILITIES WATER", -54.83);
add("15/02/2026", "D/D", "NATWEST INVEST", -50.0);
add("07/02/2026", "POS", "TESCO STORES 6512 , SALFORD", -124.5);
add("14/02/2026", "POS", "ALDI 775 , PENDLETON", -108.9);
add("18/02/2026", "POS", "MOTHERLAND STORES LTD , MANCHESTER", -92.3);
add("21/02/2026", "POS", "LIDL GB M/CR , MANCHESTER", -60.17);
add("24/02/2026", "POS", "CO-OP GROUP 070635 , SALFORD", -28.0);
add("09/02/2026", "POS", "TESCO PFS 3327 , MANCHESTER", -65.81);
add("11/02/2026", "POS", "BOOTS 1663 , SALFORD", -33.08);
add("19/02/2026", "POS", "GREGGS PLC 1234 , MANCHESTER", -9.3);
add("22/02/2026", "POS", "WOK2GO , SALFORD", -9.3);
add("16/02/2026", "BAC", "OLUYORI TI SALARY", 1200.0);

// ——— Mar 2026 (green only because Feb's income landed here) ———
add("05/03/2026", "D/D", "SANTANDER MORTGAGE", -1436.08);
add("05/03/2026", "D/D", "ACCORD MORTGAGES", -726.18);
add("09/03/2026", "OTR", "Tammy Oluyori", -472.14); // Leeds DD gone — now paid manually
add("04/03/2026", "D/D", "LAND ROVER FS", -384.96);
add("02/03/2026", "DPC", "CITY OF SALFORD", -295.0);
add("09/03/2026", "TFR", "To A/C 77540166", -650.0);
add("12/03/2026", "OTR", "VICTORIA BANJO", -130.0);
add("01/03/2026", "D/D", "OCTOPUS ENERGY", -218.61);
add("10/03/2026", "D/D", "UNITED UTILITIES WATER", -54.83);
add("15/03/2026", "D/D", "NATWEST INVEST", -100.0);
add("01/03/2026", "D/D", "PLANMYSERVICE LLP", -53.46);
add("02/03/2026", "D/D", "STARLING MEMBERSHIP", -9.99);
add("26/03/2026", "CHG", "ACCOUNT FEE", -4.0);
add("07/03/2026", "POS", "TESCO STORES 6512 , SALFORD", -142.2);
add("13/03/2026", "POS", "ALDI 775 , PENDLETON", -120.66);
add("16/03/2026", "POS", "MOTHERLAND STORES LTD , MANCHESTER", -88.4);
add("20/03/2026", "POS", "TESCO STORES 6512 , SALFORD", -76.5);
add("25/03/2026", "POS", "LIDL GB M/CR , MANCHESTER", -58.4);
add("28/03/2026", "POS", "CO-OP GROUP 070635 , SALFORD", -40.0);
add("11/03/2026", "POS", "TESCO PFS 3327 , MANCHESTER", -63.09);
add("14/03/2026", "POS", "B&M RETAIL , SALFORD", -65.3);
add("22/03/2026", "POS", "POUNDLAND 5561 , MANCHESTER", -66.0);
add("15/03/2026", "POS", "GREGGS PLC 1234 , MANCHESTER", -12.45);
add("23/03/2026", "POS", "WOK2GO , SALFORD", -19.0);
add("18/03/2026", "POS", "BOOTS 1663 , SALFORD", -36.47);
add("02/03/2026", "BAC", "ISEGHOHI J SALARY", 2600.0); // February's, late
add("02/03/2026", "BAC", "KOMAL K RENT", 1350.0); // February's, late
add("28/03/2026", "BAC", "ISEGHOHI J SALARY", 2600.0);
add("28/03/2026", "BAC", "KOMAL K RENT", 1350.0);
add("28/03/2026", "BAC", "OLUYORI TI SALARY", 1200.0);

// ——— Apr 2026 (−£44 despite £5,452 in) ———
add("07/04/2026", "D/D", "SANTANDER MORTGAGE", -1436.08);
add("07/04/2026", "D/D", "ACCORD MORTGAGES", -726.18);
add("08/04/2026", "OTR", "Tammy Oluyori", -472.14);
add("07/04/2026", "D/D", "LAND ROVER FS", -384.96);
add("01/04/2026", "DPC", "CITY OF SALFORD", -315.54);
add("08/04/2026", "TFR", "To A/C 77540166", -650.0);
add("14/04/2026", "OTR", "VICTORIA BANJO", -90.0);
add("01/04/2026", "D/D", "OCTOPUS ENERGY", -218.61);
add("10/04/2026", "D/D", "UNITED UTILITIES WATER", -54.83);
add("15/04/2026", "D/D", "NATWEST INVEST", -50.0);
add("01/04/2026", "D/D", "PLANMYSERVICE LLP", -53.46);
add("02/04/2026", "D/D", "STARLING MEMBERSHIP", -9.99);
add("26/04/2026", "CHG", "ACCOUNT FEE", -2.0);
add("04/04/2026", "POS", "TESCO STORES 6512 , SALFORD", -138.7);
add("11/04/2026", "POS", "MOTHERLAND STORES LTD , MANCHESTER", -106.0);
add("15/04/2026", "POS", "ALDI 775 , PENDLETON", -122.42);
add("19/04/2026", "POS", "TESCO STORES 6512 , SALFORD", -95.3);
add("24/04/2026", "POS", "LIDL GB M/CR , MANCHESTER", -84.0);
add("28/04/2026", "POS", "CO-OP GROUP 070635 , SALFORD", -42.0);
add("06/04/2026", "POS", "MFG QUEENS , MANCHESTER", -91.01);
add("12/04/2026", "POS", "QUALITY CLEAN SERVICES", -72.0);
add("09/04/2026", "POS", "BOOTS 1663 , SALFORD", -96.52);
add("16/04/2026", "POS", "B&M RETAIL , SALFORD", -70.9);
add("21/04/2026", "POS", "POUNDLAND 5561 , MANCHESTER", -65.07);
add("01/04/2026", "BAC", "KOMAL K RENT", 1350.0);
add("15/04/2026", "BAC", "ISEGHOHI J EXPENSES", 200.0);
add("20/04/2026", "TFR", "From A/C 77540166", 100.0);
add("28/04/2026", "BAC", "ISEGHOHI J SALARY", 2600.0);
add("28/04/2026", "BAC", "OLUYORI TI SALARY", 1200.0);

// ——— May 2026 (red: no Komal K; £3,415 out on the 5th alone) ———
add("05/05/2026", "D/D", "SANTANDER MORTGAGE", -1436.08);
add("05/05/2026", "D/D", "ACCORD MORTGAGES", -726.18);
add("05/05/2026", "OTR", "Tammy Oluyori", -472.14);
add("05/05/2026", "D/D", "LAND ROVER FS", -384.96);
add("01/05/2026", "DPC", "CITY OF SALFORD", -312.0);
add("05/05/2026", "TFR", "To A/C 77540166", -700.0);
add("01/05/2026", "D/D", "OCTOPUS ENERGY", -218.61);
add("10/05/2026", "D/D", "UNITED UTILITIES WATER", -54.83);
add("01/05/2026", "D/D", "PLANMYSERVICE LLP", -53.46);
add("02/05/2026", "D/D", "STARLING MEMBERSHIP", -9.99);
add("26/05/2026", "CHG", "ACCOUNT FEE", -2.0);
add("03/05/2026", "POS", "TESCO STORES 6512 , SALFORD", -110.2);
add("10/05/2026", "POS", "ALDI 775 , PENDLETON", -98.67);
add("17/05/2026", "POS", "LIDL GB M/CR , MANCHESTER", -84.0);
add("23/05/2026", "POS", "TESCO STORES 6512 , SALFORD", -62.0);
add("28/05/2026", "POS", "CO-OP GROUP 070635 , SALFORD", -28.0);
add("08/05/2026", "POS", "TESCO PFS 3327 , MANCHESTER", -68.53);
add("19/05/2026", "POS", "MFG QUEENS , MANCHESTER", -60.0);
add("12/05/2026", "POS", "QUALITY CLEAN SERVICES", -72.0);
add("15/05/2026", "POS", "BOOTS 1663 , SALFORD", -26.68);
add("20/05/2026", "POS", "B&M RETAIL , SALFORD", -55.0);
add("24/05/2026", "POS", "POUNDLAND 5561 , MANCHESTER", -45.14);
add("21/05/2026", "POS", "WOK2GO , SALFORD", -3.55);
add("01/05/2026", "BAC", "ISEGHOHI J SALARY", 2600.0);
add("28/05/2026", "BAC", "OLUYORI TI SALARY", 1200.0);

// ——— Jun 2026 (lean: no Accord, no Komal K, slightly red) ———
add("05/06/2026", "D/D", "SANTANDER MORTGAGE", -1436.08);
add("04/06/2026", "D/D", "LAND ROVER FS", -384.96);
add("01/06/2026", "DPC", "CITY OF SALFORD", -312.0);
add("15/06/2026", "TFR", "To A/C 77540166", -600.0);
add("26/06/2026", "TFR", "To A/C 77540166", -200.0);
add("01/06/2026", "D/D", "OCTOPUS ENERGY", -216.51);
add("10/06/2026", "D/D", "UNITED UTILITIES WATER", -56.93);
add("15/06/2026", "D/D", "NATWEST INVEST", -100.0);
add("01/06/2026", "D/D", "PLANMYSERVICE LLP", -53.46);
add("02/06/2026", "D/D", "STARLING MEMBERSHIP", -9.99);
add("26/06/2026", "CHG", "ACCOUNT FEE", -2.0);
add("06/06/2026", "POS", "TESCO STORES 6512 , SALFORD", -118.3);
add("12/06/2026", "POS", "ALDI 775 , PENDLETON", -104.22);
add("18/06/2026", "POS", "LIDL GB M/CR , MANCHESTER", -92.05);
add("22/06/2026", "POS", "TESCO STORES 6512 , SALFORD", -74.0);
add("27/06/2026", "POS", "CO-OP GROUP 070635 , SALFORD", -47.0);
add("14/06/2026", "POS", "B&M RETAIL , SALFORD", -35.91);
add("20/06/2026", "POS", "GREGGS PLC 1234 , MANCHESTER", -9.3);
add("24/06/2026", "POS", "BOOTS 1663 , SALFORD", -8.78);
add("28/06/2026", "BAC", "ISEGHOHI J SALARY", 2600.0);
add("28/06/2026", "BAC", "OLUYORI TI SALARY", 1200.0);

// ——— Jul 2026 (in-progress month: fixed bills only, no income yet) ———
add("01/07/2026", "DPC", "CITY OF SALFORD", -312.0);
add("01/07/2026", "D/D", "OCTOPUS ENERGY", -216.51);
add("01/07/2026", "D/D", "PLANMYSERVICE LLP", -53.46);
add("02/07/2026", "D/D", "STARLING MEMBERSHIP", -9.99);
add("01/07/2026", "POS", "BOOST JUICE BARS , MANCHESTER", -8.75);

// ——— Emit CSV ———
const toIso = (d: string) => `${d.slice(6)}-${d.slice(3, 5)}-${d.slice(0, 2)}`;
rows.sort((a, b) => toIso(a.d).localeCompare(toIso(b.d)));

const lines = ["Date, Type, Description, Value, Balance, Account Name, Account Number"];
for (const r of rows) {
  lines.push(
    `${r.d},${r.t},"'${r.n}","${r.v.toFixed(2)}","0.00","'JOINT ACCOUNT","'601234-12345678"`,
  );
}
writeFileSync("samples/natwest-9months.csv", lines.join("\n") + "\n");

const totalIn = rows.filter((r) => r.v > 0).reduce((s, r) => s + r.v, 0);
const totalOut = rows.filter((r) => r.v < 0).reduce((s, r) => s + -r.v, 0);
console.log(`wrote ${rows.length} rows · in £${totalIn.toFixed(2)} · out £${totalOut.toFixed(2)}`);
