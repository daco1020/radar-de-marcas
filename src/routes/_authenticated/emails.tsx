import { createFileRoute } from "@tanstack/react-router";
import { PanelEmails } from "@/components/PanelEmails";
import { useEsAdmin } from "@/lib/admin";

export const Route = createFileRoute("/_authenticated/emails")({
  head: () => ({
    meta: [{ title: "Emails · REA Marketing" }, { name: "robots", content: "noindex" }],
  }),
  component: Emails,
});

function Emails() {
  const admin = useEsAdmin();
  if (admin.isLoading) return null;
  if (!admin.data)
    return (
      <div className="mx-auto max-w-md py-24 text-center">
        <h1 className="font-display text-2xl font-semibold">No disponible</h1>
        <p className="mt-2 text-muted-foreground">
          Esta página es solo para los administradores del sitio.
        </p>
      </div>
    );
  return <PanelEmails />;
}
