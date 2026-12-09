import { createFileRoute } from "@tanstack/react-router";
import { AuthForm } from "@/components/AuthForm";

export const Route = createFileRoute("/signup")({
  head: () => ({
    meta: [
      { title: "Create account · REA Marketing" },
      {
        name: "description",
        content: "Create a REA Marketing account to order competitor marketing reports.",
      },
      { property: "og:title", content: "Create account · REA Marketing" },
      { property: "og:description", content: "Marketing reports on competitor brands." },
    ],
  }),
  component: () => <AuthForm mode="registro" />,
});
