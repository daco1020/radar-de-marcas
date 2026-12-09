import { createFileRoute, redirect } from "@tanstack/react-router";

// Old Spanish URL.
export const Route = createFileRoute("/registro")({
  beforeLoad: () => {
    throw redirect({ to: "/signup", replace: true });
  },
});
