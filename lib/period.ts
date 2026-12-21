export function bogotaDate(now: Date = new Date()) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Bogota",
    year: "numeric",
    month: "numeric",
    day: "numeric",
  }).formatToParts(now);
  const n = (k: string) => Number(parts.find((p) => p.type === k)?.value);
  return { year: n("year"), month: n("month"), day: n("day") };
}

function periodFromDate(d: Date) {
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
}

export function periodNow(now: Date = new Date()) {
  const { year, month, day } = bogotaDate(now);
  return periodFromDate(new Date(Date.UTC(year, month - 1 - (day < 21 ? 1 : 0), 21)));
}

export function nextPeriod(period: string) {
  const [y, m] = period.split("-").map(Number);
  return periodFromDate(new Date(Date.UTC(y, m, 21)));
}

export function labelPeriod(p: string) {
  const [y, m] = p.split("-").map(Number);
  return new Intl.DateTimeFormat("es-CO", { month: "long", year: "numeric", timeZone: "UTC" }).format(
    new Date(Date.UTC(y, m - 1, 21)),
  );
}

export function nextRenewal(now: Date = new Date()) {
  const { year: y, month: m, day: d } = bogotaDate(now);
  const today = Date.UTC(y, m - 1, d);
  const next = new Date(Date.UTC(y, m - 1 + (d > 21 ? 1 : 0), 21));
  const previous = new Date(Date.UTC(next.getUTCFullYear(), next.getUTCMonth() - 1, 21));
  const days = Math.round((next.getTime() - today) / 86400000);
  const duration = Math.round((next.getTime() - previous.getTime()) / 86400000);
  const progress = Math.max(0, Math.min(100, Math.round((1 - days / duration) * 100)));
  return {
    days,
    progress,
    date: new Intl.DateTimeFormat("es-CO", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(
      next,
    ),
  };
}

export function coveredPeriods(start: string, months: number = 1) {
  const result = [start];
  for (let i = 1; i < Math.min(6, Math.max(1, months)); i++) {
    result.push(nextPeriod(result[result.length - 1]));
  }
  return result;
}

export function overlaps(a: string[], b: string[]) {
  return a.some((p) => b.includes(p));
}

export function rangeLabel(start: string, months: number = 1) {
  const periods = coveredPeriods(start, months);
  return periods.length === 1 ? labelPeriod(start) : `${labelPeriod(start)} – ${labelPeriod(periods[periods.length - 1])}`;
}

export function availableStarts(current: string) {
  const starts = [current];
  for (let i = 0; i < 6; i++) {
    starts.push(nextPeriod(starts[starts.length - 1]));
  }
  return starts;
}

export function isChristmasPayment(period: string, now: Date = new Date()) {
  const { year, month } = bogotaDate(now);
  return year === 2026 && month === 12 && period === "2026-12";
}

export function isHolidaySeason(now: Date = new Date()) {
  const { year, month } = bogotaDate(now);
  return year === 2026 && month === 12;
}
