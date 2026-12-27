// Round only for compact labels. Keep tiny quantities and mark approximations.
export function stockLabel(value) {
  if (value == null || value === "" || !Number.isFinite(Number(value))) return "—";
  const n = Number(value);
  const shown = Number(n.toFixed(3));
  if (n !== 0 && shown === 0) return String(n);
  return (Math.abs(n - shown) > 1e-9 ? "≈" : "") + String(shown);
}
