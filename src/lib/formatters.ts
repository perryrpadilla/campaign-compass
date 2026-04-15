export function formatNumber(n: number | undefined | null): string {
  if (n == null) return "0";
  return n.toLocaleString("en-US");
}

export function formatCurrency(n: number | undefined | null): string {
  if (n == null) return "$0.00";
  return "$" + n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export function formatCurrency(n: number): string {
  return "$" + n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export function formatPercent(n: number): string {
  return (n * 100).toFixed(1) + "%";
}
