export const DEFAULT_CONTRIBUTION = 8000;
export const CONTRIBUTION = DEFAULT_CONTRIBUTION;
export const MIN_CONTRIBUTION = 500;
export const MAX_CONTRIBUTION = 5000000;
export const CONTRIBUTION_SETTING_KEY = "monthly_contribution";
export const NU_KEY = "@bbo194";

const copFormatter = new Intl.NumberFormat("es-CO", {
  style: "currency",
  currency: "COP",
  maximumFractionDigits: 0,
});

const plainFormatter = new Intl.NumberFormat("es-CO", {
  maximumFractionDigits: 0,
});

export function formatCOP(amount: number) {
  return copFormatter.format(amount);
}

export function formatAmount(amount: number) {
  return plainFormatter.format(amount);
}

export function parseContribution(value: unknown): number | null {
  const num = typeof value === "number" ? value : Number(String(value ?? "").trim());
  if (!Number.isInteger(num) || num < MIN_CONTRIBUTION || num > MAX_CONTRIBUTION) {
    return null;
  }
  return num;
}

export function resolveReportUnitAmount(report: { unit_amount?: number | null }, fallback: number) {
  const val = Number(report.unit_amount);
  return Number.isFinite(val) && val > 0 ? val : fallback;
}
