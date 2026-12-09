import { createFileRoute, redirect } from "@tanstack/react-router";

// Old Spanish URL.
export const Route = createFileRoute("/confirmar")({
  beforeLoad: () => {
    throw redirect({ to: "/panel", replace: true });
  },
});
