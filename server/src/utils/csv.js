/**
 * Escape spreadsheet cell values to defend against formula injection (=, +, -, @, tab, CR).
 */
export function escapeCsvCell(value) {
  const str = String(value ?? "");
  const safe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  return `"${safe.replace(/"/g, '""')}"`;
}

export function toCsvBuffer(columns, rows) {
  const lines = [columns, ...rows].map((row) =>
    row.map(escapeCsvCell).join(","),
  );
  return Buffer.from(`\uFEFF${lines.join("\r\n")}`, "utf8");
}
