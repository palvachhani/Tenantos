import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { getTodayDateInputValue } from "@/lib/utils";
import { OrganizationSection } from "@/pages/organization/OrganizationSection";
import { supabase } from "@/lib/supabase";
import { useTenant } from "@/lib/tenant-store";

export const Route = createFileRoute("/app/performance")({ component: Performance });

type ReviewCycle = {
  id: string;
  name: string;
  starts_on: string;
  ends_on: string;
  status: string;
};

const demoCycles: ReviewCycle[] = [
  { id: "demo-review-1", name: "2026 Year-end Review", starts_on: "2026-11-01", ends_on: "2026-12-20", status: "Open" },
  { id: "demo-review-2", name: "2026 Mid-year Review", starts_on: "2026-06-01", ends_on: "2026-06-30", status: "Completed" },
];

function Performance() {
  const today = getTodayDateInputValue();
  const { activeOrganizationId } = useTenant();
  const [cycles, setCycles] = useState<ReviewCycle[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    async function loadCycles() {
      if (!activeOrganizationId) {
        setCycles([]);
        setErrorMessage("No active organization is selected.");
        setLoading(false);
        return;
      }

      setLoading(true);
      setErrorMessage(null);
      const { data, error } = await supabase
        .from("review_cycles")
        .select("id, name, starts_on, ends_on, status")
        .eq("organization_id", activeOrganizationId)
        .order("starts_on", { ascending: false });

      if (!active) return;
      if (error) setErrorMessage(error.message);
      else setCycles(data ?? []);
      setLoading(false);
    }

    void loadCycles();
    return () => {
      active = false;
    };
  }, [activeOrganizationId]);

  const demoPreview = !loading && cycles.length === 0;
  const displayedCycles = demoPreview ? demoCycles : cycles;

  async function createCycle(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!activeOrganizationId) {
      toast.error("No active organization is selected.");
      return;
    }
    const formData = new FormData(event.currentTarget);
    const name = String(formData.get("name") ?? "").trim();
    const startsOn = String(formData.get("startsOn") ?? "");
    const endsOn = String(formData.get("endsOn") ?? "");
    if (endsOn < startsOn) {
      toast.error("The review cycle end date must be on or after the start date.");
      return;
    }

    setSaving(true);
    const { data, error } = await supabase
      .from("review_cycles")
      .insert({
        organization_id: activeOrganizationId,
        name,
        starts_on: startsOn,
        ends_on: endsOn,
        status: "Open",
      })
      .select("id, name, starts_on, ends_on, status")
      .single();
    setSaving(false);

    if (error) {
      toast.error(`Could not create review cycle: ${error.message}`);
      return;
    }
    setCycles((current) => [data, ...current]);
    setDialogOpen(false);
    toast.success("Review cycle created.");
  }

  return (
    <>
      <OrganizationSection
        title="Performance"
        description="Create and track employee review cycles."
        action="Start review cycle"
        onAction={() => setDialogOpen(true)}
      >
        {errorMessage && <p role="alert" className="mb-4 text-sm text-destructive">{errorMessage}</p>}
        <div className="mb-6 grid gap-4 sm:grid-cols-3">
          {[
            [String(displayedCycles.length), "Review cycles"],
            [String(displayedCycles.filter((cycle) => cycle.status === "Open").length), "Open cycles"],
            [String(displayedCycles.filter((cycle) => cycle.status === "Completed").length), "Completed cycles"],
          ].map(([value, label]) => (
            <div key={label} className="rounded-xl border bg-card p-5">
              <p className="text-2xl font-semibold">{value}</p>
              <p className="mt-1 text-sm text-muted-foreground">{label}</p>
            </div>
          ))}
        </div>
        <div className="overflow-x-auto rounded-xl border bg-card">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b text-left text-xs uppercase text-muted-foreground">
                {["Review cycle", "Start date", "End date", "Status"].map((heading) => <th key={heading} className="px-5 py-4 font-medium">{heading}</th>)}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={4} className="px-5 py-8 text-center text-muted-foreground">Loading review cycles…</td></tr>
              ) : displayedCycles.map((cycle) => (
                <tr key={cycle.id} className="border-b last:border-0">
                  <td className="px-5 py-4 font-medium">{cycle.name}</td>
                  <td className="px-5 py-4">{cycle.starts_on}</td>
                  <td className="px-5 py-4">{cycle.ends_on}</td>
                  <td className="px-5 py-4">{cycle.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </OrganizationSection>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Start review cycle</DialogTitle></DialogHeader>
          <form onSubmit={createCycle} className="space-y-4">
            <div className="space-y-2"><Label htmlFor="review-name">Cycle name</Label><Input id="review-name" name="name" required maxLength={100} /></div>
            <div className="space-y-2"><Label htmlFor="review-start">Start date</Label><Input id="review-start" name="startsOn" type="date" min={today} required /></div>
            <div className="space-y-2"><Label htmlFor="review-end">End date</Label><Input id="review-end" name="endsOn" type="date" min={today} required /></div>
            <Button type="submit" disabled={saving} className="w-full">{saving ? "Creating…" : "Create cycle"}</Button>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
