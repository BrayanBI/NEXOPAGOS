export const CONTRIBUTION = 8000;
export const NU_KEY = "@bbo194";

const copFormatter = new Intl.NumberFormat("es-CO", {
  style: "currency",
  currency: "COP",
  maximumFractionDigits: 0,
});

export function formatCOP(amount: number) {
  return copFormatter.format(amount);
}
