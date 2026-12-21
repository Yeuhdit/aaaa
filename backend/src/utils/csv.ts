/**
 * Safe CSV builder: escapes formula injection (=, +, -, @ leading chars),
 * quotes/escapes cells containing delimiters or newlines, and prefixes a
 * UTF-8 BOM so Excel opens Hebrew text correctly.
 */

function escapeCell(value: unknown): string {
  let s = value === null || value === undefined ? '' : String(value);
  // Prevent CSV formula injection in Excel
  if (/^[=+\-@\t\r]/.test(s)) {
    s = `'${s}`;
  }
  if (s.includes('"') || s.includes(',') || s.includes('\n') || s.includes('\r')) {
    s = `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export function buildCsv(headers: string[], rows: unknown[][]): string {
  const lines = [headers.map(escapeCell).join(',')];
  for (const row of rows) {
    lines.push(row.map(escapeCell).join(','));
  }
  return `\uFEFF${lines.join('\r\n')}`;
}
