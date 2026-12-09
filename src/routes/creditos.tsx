import { createFileRoute, redirect } from "@tanstack/react-router";

// Old Spanish URL. Kept so Bold checkouts started before the rename still return to the credits page.
export const Route = createFileRoute("/creditos")({
  beforeLoad: ({ search }) => {
    throw redirect({ to: "/credits", search: search as never, replace: true });
  },
});
