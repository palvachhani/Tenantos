import { createFileRoute } from "@tanstack/react-router";
import { Download, FolderKanban, Users, WalletCards } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { fetchPayroll, fetchProjects, fetchTasks } from "@/lib/org-api";
import { supabase } from "@/lib/supabase";
import { OrganizationSection } from "@/pages/organization/OrganizationSection";

export const Route = createFileRoute("/app/reports")({ component: Reports });

function downloadCsv(filename: string, headers: string[], rows: (string | number)[][]) {
  const escape = (val: string | number) => {
    const s = String(val ?? "");
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const csv = [headers.map(escape).join(","), ...rows.map((r) => r.map(escape).join(","))].join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

type EmpRow = {
  id: string;
  name: string;
  department: string;
  salary: number;
  status: string;
  payStatus: string;
};

type ProjSummary = {
  id: string;
  name: string;
  status: string;
  totalTasks: number;
  doneTasks: number;
  pendingTasks: number;
};

function Reports() {
  const [employees, setEmployees] = useState<EmpRow[]>([]);
  const [projects, setProjects] = useState<ProjSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [payrollOpen, setPayrollOpen] = useState(false);
  const [employeeOpen, setEmployeeOpen] = useState(false);
  const [projectOpen, setProjectOpen] = useState(false);

  const loadAnalytics = async () => {
    try {
      setLoading(true);
      const [{ data: empData, error: empError }, payData, projData, taskData] =
        await Promise.all([
          supabase
            .from("employees")
            .select("id, first_name, last_name, email, department, salary, status"),
          fetchPayroll().catch(() => []),
          fetchProjects().catch(() => []),
          fetchTasks().catch(() => []),
        ]);

      if (empError) throw empError;

      const paidSet = new Set(
        payData
          .filter((p) => String(p.status || "").toLowerCase() === "paid")
          .map((p) => String(p.employee_id || p.user_id || ""))
      );

      setEmployees(
        (empData ?? []).map((e) => ({
          id: String(e.id),
          name:
            [e.first_name, e.last_name].filter(Boolean).join(" ").trim() ||
            e.email ||
            "Unnamed",
          department: String(e.department || "General"),
          salary: Number(e.salary) || 0,
          status: String(e.status || "Active"),
          payStatus: paidSet.has(String(e.id)) ? "Paid" : "Left",
        }))
      );

      setProjects(
        projData.map((p) => {
          const pTasks = taskData.filter((t) => t.project_id === p.id);
          const doneTasks = pTasks.filter((t) =>
            ["done", "completed"].includes(String(t.status || "").toLowerCase())
          ).length;
          return {
            id: String(p.id),
            name: String(p.name || "Untitled"),
            status: String(p.status || "Active"),
            totalTasks: pTasks.length,
            doneTasks,
            pendingTasks: pTasks.length - doneTasks,
          };
        })
      );
    } catch (err) {
      console.error("Failed to load analytics:", err);
      toast.error(err instanceof Error ? err.message : "Failed to load analytics.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAnalytics();
  }, []);

  const payrollDone = employees.filter((e) => e.payStatus === "Paid").length;
  const payrollLeft = employees.length - payrollDone;

  const addedCount = employees.filter(
    (e) => !["removed", "suspended", "inactive"].includes(e.status.toLowerCase())
  ).length;
  const removedCount = employees.length - addedCount;

  const totalTasks = projects.reduce((acc, p) => acc + p.totalTasks, 0);
  const doneTasks = projects.reduce((acc, p) => acc + p.doneTasks, 0);
  const projectsDone = projects.filter((p) =>
    ["done", "completed"].includes(p.status.toLowerCase())
  ).length;

  const handleDownloadPayrollCsv = () => {
    downloadCsv(
      "payroll-summary.csv",
      ["Employee", "Department", "Salary", "Payroll Status"],
      employees.map((e) => [e.name, e.department, e.salary, e.payStatus])
    );
    toast.success("Downloaded payroll-summary.csv");
  };

  const handleDownloadEmployeeCsv = () => {
    downloadCsv(
      "employee-summary.csv",
      ["Employee", "Department", "Status"],
      employees.map((e) => [e.name, e.department, e.status])
    );
    toast.success("Downloaded employee-summary.csv");
  };

  const handleDownloadProjectCsv = () => {
    downloadCsv(
      "projects-tasks-report.csv",
      ["Project", "Status", "Total Tasks", "Tasks Done", "Tasks Left"],
      projects.map((p) => [p.name, p.status, p.totalTasks, p.doneTasks, p.pendingTasks])
    );
    toast.success("Downloaded projects-tasks-report.csv");
  };

  return (
    <OrganizationSection
      title="Reports & Analytics"
      description="View payroll summaries, employee movement, and project & task reports."
      action="Refresh"
      onAction={loadAnalytics}
    >
      {loading ? (
        <div className="rounded-xl border bg-card p-8 text-center text-sm text-muted-foreground">
          Loading analytics...
        </div>
      ) : (
        <div className="grid gap-6 md:grid-cols-3">
          {/* 1. Payroll Summary */}
          <div className="flex flex-col justify-between rounded-xl border bg-card p-6 shadow-sm">
            <div>
              <div className="flex items-center gap-2 text-primary">
                <WalletCards className="h-5 w-5" />
                <h2 className="font-semibold">Payroll Summary</h2>
              </div>
              <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
                <div className="rounded-lg bg-muted/50 p-3">
                  <p className="text-2xl font-semibold text-success">{payrollDone}</p>
                  <p className="text-xs text-muted-foreground">Payroll Done</p>
                </div>
                <div className="rounded-lg bg-muted/50 p-3">
                  <p className="text-2xl font-semibold text-warning">{payrollLeft}</p>
                  <p className="text-xs text-muted-foreground">Payroll Left</p>
                </div>
              </div>
            </div>
            <div className="mt-5 flex gap-2">
              <Button className="flex-1" onClick={() => setPayrollOpen(true)}>
                View Payroll Summary
              </Button>
              <Button
                variant="outline"
                size="icon"
                aria-label="Download Payroll CSV"
                onClick={handleDownloadPayrollCsv}
              >
                <Download className="h-4 w-4" />
              </Button>
            </div>
          </div>

          {/* 2. Employee Movement */}
          <div className="flex flex-col justify-between rounded-xl border bg-card p-6 shadow-sm">
            <div>
              <div className="flex items-center gap-2 text-primary">
                <Users className="h-5 w-5" />
                <h2 className="font-semibold">Employee Movement</h2>
              </div>
              <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
                <div className="rounded-lg bg-muted/50 p-3">
                  <p className="text-2xl font-semibold text-success">{addedCount}</p>
                  <p className="text-xs text-muted-foreground">Employees Added</p>
                </div>
                <div className="rounded-lg bg-muted/50 p-3">
                  <p className="text-2xl font-semibold text-destructive">{removedCount}</p>
                  <p className="text-xs text-muted-foreground">Employees Removed</p>
                </div>
              </div>
            </div>
            <div className="mt-5 flex gap-2">
              <Button className="flex-1" onClick={() => setEmployeeOpen(true)}>
                View Report
              </Button>
              <Button
                variant="outline"
                size="icon"
                aria-label="Download Employee CSV"
                onClick={handleDownloadEmployeeCsv}
              >
                <Download className="h-4 w-4" />
              </Button>
            </div>
          </div>

          {/* 3. Projects & Tasks Analytics */}
          <div className="flex flex-col justify-between rounded-xl border bg-card p-6 shadow-sm">
            <div>
              <div className="flex items-center gap-2 text-primary">
                <FolderKanban className="h-5 w-5" />
                <h2 className="font-semibold">Projects & Tasks</h2>
              </div>
              <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
                <div className="rounded-lg bg-muted/50 p-3">
                  <p className="text-2xl font-semibold">
                    {projectsDone}/{projects.length}
                  </p>
                  <p className="text-xs text-muted-foreground">Projects Done</p>
                </div>
                <div className="rounded-lg bg-muted/50 p-3">
                  <p className="text-2xl font-semibold">
                    {doneTasks}/{totalTasks}
                  </p>
                  <p className="text-xs text-muted-foreground">Tasks Done</p>
                </div>
              </div>
            </div>
            <div className="mt-5 flex gap-2">
              <Button className="flex-1" onClick={() => setProjectOpen(true)}>
                View Report
              </Button>
              <Button
                variant="outline"
                size="icon"
                aria-label="Download Project Report CSV"
                onClick={handleDownloadProjectCsv}
              >
                <Download className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Payroll Summary Modal */}
      <Dialog open={payrollOpen} onOpenChange={setPayrollOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>
              Payroll Summary — {payrollDone} Done, {payrollLeft} Left
            </DialogTitle>
          </DialogHeader>
          <div className="max-h-80 overflow-y-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b text-left text-xs uppercase text-muted-foreground">
                  <th className="py-2 pr-4">Employee</th>
                  <th className="py-2 pr-4">Department</th>
                  <th className="py-2 pr-4">Salary</th>
                  <th className="py-2">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {employees.map((e) => (
                  <tr key={e.id}>
                    <td className="py-2 pr-4 font-medium">{e.name}</td>
                    <td className="py-2 pr-4">{e.department}</td>
                    <td className="py-2 pr-4">${e.salary.toLocaleString()}</td>
                    <td className="py-2">
                      <span
                        className={`rounded-full px-2 py-0.5 text-xs ${
                          e.payStatus === "Paid"
                            ? "bg-success/10 text-success"
                            : "bg-warning/10 text-warning"
                        }`}
                      >
                        {e.payStatus}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="flex justify-end">
            <Button onClick={handleDownloadPayrollCsv}>
              <Download className="mr-2 h-4 w-4" /> Download Report (CSV)
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Employee Movement Modal */}
      <Dialog open={employeeOpen} onOpenChange={setEmployeeOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>
              Employee Movement — {addedCount} Added, {removedCount} Removed
            </DialogTitle>
          </DialogHeader>
          <div className="max-h-80 overflow-y-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b text-left text-xs uppercase text-muted-foreground">
                  <th className="py-2 pr-4">Employee</th>
                  <th className="py-2 pr-4">Department</th>
                  <th className="py-2">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {employees.map((e) => {
                  const isRemoved = ["removed", "suspended", "inactive"].includes(
                    e.status.toLowerCase()
                  );
                  return (
                    <tr key={e.id}>
                      <td className="py-2 pr-4 font-medium">{e.name}</td>
                      <td className="py-2 pr-4">{e.department}</td>
                      <td className="py-2">
                        <span
                          className={`rounded-full px-2 py-0.5 text-xs ${
                            isRemoved
                              ? "bg-destructive/10 text-destructive"
                              : "bg-success/10 text-success"
                          }`}
                        >
                          {e.status}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="flex justify-end">
            <Button onClick={handleDownloadEmployeeCsv}>
              <Download className="mr-2 h-4 w-4" /> Download Report (CSV)
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Project & Tasks Report Modal */}
      <Dialog open={projectOpen} onOpenChange={setProjectOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>
              Projects & Tasks Report — {projectsDone} Projects Done, {doneTasks} Tasks Done
            </DialogTitle>
          </DialogHeader>
          <div className="max-h-80 overflow-y-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b text-left text-xs uppercase text-muted-foreground">
                  <th className="py-2 pr-4">Project</th>
                  <th className="py-2 pr-4">Status</th>
                  <th className="py-2 pr-4">Tasks Done</th>
                  <th className="py-2">Tasks Left</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {projects.map((p) => (
                  <tr key={p.id}>
                    <td className="py-2 pr-4 font-medium">{p.name}</td>
                    <td className="py-2 pr-4">{p.status}</td>
                    <td className="py-2 pr-4">{p.doneTasks}</td>
                    <td className="py-2">{p.pendingTasks}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="flex justify-end">
            <Button onClick={handleDownloadProjectCsv}>
              <Download className="mr-2 h-4 w-4" /> Download Report (CSV)
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </OrganizationSection>
  );
}
