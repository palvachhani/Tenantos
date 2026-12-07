import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { FileText } from "lucide-react";
import { PageHeader } from "@/components/tenant/StatusBadge";
import { supabase } from "@/lib/supabase";
import { useTenant } from "@/lib/tenant-store";

export const Route = createFileRoute("/app/audit-logs copy")({
  head: () => ({ meta: [{ title: "Audit Logs — TenantOS" }] }),
  component: AuditLogsPage,
});

interface AuditLog {
  id: string;
  actor_email: string;
  action: string;
  target: string | null;
  created_at: string;
}

function AuditLogsPage() {
  const { role } = useTenant();
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (role !== "Super Admin") return;

    const load = async () => {
      try {
        setLoading(true);
        const { data, error } = await supabase
          .from("audit_logs")
          .select("id, actor_email, action, target, created_at")
          .order("created_at", { ascending: false })
          .limit(50);

        if (error) throw error;
        setLogs(data ?? []);
      } catch (err) {
        setErrorMsg(
          err instanceof Error ? err.message : "Failed to load audit logs."
        );
      } finally {
        setLoading(false);
      }
    };

    load();
  }, [role]);

  if (role !== "Super Admin") {
    return <PageHeader title="Audit Logs" sub="Super Admin access required." />;
  }

  return (
    <div>
      <PageHeader
        title="Audit Logs"
        sub="Track important security and administrative activities across the platform."
      />

      {errorMsg && (
        <div className="mb-4 rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
          {errorMsg}
        </div>
      )}

      <div className="overflow-hidden rounded-xl border bg-card shadow-sm">
        <table className="w-full text-left text-sm">
          <thead className="border-b bg-muted/40 text-xs uppercase text-muted-foreground">
            <tr>
              <th className="px-4 py-3">Actor</th>
              <th className="px-4 py-3">Action</th>
              <th className="px-4 py-3">Target</th>
              <th className="px-4 py-3 text-right">Time</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {loading ? (
              <tr>
                <td colSpan={4} className="px-4 py-8 text-center text-muted-foreground">
                  Loading audit logs…
                </td>
              </tr>
            ) : logs.length === 0 ? (
              <tr>
                <td colSpan={4} className="px-4 py-8 text-center text-muted-foreground">
                  No audit logs recorded yet.
                </td>
              </tr>
            ) : (
              logs.map((log) => (
                <tr key={log.id} className="hover:bg-muted/20">
                  <td className="px-4 py-3 font-medium">{log.actor_email}</td>
                  <td className="px-4 py-3">
                    <span className="inline-flex items-center gap-1.5">
                      <FileText className="h-3.5 w-3.5 text-primary" />
                      {log.action}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">{log.target ?? "—"}</td>
                  <td className="px-4 py-3 text-right text-xs text-muted-foreground">
                    {new Date(log.created_at).toLocaleString()}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
