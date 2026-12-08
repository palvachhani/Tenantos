import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { OrganizationSection } from "@/pages/organization/OrganizationSection";
import { supabase } from "@/lib/supabase";
import { useTenant } from "@/lib/tenant-store";

export const Route = createFileRoute("/app/leaves")({ component: Leaves });

type LeaveRequest = {
  id: string;
  employee_id: string;
  leave_type: string;
  start_date: string;
  end_date: string;
  days: number;
  status: string;
  note: string | null;
};

type LeavePolicy = {
  id: string;
  name: string;
  leave_type: string;
  days_per_year: number;
  carry_forward: boolean;
};

function dateOffset(days: number) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date.toISOString().slice(0, 10);
}

function Leaves() {
  const { activeOrganizationId } = useTenant();
  const [requests, setRequests] = useState<LeaveRequest[]>([]);
  const [policies, setPolicies] = useState<LeavePolicy[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [policyDialogOpen, setPolicyDialogOpen] = useState(false);
  const [savingPolicy, setSavingPolicy] = useState(false);

  useEffect(() => {
    let active = true;
    async function loadLeaveData() {
      if (!activeOrganizationId) {
        setRequests([]);
        setPolicies([]);
        setErrorMessage("No active organization is selected.");
        setLoading(false);
        return;
      }

      setLoading(true);
      setErrorMessage(null);
      const [requestsResult, policiesResult] = await Promise.all([
        supabase
          .from("leave_requests")
          .select("id, employee_id, leave_type, start_date, end_date, days, status, note")
          .eq("organization_id", activeOrganizationId)
          .order("created_at", { ascending: false }),
        supabase
          .from("leave_policies")
          .select("id, name, leave_type, days_per_year, carry_forward")
          .eq("organization_id", activeOrganizationId)
          .order("name"),
      ]);

      if (!active) return;
      if (requestsResult.error || policiesResult.error) {
        setErrorMessage(
          requestsResult.error?.message ??
            policiesResult.error?.message ??
            "Could not load leave data.",
        );
      } else {
        setRequests(requestsResult.data ?? []);
        setPolicies(policiesResult.data ?? []);
      }
      setLoading(false);
    }

    void loadLeaveData();
    return () => {
      active = false;
    };
  }, [activeOrganizationId]);

  const demoRequests: LeaveRequest[] = [
    { id: "demo-leave-1", employee_id: "DEMO-001", leave_type: "Annual leave", start_date: dateOffset(-1), end_date: dateOffset(2), days: 4, status: "Approved", note: null },
    { id: "demo-leave-2", employee_id: "DEMO-002", leave_type: "Casual leave", start_date: dateOffset(4), end_date: dateOffset(4), days: 1, status: "Pending", note: null },
    { id: "demo-leave-3", employee_id: "DEMO-003", leave_type: "Sick leave", start_date: dateOffset(-5), end_date: dateOffset(-4), days: 2, status: "Approved", note: null },
  ];
  const demoPolicies: LeavePolicy[] = [
    { id: "demo-policy-annual", name: "Annual Leave", leave_type: "Annual", days_per_year: 18, carry_forward: true },
    { id: "demo-policy-sick", name: "Sick Leave", leave_type: "Sick", days_per_year: 10, carry_forward: false },
    { id: "demo-policy-casual", name: "Casual Leave", leave_type: "Casual", days_per_year: 6, carry_forward: false },
  ];
  const demoPreview = !loading && (requests.length === 0 || policies.length === 0);
  const displayedRequests = requests.length ? requests : demoRequests;
  const displayedPolicies = policies.length ? policies : demoPolicies;

  const stats = useMemo(() => {
    const today = new Date().toISOString().slice(0, 10);
    const monthStart = `${today.slice(0, 7)}-01`;
    return {
      onLeave: displayedRequests.filter(
        (request) =>
          request.status.toLowerCase() === "approved" &&
          request.start_date <= today &&
          request.end_date >= today,
      ).length,
      pending: displayedRequests.filter((request) => request.status.toLowerCase() === "pending").length,
      approvedThisMonth: displayedRequests.filter(
        (request) =>
          request.status.toLowerCase() === "approved" &&
          request.start_date >= monthStart,
      ).length,
    };
  }, [displayedRequests]);

  async function createPolicy(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!activeOrganizationId) {
      toast.error("No active organization is selected.");
      return;
    }
    const formData = new FormData(event.currentTarget);
    const name = String(formData.get("name") ?? "").trim();
    const leaveType = String(formData.get("leaveType") ?? "").trim();
    const daysPerYear = Number(formData.get("daysPerYear"));
    const carryForward = formData.get("carryForward") === "on";

    setSavingPolicy(true);
    const { data, error } = await supabase
      .from("leave_policies")
      .insert({
        organization_id: activeOrganizationId,
        name,
        leave_type: leaveType,
        days_per_year: daysPerYear,
        carry_forward: carryForward,
      })
      .select("id, name, leave_type, days_per_year, carry_forward")
      .single();
    setSavingPolicy(false);

    if (error) {
      toast.error(`Could not create leave policy: ${error.message}`);
      return;
    }
    setPolicies((current) => [...current, data].sort((a, b) => a.name.localeCompare(b.name)));
    setPolicyDialogOpen(false);
    toast.success("Leave policy created.");
  }

  async function updateRequestStatus(request: LeaveRequest, status: "Approved" | "Rejected") {
    if (!activeOrganizationId) return;
    const { error } = await supabase
      .from("leave_requests")
      .update({ status })
      .eq("id", request.id)
      .eq("organization_id", activeOrganizationId);

    if (error) {
      toast.error(`Could not update leave request: ${error.message}`);
      return;
    }
    setRequests((current) =>
      current.map((item) => item.id === request.id ? { ...item, status } : item),
    );
    toast.success(`Leave request ${status.toLowerCase()}.`);
  }

  return (
    <>
      <OrganizationSection
        title="Leave Management"
        description="Review employee requests and manage leave policies."
        action="Create leave policy"
        onAction={() => setPolicyDialogOpen(true)}
      >
        {errorMessage && <p role="alert" className="mb-4 text-sm text-destructive">{errorMessage}</p>}
        <div className="mb-6 grid gap-4 sm:grid-cols-3">
          {[
            [String(stats.onLeave), "On leave today"],
            [String(stats.pending), "Pending requests"],
            [String(stats.approvedThisMonth), "Approved this month"],
          ].map(([value, label]) => (
            <div key={label} className="rounded-xl border bg-card p-5">
              <p className="text-2xl font-semibold">{value}</p>
              <p className="mt-1 text-sm text-muted-foreground">{label}</p>
            </div>
          ))}
        </div>

        <section className="mb-6 rounded-xl border bg-card p-5">
          <h2 className="font-semibold">Leave policies</h2>
          <ul className="mt-3 divide-y">
              {displayedPolicies.map((policy) => (
                <li key={policy.id} className="flex flex-wrap justify-between gap-2 py-3 text-sm">
                  <span className="font-medium">{policy.name} <span className="font-normal text-muted-foreground">({policy.leave_type})</span></span>
                  <span className="text-muted-foreground">{policy.days_per_year} days/year · {policy.carry_forward ? "Carry-forward allowed" : "No carry-forward"}</span>
                </li>
              ))}
          </ul>
        </section>

        <section className="overflow-x-auto rounded-xl border bg-card">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b text-left text-xs uppercase text-muted-foreground">
                {["Employee ID", "Leave type", "Dates", "Duration", "Status", "Actions"].map((heading) => (
                  <th key={heading} className="px-5 py-4 font-medium">{heading}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={6} className="px-5 py-8 text-center text-muted-foreground">Loading leave requests…</td></tr>
              ) : displayedRequests.map((request) => (
                <tr key={request.id} className="border-b last:border-0">
                  <td className="px-5 py-4 font-medium">{request.employee_id}</td>
                  <td className="px-5 py-4">{request.leave_type}</td>
                  <td className="px-5 py-4">{request.start_date} – {request.end_date}</td>
                  <td className="px-5 py-4">{request.days} {request.days === 1 ? "day" : "days"}</td>
                  <td className="px-5 py-4">{request.status}</td>
                  <td className="px-5 py-4">
                    {requests.some((item) => item.id === request.id) && request.status.toLowerCase() === "pending" && (
                      <div className="flex gap-2">
                        <Button size="sm" onClick={() => updateRequestStatus(request, "Approved")}>Approve</Button>
                        <Button size="sm" variant="outline" onClick={() => updateRequestStatus(request, "Rejected")}>Reject</Button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      </OrganizationSection>

      <Dialog open={policyDialogOpen} onOpenChange={setPolicyDialogOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Create leave policy</DialogTitle></DialogHeader>
          <form onSubmit={createPolicy} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="policy-name">Policy name</Label>
              <Input id="policy-name" name="name" required maxLength={100} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="policy-leave-type">Leave type</Label>
              <Input id="policy-leave-type" name="leaveType" required maxLength={80} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="policy-days">Days per year</Label>
              <Input id="policy-days" name="daysPerYear" type="number" min="0" max="365" required />
            </div>
            <label className="flex items-center gap-2 text-sm">
              <input name="carryForward" type="checkbox" />
              Allow unused days to carry forward
            </label>
            <Button type="submit" disabled={savingPolicy} className="w-full">
              {savingPolicy ? "Saving…" : "Create policy"}
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
