
import { useEffect, useMemo, useState } from "react";
import {
  CalendarDays,
  Clock3,
  LogIn,
  LogOut,
  Timer,
} from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/lib/supabase";

type AttendanceRecord = {
  id: string;
  work_date: string;
  check_in: string | null;
  check_out: string | null;
};

function localDateValue(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function formatTime(value: string | null) {
  if (!value) return "— — : — —";

  return new Intl.DateTimeFormat("en", {
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(value));
}

function formatDuration(
  start: string | null,
  end: string | null
) {
  if (!start || !end) return "—";

  const minutes = Math.max(
    0,
    Math.floor(
      (new Date(end).getTime() -
        new Date(start).getTime()) / 60000
    )
  );

  return `${Math.floor(minutes / 60)}h ${minutes % 60}m`;
}

function getAttendanceStatus(checkIn: string | null) {
  if (!checkIn) return "Absent";

  const date = new Date(checkIn);

  return date.getHours() > 9 ||
    (date.getHours() === 9 && date.getMinutes() > 0)
    ? "Late"
    : "Present";
}

export function EmployeeAttendance({
  employeeId,
  organizationId,
}: {
  employeeId: string | null;
  organizationId: string | null;
}) {
  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const todayValue = localDateValue(new Date());

  const todayRecord =
    records.find((record) => record.work_date === todayValue) ?? null;

  const today = new Intl.DateTimeFormat("en", {
    weekday: "long",
    month: "long",
    day: "numeric",
  }).format(new Date());

  // Load attendance records
  useEffect(() => {
    let active = true;

    async function loadAttendance() {
      if (!employeeId || !organizationId) {
        setRecords([]);
        setErrorMessage(
          "Your employee or organization record could not be found."
        );
        setLoading(false);
        return;
      }

      setLoading(true);
      setErrorMessage(null);

      try {
        const { data, error } = await supabase
          .from("employee_attendance")
          .select("id, work_date, check_in, check_out")
          .eq("employee_id", employeeId)
          .eq("organization_id", organizationId)
          .order("work_date", { ascending: false })
          .limit(30);

        if (error) throw error;

        if (!active) return;

        setRecords(data ?? []);
      } catch (error) {
        if (!active) return;

        setErrorMessage(
          error instanceof Error
            ? error.message
            : "Could not load attendance."
        );
      } finally {
        if (active) setLoading(false);
      }
    }

    void loadAttendance();

    return () => {
      active = false;
    };
  }, [employeeId, organizationId]);

  // Calculate monthly attendance metrics
  const metrics = useMemo(() => {
    const month = todayValue.slice(0, 7);

    const monthRecords = records.filter((record) =>
      record.work_date.startsWith(month)
    );

    const completed = monthRecords.filter(
      (record) => record.check_in && record.check_out
    );

    const totalMinutes = completed.reduce((total, record) => {
      return (
        total +
        Math.max(
          0,
          Math.floor(
            (new Date(record.check_out!).getTime() -
              new Date(record.check_in!).getTime()) /
              60000
          )
        )
      );
    }, 0);

    const present = monthRecords.filter(
      (record) =>
        ["Present", "Late"].includes(
          getAttendanceStatus(record.check_in)
        )
    ).length;

    const onTime = monthRecords.filter(
      (record) =>
        getAttendanceStatus(record.check_in) === "Present"
    ).length;

    return {
      present,
      totalMinutes,
      onTimeRate: monthRecords.length
        ? Math.round((onTime / monthRecords.length) * 100)
        : 0,
    };
  }, [records, todayValue]);

  // Check in / Check out
  async function toggleCheckIn() {
    if (!employeeId || !organizationId) {
      toast.error("Your employee or organization record could not be found.");
      return;
    }

    if (todayRecord?.check_out) {
      toast.info("Your attendance for today is already complete.");
      return;
    }

    setSaving(true);

    try {
      const now = new Date();

      if (todayRecord) {
        // Check out
        const { data, error } = await supabase
          .from("employee_attendance")
          .update({
            check_out: now.toISOString(),
          })
          .eq("id", todayRecord.id)
          .eq("employee_id", employeeId)
          .eq("organization_id", organizationId)
          .select("id, work_date, check_in, check_out")
          .single();

        if (error) throw error;

        setRecords((current) =>
          current.map((record) =>
            record.id === data.id ? data : record
          )
        );

        toast.success("Checked out. Your attendance was saved.");
      } else {
        // Check in
        const { data, error } = await supabase
          .from("employee_attendance")
          .insert({
            employee_id: employeeId,
            organization_id: organizationId,
            work_date: todayValue,
            check_in: now.toISOString(),
          })
          .select("id, work_date, check_in, check_out")
          .single();

        if (error) throw error;

        setRecords((current) => [data, ...current]);

        toast.success("Checked in. Your attendance was saved.");
      }
    } catch (error) {
      console.error("Attendance error:", error);

      toast.error(
        `Attendance error: ${
          error instanceof Error
            ? error.message
            : "Something went wrong."
        }`
      );
    } finally {
      setSaving(false);
    }
  }

  const activeShift = Boolean(
    todayRecord?.check_in && !todayRecord.check_out
  );

  return (
    <>
      <div className="emp-page-heading">
        <div>
          <h1>Attendance</h1>
          <p>Track your workday and review recent hours.</p>
        </div>

        <span className="emp-status info">
          <CalendarDays size={14} /> {today}
        </span>
      </div>

      {errorMessage && (
        <p role="alert" className="mb-4 text-sm text-destructive">
          {errorMessage}
        </p>
      )}

      <div className="emp-attendance-layout">
        <section className="emp-card emp-attendance-checkin">
          <div className="emp-section-heading">
            <div>
              <h2>Today’s time</h2>
              <p>
                Check in when you start and check out when you finish.
              </p>
            </div>

            <span
              className={`emp-status ${
                activeShift ? "success" : "warning"
              }`}
            >
              <span className="emp-live-dot" />
              {activeShift
                ? "On the clock"
                : todayRecord?.check_out
                  ? "Shift complete"
                  : "Not checked in"}
            </span>
          </div>

          <div className="emp-clock-time">
            {formatTime(todayRecord?.check_in ?? null)}
          </div>

          <p className="emp-muted-line">
            {activeShift
              ? `You checked in at ${formatTime(
                  todayRecord?.check_in ?? null
                )}. Remember to check out when you finish.`
              : todayRecord?.check_out
                ? `Last check-out recorded at ${formatTime(
                    todayRecord.check_out
                  )}.`
                : "Check in when you start your workday."}
          </p>

          <button
            className={
              activeShift ? "emp-secondary-btn" : "emp-primary-btn"
            }
            type="button"
            onClick={toggleCheckIn}
            disabled={
              loading || saving || Boolean(todayRecord?.check_out)
            }
          >
            {activeShift ? (
              <LogOut size={17} />
            ) : (
              <LogIn size={17} />
            )}

            {saving
              ? "Saving…"
              : activeShift
                ? "Check out"
                : todayRecord?.check_out
                  ? "Shift complete"
                  : "Check in"}
          </button>

          <div className="emp-checkin-details">
            <span>
              <Clock3 size={16} />
              {todayRecord?.check_in
                ? `Started ${formatTime(todayRecord.check_in)}`
                : "No check-in yet"}
            </span>

            <span>
              <Timer size={16} />
              {formatDuration(
                todayRecord?.check_in ?? null,
                todayRecord?.check_out ?? null
              )}{" "}
              recorded
            </span>
          </div>
        </section>

        <section className="emp-attendance-metrics">
          <article className="emp-metric-card">
            <span>Days present</span>
            <strong>{metrics.present}</strong>
            <small>This month · saved attendance</small>
          </article>

          <article className="emp-metric-card">
            <span>Hours worked</span>
            <strong>
              {Math.floor(metrics.totalMinutes / 60)}h{" "}
              {metrics.totalMinutes % 60}m
            </strong>
            <small>Completed shifts this month</small>
          </article>

          <article className="emp-metric-card">
            <span>On-time rate</span>
            <strong>{metrics.onTimeRate}%</strong>
            <small>Based on saved records</small>
          </article>
        </section>
      </div>

      <section className="emp-card emp-table-card">
        <div className="emp-section-heading">
          <div>
            <h2>Recent attendance</h2>
            <p>Your latest saved attendance records.</p>
          </div>

          <span className="emp-outline-btn">
            Last 30 records <CalendarDays size={15} />
          </span>
        </div>

        <div className="emp-table-wrap">
          <table className="emp-table">
            <thead>
              <tr>
                <th>Date</th>
                <th>Check in</th>
                <th>Check out</th>
                <th>Total hours</th>
                <th>Status</th>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={5}>Loading attendance…</td>
                </tr>
              ) : records.length === 0 ? (
                <tr>
                  <td colSpan={5}>No attendance records yet.</td>
                </tr>
              ) : (
                records.slice(0, 5).map((record) => {
                  const status = getAttendanceStatus(record.check_in);

                  return (
                    <tr key={record.id}>
                      <td>
                        <strong>
                          {new Intl.DateTimeFormat("en", {
                            weekday: "short",
                            month: "short",
                            day: "numeric",
                          }).format(
                            new Date(`${record.work_date}T12:00:00`)
                          )}
                        </strong>
                      </td>

                      <td>{formatTime(record.check_in)}</td>
                      <td>{formatTime(record.check_out)}</td>
                      <td>
                        {formatDuration(
                          record.check_in,
                          record.check_out
                        )}
                      </td>

                      <td>
                        <span
                          className={`emp-status ${
                            status === "Late" ? "warning" : "success"
                          }`}
                        >
                          {status}
                        </span>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}
