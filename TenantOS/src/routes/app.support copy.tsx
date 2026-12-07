import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { CheckCircle2, LifeBuoy } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/tenant/StatusBadge";
import { Button } from "@/components/ui/button";
import { supabase } from "@/lib/supabase";
import { useTenant } from "@/lib/tenant-store";

export const Route = createFileRoute("/app/support copy")({
  head: () => ({ meta: [{ title: "Support — TenantOS" }] }),
  component: SupportPage,
});

interface Ticket {
  id: string;
  organization_id: string;
  subject: string;
  priority: string;
  status: string;
  created_at: string;
}

function SupportPage() {
  const { role } = useTenant();
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (role !== "Super Admin") return;

    const load = async () => {
      try {
        setLoading(true);
        const { data, error } = await supabase
          .from("support_tickets")
          .select("id, organization_id, subject, priority, status, created_at")
          .order("created_at", { ascending: false });

        if (error) throw error;
        setTickets(data ?? []);
      } catch (err) {
        setErrorMsg(
          err instanceof Error ? err.message : "Failed to load support tickets."
        );
      } finally {
        setLoading(false);
      }
    };

    load();
  }, [role]);

  if (role !== "Super Admin") {
    return <PageHeader title="Support" sub="Super Admin access required." />;
  }

  const resolveTicket = async (id: string) => {
    const { error } = await supabase
      .from("support_tickets")
      .update({ status: "Resolved" })
      .eq("id", id);

    if (error) {
      toast.error(error.message);
      return;
    }

    setTickets((prev) =>
      prev.map((t) => (t.id === id ? { ...t, status: "Resolved" } : t))
    );
    toast.success("Ticket marked as resolved.");
  };

  return (
    <div>
      <PageHeader
        title="Support"
        sub="Review and resolve organization support requests."
      />

      {errorMsg && (
        <div className="mb-4 rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
          {errorMsg}
        </div>
      )}

      {loading ? (
        <p className="text-sm text-muted-foreground">Loading support tickets…</p>
      ) : tickets.length === 0 ? (
        <div className="rounded-xl border bg-card p-8 text-center text-sm text-muted-foreground">
          No support requests yet.
        </div>
      ) : (
        <div className="space-y-3">
          {tickets.map((t) => (
            <div
              key={t.id}
              className="flex flex-wrap items-center justify-between gap-4 rounded-xl border bg-card p-4 shadow-sm"
            >
              <div className="flex items-start gap-3">
                <LifeBuoy className="mt-0.5 h-5 w-5 text-primary" />
                <div>
                  <p className="font-medium">{t.subject}</p>
                  <p className="text-xs text-muted-foreground">
                    Org: {t.organization_id} • Priority: {t.priority} • Status: {t.status}
                  </p>
                </div>
              </div>
              {t.status !== "Resolved" ? (
                <Button size="sm" variant="outline" onClick={() => resolveTicket(t.id)}>
                  <CheckCircle2 className="mr-1.5 h-4 w-4" /> Mark Resolved
                </Button>
              ) : (
                <span className="rounded-full bg-success/15 px-2.5 py-1 text-xs font-medium text-success">
                  Resolved
                </span>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
