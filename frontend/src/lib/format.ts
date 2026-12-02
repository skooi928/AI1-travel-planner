const myr = new Intl.NumberFormat("en-MY", {
  style: "currency",
  currency: "MYR",
  currencyDisplay: "narrowSymbol",
  maximumFractionDigits: 0,
});

const myrPrecise = new Intl.NumberFormat("en-MY", {
  style: "currency",
  currency: "MYR",
  currencyDisplay: "narrowSymbol",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/** RM 1,280 — the house format for every budget figure. */
export function money(value: number | null | undefined) {
  if (value === null || value === undefined || Number.isNaN(value)) return "RM —";
  return myr.format(value).replace("RM", "RM ");
}

export function moneyPrecise(value: number | null | undefined) {
  if (value === null || value === undefined || Number.isNaN(value)) return "RM —";
  return myrPrecise.format(value).replace("RM", "RM ");
}

export function percent(value: number) {
  return `${Math.round(value)}%`;
}

/** "09:30" or an ISO timestamp -> "9:30 am" */
export function clock(value: string | null | undefined) {
  if (!value) return "—";
  const match = /^(\d{1,2}):(\d{2})/.exec(value);
  if (!match) {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return value;
    return date.toLocaleTimeString("en-MY", {
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    });
  }
  const hour = Number(match[1]);
  const minute = match[2];
  const suffix = hour >= 12 ? "pm" : "am";
  const display = hour % 12 === 0 ? 12 : hour % 12;
  return `${display}:${minute} ${suffix}`;
}

export function hoursRange(open: string, close: string) {
  return `${clock(open)} – ${clock(close)}`;
}

export function duration(mins: number | null | undefined) {
  if (!mins || mins <= 0) return "—";
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  if (h && m) return `${h}h ${m}m`;
  if (h) return `${h}h`;
  return `${m}m`;
}

export function shortDate(value: string | null | undefined) {
  if (!value) return "—";
  const date = new Date(value.length <= 10 ? `${value}T00:00:00` : value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString("en-MY", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function dateRange(start?: string, end?: string) {
  if (!start && !end) return "Dates open";
  if (start && end) return `${shortDate(start)} → ${shortDate(end)}`;
  return shortDate(start ?? end);
}

export function isoDate(date: Date) {
  return date.toISOString().slice(0, 10);
}

export function todayIso() {
  return isoDate(new Date());
}

export function addDaysIso(base: string, days: number) {
  const date = new Date(`${base}T00:00:00`);
  date.setDate(date.getDate() + days);
  return isoDate(date);
}

export function initials(name: string | null | undefined) {
  if (!name) return "?";
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}
