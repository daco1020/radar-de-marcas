export function miles(n: number | null | undefined): string {
  if (n == null) return "—";
  return Math.round(n)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}

export function cop(n: number | null | undefined): string {
  return n == null ? "—" : `COP ${miles(n)}`;
}

export function fecha(iso: string): string {
  return new Date(iso).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export function limpiarDominio(v: string): string {
  return v
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, "")
    .replace(/^www\./, "")
    .replace(/\/.*$/, "");
}

export const STATUS_LABEL: Record<string, string> = {
  queued: "Queued",
  running: "In progress",
  done: "Ready",
  error: "Failed",
};
