
import { useEffect, useState, type FormEvent } from "react";
import { CalendarDays, Check, Plus } from "lucide-react";
import { toast } from "sonner";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { supabase } from "@/lib/supabase";
import { getTodayDateInputValue } from "@/lib/utils";

type LeaveRequest = {
  id: string;
  type: string;
  dates: string;
  startDate: string;
  days: number;
  status: "Pending" | "Approved" | "Rejected";
  note?: string;
};

type EmployeeLeaveProps = {
  employeeId: string | null;
  organizationId: string | null;
};

function getErrorMessage(error: unknown): string {
  if (error instanceof Error) return error.message;

  if (typeof error === "string") return error;

  if (
    typeof error === "object" &&
    error !== null &&
    "message" in error &&
    typeof error.message === "string"
  ) {
    return error.message;
  }

  return "Unexpected database error.";
}

function mapLeaveRequest(row: {
  id: string;
  leave_type: string;
  start_date: string;
  end_date: string;
  days: number;
  status: LeaveRequest["status"];
  note: string | null;
}): LeaveRequest {
  const dateFormat = new Intl.DateTimeFormat("en", {
    month: "short",
    day: "numeric",
  });

  const formatDate = (date: string) =>
    dateFormat.format(new Date(`${date}T12:00:00`));

  return {
    id: row.id,
    type: row.leave_type,
    dates:
      row.start_date === row.end_date
        ? formatDate(row.start_date)
        : `${formatDate(row.start_date)} – ${formatDate(row.end_date)}`,
    startDate: row.start_date,
    days: row.days,
    status: row.status,
    note: row.note || undefined,
  };
}

export function EmployeeLeave({
  employeeId,
  organizationId,
}: EmployeeLeaveProps) {
  const [requests, setRequests] = useState<LeaveRequest[]>([]);
  const [formOpen, setFormOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  let policy = { annual: 15, sick: 8, personal: 5 };
  if (typeof window !== "undefined") {
    try {
      const saved = window.localStorage.getItem("tenantos_leave_policy");
      if (saved) policy = { ...policy, ...JSON.parse(saved) };
    } catch {
      // ignore
    }
  }
  const currentMonth = new Date().toISOString().slice(0, 7);
  const usedByType = (keyword: string) =>
    requests
      .filter(
        (r) =>
          r.status === "Approved" &&
          r.startDate.startsWith(currentMonth) &&
          r.type.toLowerCase().includes(keyword)
      )
      .reduce((sum, r) => sum + (Number(r.days) || 0), 0);

  const annualLeft = Math.max(0, policy.annual - usedByType("annual"));
  const sickLeft = Math.max(0, policy.sick - usedByType("sick"));
  const personalLeft = Math.max(
    0,
    policy.personal - (usedByType("personal") + usedByType("casual"))
  );

  const availableLeaveTypes = [
    ...(annualLeft > 0 ? ["Annual leave"] : []),
    ...(sickLeft > 0 ? ["Sick leave"] : []),
    ...(personalLeft > 0 ? ["Personal day"] : []),
  ];

  // Load employee leave requests
  useEffect(() => {
    let active = true;

    async function loadRequests() {
      if (!organizationId) {
        setRequests([]);
        setLoadError("Your organization record could not be found.");
        setLoading(false);
        return;
      }

      setLoading(true);
      setLoadError(null);

      try {
        // Get actual authenticated Supabase user
        const {
          data: { user },
          error: authError,
        } = await supabase.auth.getUser();

        if (authError) throw authError;

        if (!user) {
          throw new Error("Please login to view your leave requests.");
        }

        const { data, error } = await supabase
          .from("leave_requests")
          .select(
            "id, leave_type, start_date, end_date, days, status, note"
          )
          .eq("employee_id", user.id)
          .eq("organization_id", organizationId)
          .order("created_at", { ascending: false });

        if (error) throw error;

        if (!active) return;

        setRequests((data ?? []).map(mapLeaveRequest));
      } catch (error) {
        if (!active) return;

        setLoadError(
          `Could not load leave requests: ${getErrorMessage(error)}`
        );
      } finally {
        if (active) setLoading(false);
      }
    }

    void loadRequests();

    return () => {
      active = false;
    };
  }, [organizationId]);

  // Submit leave request
  async function submitRequest(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    const form = event.currentTarget;
    const formData = new FormData(form);

    const type = String(formData.get("type") || "");
    const start = String(formData.get("start") || "");
    const end = String(formData.get("end") || "");
    const note = String(formData.get("note") || "").trim();

    if (!employeeId || !organizationId) {
      toast.error("Your employee or organization record could not be found.");
      return;
    }

    if (!type || !start || !end) {
      toast.error("Please fill in all required fields.");
      return;
    }

    if (end < start) {
      toast.error("The end date must be on or after the start date.");
      return;
    }

    // Calculate number of leave days
    const [startYear, startMonth, startDay] = start
      .split("-")
      .map(Number);

    const [endYear, endMonth, endDay] = end
      .split("-")
      .map(Number);

    const startDate = Date.UTC(
      startYear,
      startMonth - 1,
      startDay
    );

    const endDate = Date.UTC(
      endYear,
      endMonth - 1,
      endDay
    );

    const days =
      Math.floor((endDate - startDate) / 86400000) + 1;

    setSubmitting(true);

    try {
      // IMPORTANT: Get authenticated Supabase user
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError) throw authError;

      if (!user) {
        throw new Error("Please login before submitting leave.");
      }

      const { data, error } = await supabase
        .from("leave_requests")
        .insert({
          employee_id: user.id,
          employee_record_id: employeeId,
          organization_id: organizationId,
          leave_type: type,
          start_date: start,
          end_date: end,
          days: days,
          note: note || null,
          status: "Pending",
        })
        .select(
          "id, leave_type, start_date, end_date, days, status, note"
        )
        .single();

      if (error) throw error;

      if (!data) {
        throw new Error(
          "The database did not return the saved request."
        );
      }

      // Update request history immediately
      setRequests((current) => [
        mapLeaveRequest(data),
        ...current,
      ]);

      form.reset();
      setFormOpen(false);

      toast.success(
        "Leave request submitted to your manager."
      );
    } catch (error) {
      console.error("Leave submission error:", error);

      toast.error(
        `Could not save your leave request: ${getErrorMessage(error)}`
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      <div className="emp-page-heading">
        <div>
          <h1>Leave</h1>
          <p>
            Review your balance, plan time away, and track requests.
          </p>
        </div>

        <button
          type="button"
          className="emp-primary-btn"
          onClick={() => setFormOpen((open) => !open)}
        >
          <Plus size={17} />
          {formOpen ? "Close form" : "New request"}
        </button>
      </div>

      {/* Leave balances */}
      {(() => {
        const pct = (left: number, total: number) =>
          total > 0 ? `${Math.min(100, Math.round((left / total) * 100))}%` : "0%";

        return (
          <div className="emp-leave-balances">
            <article className="emp-leave-balance annual">
              <span>Annual leave</span>
              <strong>
                {annualLeft} <small>days left</small>
              </strong>
              <div className="emp-progress">
                <span style={{ width: pct(annualLeft, policy.annual) }} />
              </div>
              <small>{policy.annual} days allowance</small>
            </article>

            <article className="emp-leave-balance sick">
              <span>Sick leave</span>
              <strong>
                {sickLeft} <small>days left</small>
              </strong>
              <div className="emp-progress">
                <span style={{ width: pct(sickLeft, policy.sick) }} />
              </div>
              <small>{policy.sick} days allowance</small>
            </article>

            <article className="emp-leave-balance personal">
              <span>Personal leave</span>
              <strong>
                {personalLeft} <small>days left</small>
              </strong>
              <div className="emp-progress">
                <span style={{ width: pct(personalLeft, policy.personal) }} />
              </div>
              <small>{policy.personal} days allowance</small>
            </article>
          </div>
        );
      })()}

      {/* New leave request form */}
      {formOpen && (
        <section className="emp-card">
          <div className="emp-section-heading">
            <div>
              <h2>Request time off</h2>
              <p>
                Provide the dates and a short note for your manager.
              </p>
            </div>
          </div>

          <form
            className="emp-request-form"
            onSubmit={submitRequest}
          >
            <label>
              Leave type
              <Select name="type" defaultValue={availableLeaveTypes[0] ?? ""}>
                <SelectTrigger className="mt-1 w-full">
                  <SelectValue placeholder="No leave balance left" />
                </SelectTrigger>
                <SelectContent>
                  {availableLeaveTypes.map((leaveOption) => (
                    <SelectItem key={leaveOption} value={leaveOption}>
                      {leaveOption}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </label>

            <label>
              From
              <input
                type="date"
                name="start"
                min={getTodayDateInputValue()}
                required
              />
            </label>

            <label>
              To
              <input
                type="date"
                name="end"
                min={getTodayDateInputValue()}
                required
              />
            </label>

            <label className="emp-form-wide">
              Note for approver
              <textarea
                name="note"
                placeholder="Add context for your request (optional)"
                rows={3}
              />
            </label>

            <div className="emp-form-wide emp-form-actions">
              <small>
                Your request will be sent to your manager for approval.
              </small>

              <button
                type="submit"
                className="emp-primary-btn"
                disabled={submitting}
              >
                {submitting
                  ? "Submitting…"
                  : "Submit request"}
              </button>
            </div>
          </form>
        </section>
      )}

      {/* Request history */}
      <div className="emp-grid">
        <section className="emp-card">
          <div className="emp-section-heading">
            <div>
              <h2>Request history</h2>
              <p>Recent and upcoming time off.</p>
            </div>
          </div>

          <div className="emp-leave-request-list">
            {loading && (
              <p role="status">Loading leave requests…</p>
            )}

            {loadError && (
              <p role="alert">{loadError}</p>
            )}

            {!loading &&
              !loadError &&
              requests.length === 0 && (
                <p>No leave requests yet.</p>
              )}

            {requests.map((request) => (
              <div
                className="emp-leave-request"
                key={request.id}
              >
                <span className="emp-leave-icon">
                  <CalendarDays size={18} />
                </span>

                <div>
                  <strong>{request.type}</strong>
                  <small>
                    {request.dates} · {request.days}{" "}
                    {request.days === 1 ? "day" : "days"}
                    {request.note ? ` · ${request.note}` : ""}
                  </small>
                </div>

                <span
                  className={`emp-status ${
                    request.status === "Approved"
                      ? "success"
                      : request.status === "Rejected"
                      ? "danger"
                      : "warning"
                  }`}
                >
                  {request.status}
                </span>
              </div>
            ))}
          </div>
        </section>

        {/* Upcoming holidays */}
        <section className="emp-card">
          <div className="emp-section-heading">
            <div>
              <h2>Upcoming holidays</h2>
              <p>Company calendar · sample</p>
            </div>
          </div>

          <div className="emp-holiday">
            <span className="emp-holiday-date">
              DEC<strong>24</strong>
            </span>
            <div>
              <strong>Winter break</strong>
              <small>Thursday · Company holiday</small>
            </div>
            <Check size={17} />
          </div>

          <div className="emp-holiday">
            <span className="emp-holiday-date">
              JAN<strong>01</strong>
            </span>
            <div>
              <strong>New Year’s Day</strong>
              <small>Friday · Company holiday</small>
            </div>
            <Check size={17} />
          </div>

          <div className="emp-holiday">
            <span className="emp-holiday-date">
              JAN<strong>18</strong>
            </span>
            <div>
              <strong>Community day</strong>
              <small>Monday · Company holiday</small>
            </div>
            <Check size={17} />
          </div>
        </section>
      </div>
    </>
  );
}
    