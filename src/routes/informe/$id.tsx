import { createFileRoute, redirect } from "@tanstack/react-router";

// Old Spanish URL for a report.
export const Route = createFileRoute("/informe/$id")({
  beforeLoad: ({ params }) => {
    throw redirect({ to: "/report/$id", params: { id: params.id }, replace: true });
  },
});
