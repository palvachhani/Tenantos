import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  fetchEmployeeNamesById,
  fetchLeaveRequests,
  updateLeaveRequestStatus,
} from "@/lib/org-api";
import { OrganizationSection } from "@/pages/organization/OrganizationSection";

export const Route = createFileRoute("/app/leaves")({ component: Leaves });

type LeaveRow = {
  id: string;
  employee_name: string;
  leave_type: string;
  start_date: string;
  end_date: string;
  days: number | string;
  status: string;
};

function Leaves() {
  const [rows, setRows] = useState<LeaveRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [policy, setPolicy] = useState(() => {
    if (typeof window === "undefined") {
      return { annual: 15, sick: 8, personal: 5 };
    }
    try {
      const saved = window.localStorage.getItem("tenantos_leave_policy");
      return saved ? JSON.parse(saved) : { annual: 15, sick: 8, personal: 5 };
    } catch {
      return { annual: 15, sick: 8, personal: 5 };
    }
  });

  const handleSavePolicy = (e: React.FormEvent) => {
    e.preventDefault();
    if (typeof window !== "undefined") {
      window.localStorage.setItem("tenantos_leave_policy", JSON.stringify(policy));
    }
    toast.success(
      `Leave policy saved: ${policy.annual} Annual, ${policy.sick} Sick, ${policy.personal} Personal days.`
    );
  };

  const loadLeaves = async () => {
    try {
      setLoading(true);
      const [leaveData, employeeNames] = await Promise.all([
        fetchLeaveRequests(),
        fetchEmployeeNamesById(),
      ]);

      setRows(
        leaveData.map((r) => {
          const employeeRecordId = r.employee_record_id;
          return {
            id: String(r.id),
            employee_name:
              (employeeRecordId && employeeNames.get(employeeRecordId)) ||
              r.employee_name ||
              r.employee_id ||
              r.user_id ||
              "Unknown",
            leave_type: r.leave_type || r.type || "Leave",
            start_date: r.start_date ? new Date(r.start_date).toLocaleDateString() : "—",
            end_date: r.end_date ? new Date(r.end_date).toLocaleDateString() : "—",
            days: r.days ?? r.duration ?? "—",
            status: r.status || "Pending",
          };
        })
      );
    } catch (err) {
      console.error("Failed to load leave requests:", err);
      toast.error(err instanceof Error ? err.message : "Failed to load leave requests.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadLeaves();
  }, []);

  const handleStatus = async (id: string, status: "Approved" | "Rejected") => {
    try {
      await updateLeaveRequestStatus(id, status);
      if (status === "Approved") {
        const target = rows.find((r) => r.id === id);
        const typeLower = String(target?.leave_type || "").toLowerCase();
        const key: "annual" | "sick" | "personal" = typeLower.includes("sick")
          ? "sick"
          : typeLower.includes("personal") || typeLower.includes("casual")
            ? "personal"
            : "annual";
        const deduct =
          typeof target?.days === "number" && target.days > 0 ? target.days : 1;
        setPolicy((prev: typeof policy) => {
          const next = { ...prev, [key]: Math.max(0, (prev[key] ?? 0) - deduct) };
          if (typeof window !== "undefined") {
            window.localStorage.setItem("tenantos_leave_policy", JSON.stringify(next));
          }
          return next;
        });
      }
      toast.success(`Leave request ${status.toLowerCase()}.`);
      setRows((prev) => prev.map((r) => (r.id === id ? { ...r, status } : r)));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to update leave request.");
    }
  };

  const pendingCount = rows.filter((r) => r.status.toLowerCase() === "pending").length;
  const approvedCount = rows.filter((r) => r.status.toLowerCase() === "approved").length;

  return (
    <OrganizationSection
      title="Leave Management"
      description="Review requests and track employee leave balances."
      action="Refresh"
      onAction={loadLeaves}
    >
      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        {[
          [String(rows.length), "Total requests"],
          [String(pendingCount), "Pending requests"],
          [String(approvedCount), "Approved"],
        ].map(([v, l]) => (
          <div key={l} className="rounded-xl border bg-card p-5">
            <p className="text-2xl font-semibold">{v}</p>
            <p className="mt-1 text-sm text-muted-foreground">{l}</p>
          </div>
        ))}
      </div>

      <form
        onSubmit={handleSavePolicy}
        className="mb-6 flex flex-wrap items-end gap-4 rounded-xl border bg-card p-5"
      >
        <div>
          <label
            htmlFor="leave-policy-annual"
            className="mb-1 block text-xs font-medium text-muted-foreground"
          >
            Annual Days
          </label>
          <Input
            id="leave-policy-annual"
            name="annual"
            type="number"
            min={0}
            value={policy.annual}
            onChange={(e) =>
              setPolicy((p: typeof policy) => ({ ...p, annual: Number(e.target.value) || 0 }))
            }
            className="w-28"
          />
        </div>
        <div>
          <label
            htmlFor="leave-policy-sick"
            className="mb-1 block text-xs font-medium text-muted-foreground"
          >
            Sick Days
          </label>
          <Input
            id="leave-policy-sick"
            name="sick"
            type="number"
            min={0}
            value={policy.sick}
            onChange={(e) =>
              setPolicy((p: typeof policy) => ({ ...p, sick: Number(e.target.value) || 0 }))
            }
            className="w-28"
          />
        </div>
        <div>
          <label
            htmlFor="leave-policy-personal"
            className="mb-1 block text-xs font-medium text-muted-foreground"
          >
            Personal Days
          </label>
          <Input
            id="leave-policy-personal"
            name="personal"
            type="number"
            min={0}
            value={policy.personal}
            onChange={(e) =>
              setPolicy((p: typeof policy) => ({ ...p, personal: Number(e.target.value) || 0 }))
            }
            className="w-28"
          />
        </div>
        <Button type="submit">Save Leave Policy</Button>
      </form>

      <div className="overflow-x-auto rounded-xl border bg-card">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b text-left text-xs uppercase text-muted-foreground">
              {["Employee", "Leave type", "Dates", "Duration", "Status", "Action"].map((h) => (
                <th key={h} className="px-5 py-4 font-medium">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={6} className="px-5 py-8 text-center text-muted-foreground">
                  Loading leave requests...
                </td>
              </tr>
            ) : rows.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-5 py-8 text-center text-muted-foreground">
                  No leave requests found.
                </td>
              </tr>
            ) : (
              rows.map((r) => {
                const isPending = r.status.toLowerCase() === "pending";
                const isApproved = r.status.toLowerCase() === "approved";
                const isRejected = r.status.toLowerCase() === "rejected";
                return (
                  <tr key={r.id} className="border-b last:border-0">
                    <td className="px-5 py-4 font-medium">{r.employee_name}</td>
                    <td className="px-5 py-4">{r.leave_type}</td>
                    <td className="px-5 py-4">
                      {r.start_date} – {r.end_date}
                    </td>
                    <td className="px-5 py-4">
                      {typeof r.days === "number" ? `${r.days} days` : r.days}
                    </td>
                    <td className="px-5 py-4">
                      <span
                        className={`rounded-full px-2.5 py-1 text-xs ${
                          isApproved
                            ? "bg-success/10 text-success"
                            : isRejected
                              ? "bg-destructive/10 text-destructive"
                              : "bg-warning/10 text-warning"
                        }`}
                      >
                        {r.status}
                      </span>
                    </td>
                    <td className="px-5 py-4">
                      {isPending ? (
                        <div className="flex gap-2">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleStatus(r.id, "Approved")}
                          >
                            Approve
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => handleStatus(r.id, "Rejected")}
                          >
                            Reject
                          </Button>
                        </div>
                      ) : (
                        <span className="text-xs text-muted-foreground">—</span>
                      )}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </OrganizationSection>
  );
}
