import { createFileRoute } from "@tanstack/react-router";
import { AuthForm } from "@/components/AuthForm";

export const Route = createFileRoute("/login")({
  head: () => ({
    meta: [
      { title: "Log in · REA Marketing" },
      {
        name: "description",
        content: "Log in to REA Marketing to order competitor marketing reports.",
      },
      { property: "og:title", content: "Log in · REA Marketing" },
      { property: "og:description", content: "Marketing reports on competitor brands." },
    ],
  }),
  component: () => <AuthForm mode="login" />,
});
