import { STATUS_LABEL } from "@/lib/format";
import { cn } from "@/lib/utils";

const STYLE: Record<string, [string, string]> = {
  queued: ["border-foreground/12 text-muted-foreground", "bg-[#9aa1a9]"],
  running: ["border-progress/30 bg-progress/10 text-progress", "bg-progress pulse-soft"],
  done: ["border-primary/30 bg-primary/10 text-primary", "bg-primary"],
  error: ["border-destructive/30 bg-destructive/10 text-destructive", "bg-destructive"],
};
export function StatusBadge({ status }: { status: string }) {
  const [caja, punto] = STYLE[status] ?? STYLE["queued"]!;
  return (
    <span
      className={cn(
        "inline-flex h-6 items-center gap-1.5 rounded-full border px-2.5 text-xs font-medium whitespace-nowrap",
        caja,
      )}
    >
      <span className={cn("size-1.5 rounded-full", punto)} aria-hidden />
      {STATUS_LABEL[status] ?? status}
    </span>
  );
}
