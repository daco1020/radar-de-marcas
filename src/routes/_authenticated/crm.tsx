import { createFileRoute, redirect } from "@tanstack/react-router";

// Short, memorable address for the Traffic & usage dashboard.
export const Route = createFileRoute("/_authenticated/crm")({
  beforeLoad: () => {
    throw redirect({ to: "/admin", replace: true });
  },
});
