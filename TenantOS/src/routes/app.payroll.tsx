import { createFileRoute } from "@tanstack/react-router";
import { CalendarDays } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { fetchPayroll } from "@/lib/org-api";
import { supabase } from "@/lib/supabase";
import { OrganizationSection } from "@/pages/organization/OrganizationSection";

export const Route = createFileRoute("/app/payroll")({ component: Payroll });

type PayrollEmployeeRow = {
  id: string;
  payroll_id?: string | null;
  name: string;
  department: string;
  salary: number;
  status: string;
};

function Payroll() {
  const [rows, setRows] = useState<PayrollEmployeeRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [payDay, setPayDay] = useState<number>(() => {
    if (typeof window === "undefined") return 1;
    const saved = window.localStorage.getItem("tenantos_pay_day");
    return saved ? Number(saved) : 1;
  });
  const [deptFilter, setDeptFilter] = useState("all");

  const loadPayroll = async () => {
    try {
      setLoading(true);
      const [{ data: empData, error: empError }, payData] = await Promise.all([
        supabase
          .from("employees")
          .select("id, first_name, last_name, email, department, salary"),
        fetchPayroll().catch(() => []),
      ]);

      if (empError) throw empError;

      const payByEmp = new Map<string, Record<string, unknown>>();
      for (const p of payData ?? []) {
        const key = String(p.employee_id || p.user_id || "");
        if (key && !payByEmp.has(key)) payByEmp.set(key, p);
      }

      setRows(
        (empData ?? []).map((e) => {
          const pay = payByEmp.get(String(e.id));
          const rawAmount = pay?.net_pay ?? pay?.amount ?? pay?.salary ?? e.salary ?? 0;
          return {
            id: String(e.id),
            payroll_id: pay?.id ? String(pay.id) : null,
            name:
              [e.first_name, e.last_name].filter(Boolean).join(" ").trim() ||
              e.email ||
              "Unnamed",
            department: String(e.department || "General"),
            salary: Number(rawAmount) || 0,
            status: String(pay?.status || "Pending"),
          };
        })
      );
    } catch (err) {
      console.error("Failed to load payroll:", err);
      toast.error(err instanceof Error ? err.message : "Failed to load payroll.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPayroll();
  }, []);

  const today = new Date();
  const isPayDatePassed = today.getDate() > payDay;

  const handlePayDayChange = (val: number) => {
    const clamped = Math.min(31, Math.max(1, val || 1));
    setPayDay(clamped);
    if (typeof window !== "undefined") {
      window.localStorage.setItem("tenantos_pay_day", String(clamped));
    }
    toast.success(`Monthly pay day set to day ${clamped} of every month.`);
  };

  const getEffectiveStatus = (row: PayrollEmployeeRow) => {
    if (row.status.toLowerCase() === "paid") return "Paid";
    if (isPayDatePassed) return "Delayed";
    return row.status;
  };

  const handleMarkPaid = async (row: PayrollEmployeeRow) => {
    try {
      if (row.payroll_id) {
        const { error } = await supabase
          .from("employee_payroll")
          .update({ status: "Paid" })
          .eq("id", row.payroll_id);
        if (error) throw error;
      } else {
        const {
          data: { user },
        } = await supabase.auth.getUser();
        const { data: mem } = user
          ? await supabase
              .from("organization_members")
              .select("organization_id")
              .eq("user_id", user.id)
              .limit(1)
              .maybeSingle()
          : { data: null };

        const now = new Date();
        const periodStart = new Date(now.getFullYear(), now.getMonth(), 1)
          .toISOString()
          .slice(0, 10);
        const periodEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0)
          .toISOString()
          .slice(0, 10);

        const { error } = await supabase.from("employee_payroll").insert({
          employee_id: row.id,
          period_start: periodStart,
          period_end: periodEnd,
          status: "Paid",
          ...(mem?.organization_id ? { organization_id: mem.organization_id } : {}),
        });
        if (error) {
          console.error("Payroll insert error:", error.message, error.details);
          throw new Error(error.message);
        }
      }
      toast.success(`Marked ${row.name} as Paid.`);
      setRows((prev) =>
        prev.map((r) => (r.id === row.id ? { ...r, status: "Paid" } : r))
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to update payroll status.");
    }
  };

  const departments = Array.from(new Set(rows.map((r) => r.department))).sort();
  const filteredRows =
    deptFilter === "all" ? rows : rows.filter((r) => r.department === deptFilter);

  return (
    <OrganizationSection
      title="Payroll"
      description="Manage department-wise employee salaries, pay date, and disbursement status."
      action="Refresh"
      onAction={loadPayroll}
    >
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4 rounded-xl border bg-card p-4">
        <div className="flex flex-wrap items-center gap-4">
          <div>
            <label className="mb-1 flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
              <CalendarDays className="h-3.5 w-3.5" /> Monthly Pay Day (1–31)
            </label>
            <Input
              type="number"
              min={1}
              max={31}
              value={payDay}
              onChange={(e) => handlePayDayChange(Number(e.target.value))}
              className="w-36"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-muted-foreground">
              Department
            </label>
            <Select
              value={deptFilter}
              onValueChange={setDeptFilter}
            >
              <SelectTrigger className="h-9 w-auto min-w-48 bg-background">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Departments</SelectItem>
                {departments.map((department) => (
                  <SelectItem key={department} value={department}>
                    {department}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
        {isPayDatePassed && (
          <span className="rounded-full bg-destructive/10 px-3 py-1 text-xs font-medium text-destructive">
            Pay date passed — unpaid salaries marked Delayed
          </span>
        )}
      </div>

      <div className="overflow-x-auto rounded-xl border bg-card">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b text-left text-xs uppercase text-muted-foreground">
              {["Employee", "Department", "Salary", "Status", "Action"].map((h) => (
                <th key={h} className="px-5 py-4 font-medium">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={5} className="px-5 py-8 text-center text-muted-foreground">
                  Loading payroll...
                </td>
              </tr>
            ) : filteredRows.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-5 py-8 text-center text-muted-foreground">
                  No employees found.
                </td>
              </tr>
            ) : (
              filteredRows.map((r) => {
                const effectiveStatus = getEffectiveStatus(r);
                const isPaid = effectiveStatus === "Paid";
                const isDelayed = effectiveStatus === "Delayed";
                return (
                  <tr key={r.id} className="border-b last:border-0">
                    <td className="px-5 py-4 font-medium">{r.name}</td>
                    <td className="px-5 py-4">{r.department}</td>
                    <td className="px-5 py-4">${r.salary.toLocaleString()}</td>
                    <td className="px-5 py-4">
                      <span
                        className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                          isPaid
                            ? "bg-success/10 text-success"
                            : isDelayed
                              ? "bg-destructive/10 text-destructive"
                              : "bg-warning/10 text-warning"
                        }`}
                      >
                        {effectiveStatus}
                      </span>
                    </td>
                    <td className="px-5 py-4">
                      {!isPaid ? (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleMarkPaid(r)}
                        >
                          Mark Paid
                        </Button>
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
