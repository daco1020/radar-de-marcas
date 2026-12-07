import type { HTMLAttributes, MouseEvent } from "react";
import { cn } from "@/lib/utils";

/** Bloque con el brillo que sigue al mouse, igual que en la landing. */
export function Tile({ className, onMouseMove, ...props }: HTMLAttributes<HTMLDivElement>) {
  function mover(e: MouseEvent<HTMLDivElement>) {
    const r = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty("--mx", `${e.clientX - r.left}px`);
    e.currentTarget.style.setProperty("--my", `${e.clientY - r.top}px`);
    onMouseMove?.(e);
  }
  return <div onMouseMove={mover} className={cn("tile", className)} {...props} />;
}
