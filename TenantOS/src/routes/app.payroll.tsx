import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { OrganizationSection } from "@/pages/organization/OrganizationSection";
import { supabase } from "@/lib/supabase";
import { useTenant } from "@/lib/tenant-store";

export const Route = createFileRoute("/app/payroll")({ component: Payroll });

type PayrollRun = {
  id: string;
  period_start: string;
  period_end: string;
  status: string;
  created_at: string;
};

const demoRuns: PayrollRun[] = [
  { id: "demo-payroll-1", period_start: "2026-11-01", period_end: "2026-11-30", status: "Paid", created_at: "2026-11-28T09:00:00Z" },
  { id: "demo-payroll-2", period_start: "2026-12-01", period_end: "2026-12-31", status: "Draft", created_at: "2026-12-08T09:00:00Z" },
];

function Payroll() {
  const { activeOrganizationId, employees } = useTenant();
  const [runs, setRuns] = useState<PayrollRun[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    async function loadRuns() {
      if (!activeOrganizationId) {
        setRuns([]);
        setErrorMessage("No active organization is selected.");
        setLoading(false);
        return;
      }

      setLoading(true);
      setErrorMessage(null);
      const { data, error } = await supabase
        .from("payroll_runs")
        .select("id, period_start, period_end, status, created_at")
        .eq("organization_id", activeOrganizationId)
        .order("created_at", { ascending: false });

      if (!active) return;
      if (error) setErrorMessage(error.message);
      else setRuns(data ?? []);
      setLoading(false);
    }

    void loadRuns();
    return () => {
      active = false;
    };
  }, [activeOrganizationId]);

  const demoPreview = !loading && runs.length === 0;
  const displayedRuns = demoPreview ? demoRuns : runs;

  async function createPayrollRun(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!activeOrganizationId) {
      toast.error("No active organization is selected.");
      return;
    }
    const formData = new FormData(event.currentTarget);
    const periodStart = String(formData.get("periodStart") ?? "");
    const periodEnd = String(formData.get("periodEnd") ?? "");
    if (periodEnd < periodStart) {
      toast.error("The payroll end date must be on or after the start date.");
      return;
    }

    setSaving(true);
    const { data, error } = await supabase
      .from("payroll_runs")
      .insert({
        organization_id: activeOrganizationId,
        period_start: periodStart,
        period_end: periodEnd,
        status: "Draft",
      })
      .select("id, period_start, period_end, status, created_at")
      .single();
    setSaving(false);

    if (error) {
      toast.error(`Could not create payroll run: ${error.message}`);
      return;
    }
    setRuns((current) => [data, ...current]);
    setDialogOpen(false);
    toast.success("Payroll draft created. Review amounts before payment.");
  }

  return (
    <>
      <OrganizationSection
        title="Payroll"
        description="Prepare and track payroll periods."
        action="Run payroll"
        onAction={() => setDialogOpen(true)}
      >
        {errorMessage && <p role="alert" className="mb-4 text-sm text-destructive">{errorMessage}</p>}
        <div className="mb-6 grid gap-4 sm:grid-cols-3">
          <div className="rounded-xl border bg-card p-5">
            <p className="text-2xl font-semibold">{employees.length || (demoPreview ? 248 : 0)}</p>
            <p className="mt-1 text-sm text-muted-foreground">Employees in organization</p>
          </div>
          <div className="rounded-xl border bg-card p-5">
            <p className="text-2xl font-semibold">{displayedRuns.length}</p>
            <p className="mt-1 text-sm text-muted-foreground">Payroll runs</p>
          </div>
          <div className="rounded-xl border bg-card p-5">
            <p className="text-2xl font-semibold">{displayedRuns.filter((run) => run.status === "Draft").length}</p>
            <p className="mt-1 text-sm text-muted-foreground">Drafts to review</p>
          </div>
        </div>
        <div className="overflow-x-auto rounded-xl border bg-card">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b text-left text-xs uppercase text-muted-foreground">
                {["Pay period", "Created", "Status"].map((heading) => <th key={heading} className="px-5 py-4 font-medium">{heading}</th>)}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={3} className="px-5 py-8 text-center text-muted-foreground">Loading payroll runs…</td></tr>
              ) : displayedRuns.map((run) => (
                <tr key={run.id} className="border-b last:border-0">
                  <td className="px-5 py-4">{run.period_start} – {run.period_end}</td>
                  <td className="px-5 py-4">{new Date(run.created_at).toLocaleDateString()}</td>
                  <td className="px-5 py-4">{run.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </OrganizationSection>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Create payroll draft</DialogTitle></DialogHeader>
          <form onSubmit={createPayrollRun} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="payroll-start">Period start</Label>
              <Input id="payroll-start" name="periodStart" type="date" required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="payroll-end">Period end</Label>
              <Input id="payroll-end" name="periodEnd" type="date" required />
            </div>
            <p className="text-sm text-muted-foreground">This creates a draft only; it does not calculate salaries or send payments.</p>
            <Button type="submit" disabled={saving} className="w-full">{saving ? "Creating…" : "Create draft"}</Button>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
