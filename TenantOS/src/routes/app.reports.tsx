import { createFileRoute } from "@tanstack/react-router";
import { toast } from "sonner";
import { OrganizationSection } from "@/pages/organization/OrganizationSection";
import { useTenant } from "@/lib/tenant-store";

export const Route = createFileRoute("/app/reports")({ component: Reports });

function csvCell(value: string) {
  return `"${value.replace(/"/g, '""')}"`;
}

function downloadCsv(filename: string, rows: string[][]) {
  const contents = rows.map((row) => row.map(csvCell).join(",")).join("\r\n");
  const url = URL.createObjectURL(new Blob([contents], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

function Reports() {
  const { employees } = useTenant();
  const demoPreview = employees.length === 0;

  function exportHeadcountReport() {
    if (employees.length === 0) {
      toast.info("There are no employee records to include in a report.");
      return;
    }

    downloadCsv(`employee-headcount-${new Date().toISOString().slice(0, 10)}.csv`, [
      ["First name", "Last name", "Email", "Department", "Role", "Status", "Joined"],
      ...employees.map((employee) => [
        employee.firstName,
        employee.lastName,
        employee.email,
        employee.department,
        employee.role,
        employee.status,
        employee.joined,
      ]),
    ]);
    toast.success("Employee headcount report downloaded.");
  }

  const byDepartment = new Map<string, number>();
  for (const employee of employees) {
    const department = employee.department || "Unassigned";
    byDepartment.set(department, (byDepartment.get(department) ?? 0) + 1);
  }
  const displayedDepartments = demoPreview
    ? [["Engineering", 42], ["Product", 18], ["Marketing", 15], ["People & Culture", 9]]
    : Array.from(byDepartment);

  return (
    <OrganizationSection
      title="Reports & Analytics"
      description="Review current workforce data and download reports."
      action="Create report"
      onAction={exportHeadcountReport}
    >
      <div className="mb-6 grid gap-4 sm:grid-cols-2">
        <section className="rounded-xl border bg-card p-5">
          <span className="rounded-full bg-muted px-2.5 py-1 text-xs">People</span>
          <h2 className="mt-4 font-semibold">Employee headcount</h2>
          <p className="mt-1 text-sm text-muted-foreground">{demoPreview ? "248 sample employee records" : `${employees.length} current employee records`}</p>
          <button type="button" className="mt-5 text-sm font-medium text-primary" onClick={exportHeadcountReport}>
            Download report
          </button>
        </section>
        <section className="rounded-xl border bg-card p-5">
          <span className="rounded-full bg-muted px-2.5 py-1 text-xs">People</span>
          <h2 className="mt-4 font-semibold">Department distribution</h2>
          <p className="mt-1 text-sm text-muted-foreground">{displayedDepartments.length} departments represented</p>
          <button
            type="button"
            className="mt-5 text-sm font-medium text-primary"
            onClick={() =>
              downloadCsv(`department-headcount-${new Date().toISOString().slice(0, 10)}.csv`, [
                ["Department", "Employee count"],
                ...displayedDepartments.map(([department, count]) => [department, String(count)]),
              ])
            }
          >
            Download report
          </button>
        </section>
      </div>
      <p className="text-sm text-muted-foreground">Reports include current organization employee data. Attendance, payroll, and recruitment reports require those records to be configured.</p>
    </OrganizationSection>
  );
}
