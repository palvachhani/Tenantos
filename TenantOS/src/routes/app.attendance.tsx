
import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { OrganizationSection } from "@/pages/organization/OrganizationSection";
import { supabase } from "@/lib/supabase";
import { useTenant } from "@/lib/tenant-store";

export const Route = createFileRoute("/app/attendance")({
  component: Attendance,
});

type AttendanceRecord = {
  id: string;
  employee_id: string;
  work_date: string;
  check_in: string | null;
  check_out: string | null;
};

type AttendanceRow = AttendanceRecord & {
  employeeName: string;
  department: string;
  status: string;
  workingHours: string;
};

const demoRows: AttendanceRow[] = [
  {
    id: "demo-1",
    employee_id: "",
    work_date: "2026-12-08",
    check_in: "09:02 AM",
    check_out: "05:34 PM",
    employeeName: "Aarav Patel",
    department: "Engineering",
    status: "Present",
    workingHours: "8h 32m",
  },
  {
    id: "demo-2",
    employee_id: "",
    work_date: "2026-12-08",
    check_in: "09:18 AM",
    check_out: "05:41 PM",
    employeeName: "Sara Khan",
    department: "Product",
    status: "Late",
    workingHours: "8h 23m",
  },
  {
    id: "demo-3",
    employee_id: "",
    work_date: "2026-12-08",
    check_in: "08:51 AM",
    check_out: "05:12 PM",
    employeeName: "Riya Shah",
    department: "Marketing",
    status: "Present",
    workingHours: "8h 21m",
  },
  {
    id: "demo-4",
    employee_id: "",
    work_date: "2026-12-07",
    check_in: "09:00 AM",
    check_out: "05:26 PM",
    employeeName: "Dev Mehta",
    department: "Engineering",
    status: "Present",
    workingHours: "8h 26m",
  },
];

function getStatus(checkIn: string | null) {
  if (!checkIn) return "Absent";

  const date = new Date(checkIn);

  return date.getHours() > 9 ||
    (date.getHours() === 9 && date.getMinutes() > 0)
    ? "Late"
    : "Present";
}

function formatTime(value: string | null) {
  if (!value) return "—";

  return new Intl.DateTimeFormat("en", {
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(value));
}

function formatDuration(
  start: string | null,
  end: string | null
) {
  if (!start || !end) return "In progress";

  const minutes = Math.max(
    0,
    Math.floor(
      (new Date(end).getTime() -
        new Date(start).getTime()) / 60000
    )
  );

  return `${Math.floor(minutes / 60)}h ${minutes % 60}m`;
}

function csvCell(value: string) {
  return `"${String(value).replace(/"/g, '""')}"`;
}

function Attendance() {
  const { activeOrganizationId, employees } = useTenant();

  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    async function loadAttendance() {
      if (!activeOrganizationId) {
        setRecords([]);
        setErrorMessage("No active organization is selected.");
        setLoading(false);
        return;
      }

      setLoading(true);
      setErrorMessage(null);

      try {
        const { data, error } = await supabase
          .from("employee_attendance")
          .select(
            "id, employee_id, work_date, check_in, check_out"
          )
          .eq("organization_id", activeOrganizationId)
          .order("work_date", { ascending: false });

        if (error) throw error;

        if (!active) return;

        setRecords(data ?? []);
      } catch (error) {
        if (!active) return;

        setErrorMessage(
          error instanceof Error
            ? error.message
            : "Could not load attendance records."
        );
      } finally {
        if (active) setLoading(false);
      }
    }

    void loadAttendance();

    return () => {
      active = false;
    };
  }, [activeOrganizationId]);

  // Connect attendance records with employee information
  const rows = useMemo<AttendanceRow[]>(
    () =>
      records.map((record) => {
        const employee = employees.find(
          (item) => item.id === record.employee_id
        );

        return {
          ...record,
          employeeName: employee
            ? `${employee.firstName} ${employee.lastName}`.trim()
            : record.employee_id,
          department: employee?.department || "—",
          status: getStatus(record.check_in),
          workingHours: formatDuration(
            record.check_in,
            record.check_out
          ),
        };
      }),
    [records, employees]
  );

  const demoPreview =
    !loading && !errorMessage && rows.length === 0;

  const displayedRows = demoPreview ? demoRows : rows;

  // Export attendance report
  function exportReport() {
    if (rows.length === 0) {
      toast.info("There are no attendance records to export.");
      return;
    }

    const csvRows = [
      [
        "Employee",
        "Department",
        "Date",
        "Clock in",
        "Clock out",
        "Working hours",
        "Status",
      ],

      ...rows.map((row) => [
        row.employeeName,
        row.department,
        row.work_date,
        row.check_in ? formatTime(row.check_in) : "",
        row.check_out ? formatTime(row.check_out) : "",
        row.workingHours,
        row.status,
      ]),
    ];

    const csv = csvRows
      .map((row) => row.map(csvCell).join(","))
      .join("\r\n");

    const blob = new Blob(["\uFEFF", csv], {
      type: "text/csv;charset=utf-8",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = `attendance-${new Date()
      .toISOString()
      .slice(0, 10)}.csv`;

    link.click();

    URL.revokeObjectURL(url);

    toast.success("Attendance report downloaded.");
  }

  const counts = {
    present: displayedRows.filter(
      (row) => row.status === "Present"
    ).length,

    late: displayedRows.filter(
      (row) => row.status === "Late"
    ).length,

    onLeave: 0,

    absent: displayedRows.filter(
      (row) => row.status === "Absent"
    ).length,
  };

  return (
    <OrganizationSection
      title="Attendance"
      description="Monitor daily attendance and working hours."
      action="Export report"
      onAction={exportReport}
    >
      {errorMessage && (
        <p
          role="alert"
          className="mb-4 text-sm text-destructive"
        >
          {errorMessage}
        </p>
      )}

      <div className="mb-6 grid gap-4 sm:grid-cols-4">
        {[
          [String(counts.present), "Present"],
          [String(counts.late), "Late"],
          [String(counts.onLeave), "On leave"],
          [String(counts.absent), "Absent"],
        ].map(([value, label]) => (
          <div
            key={label}
            className="rounded-xl border bg-card p-5"
          >
            <p className="text-2xl font-semibold">{value}</p>
            <p className="mt-1 text-sm text-muted-foreground">
              {label}
            </p>
          </div>
        ))}
      </div>

      <div className="overflow-x-auto rounded-xl border bg-card">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b text-left text-xs uppercase text-muted-foreground">
              {[
                "Employee",
                "Department",
                "Date",
                "Clock in",
                "Clock out",
                "Working hours",
                "Status",
              ].map((heading) => (
                <th
                  key={heading}
                  className="px-5 py-4 font-medium"
                >
                  {heading}
                </th>
              ))}
            </tr>
          </thead>

          <tbody>
            {loading ? (
              <tr>
                <td
                  colSpan={7}
                  className="px-5 py-8 text-center text-muted-foreground"
                >
                  Loading attendance…
                </td>
              </tr>
            ) : displayedRows.length === 0 ? (
              <tr>
                <td
                  colSpan={7}
                  className="px-5 py-8 text-center text-muted-foreground"
                >
                  No attendance records found.
                </td>
              </tr>
            ) : (
              displayedRows.map((row) => (
                <tr
                  key={row.id}
                  className="border-b last:border-0"
                >
                  <td className="px-5 py-4 font-medium">
                    {row.employeeName}
                  </td>

                  <td className="px-5 py-4">
                    {row.department}
                  </td>

                  <td className="px-5 py-4">
                    {row.work_date}
                  </td>

                  <td className="px-5 py-4">
                    {row.check_in &&
                    row.check_in.includes("T")
                      ? formatTime(row.check_in)
                      : row.check_in ?? "—"}
                  </td>

                  <td className="px-5 py-4">
                    {row.check_out &&
                    row.check_out.includes("T")
                      ? formatTime(row.check_out)
                      : row.check_out ?? "—"}
                  </td>

                  <td className="px-5 py-4">
                    {row.workingHours}
                  </td>

                  <td className="px-5 py-4">
                    <span
                      className={
                        row.status === "Late"
                          ? "text-amber-600"
                          : row.status === "Absent"
                            ? "text-red-600"
                            : "text-green-600"
                      }
                    >
                      {row.status}
                    </span>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </OrganizationSection>
  );
}
