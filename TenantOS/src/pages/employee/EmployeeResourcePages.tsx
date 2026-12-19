import { useEffect, useState } from "react";
import { ArrowUpRight, Mail } from "lucide-react";
import { EmployeeDemoNotice } from "@/components/employee/EmployeeDemoNotice";
import { ThemeToggle } from "@/components/tenant/ThemeToggle";
import { SUPPORT_EMAIL_RECIPIENTS } from "@/lib/support-contacts";
import { formatAnnouncementAudience } from "@/lib/announcement-audience";
import { fetchEmployeeAnnouncements } from "@/lib/employee-announcements";
import { useAuth } from "@/lib/auth-context";
import { supabase } from "@/lib/supabase";
import { useTenant } from "@/lib/tenant-store";

export type EmployeeResourcePageKey =
  "projects" | "team" | "announcements" | "calendar" | "support" | "settings";

type ResourceItem = {
  title: string;
  detail: string;
  status?: string;
};

const resourcePages: Record<
  Exclude<EmployeeResourcePageKey, "support" | "settings">,
  { title: string; description: string; items: ResourceItem[] }
> = {
  projects: {
    title: "My projects",
    description: "Projects you’re currently assigned to.",
    items: [
      {
        title: "Platform redesign",
        detail: "Product team · Due March 28",
        status: "In progress",
      },
      {
        title: "Employee experience",
        detail: "People team · Due April 18",
        status: "Planning",
      },
      {
        title: "Design system refresh",
        detail: "Design team · Due May 02",
        status: "In progress",
      },
    ],
  },
  team: {
    title: "My team",
    description: "People you work with in your team.",
    items: [
      { title: "Priya Desai", detail: "Product Manager · Product" },
      { title: "Marcus Lee", detail: "Software Engineer · Product" },
      { title: "Emma Wilson", detail: "UX Designer · Product" },
    ],
  },
  announcements: {
    title: "Announcements",
    description: "Updates shared with your company, department, or projects.",
    items: [],
  },
  calendar: {
    title: "Calendar",
    description: "Upcoming meetings and important deadlines.",
    items: [
      {
        title: "Product sprint planning",
        detail: "Today · 10:00 AM · Product team",
      },
      {
        title: "Submit weekly update",
        detail: "Tomorrow · End of day · Team deadline",
      },
      {
        title: "Quarterly town hall",
        detail: "Friday · 3:00 PM · Company-wide",
      },
    ],
  },
};

export function EmployeeResourcePage({ page }: { page: EmployeeResourcePageKey }) {
  const { user } = useAuth();
  const { activeOrganizationId } = useTenant();
  const [liveItems, setLiveItems] = useState<ResourceItem[] | null>(null);

  useEffect(() => {
    if (page !== "projects" && page !== "team" && page !== "announcements" && page !== "calendar") {
      setLiveItems(null);
      return;
    }

    if (page === "announcements") {
      const loadAnnouncements = async () => {
        const [notifData, empRes] = await Promise.all([
          user?.email && activeOrganizationId
            ? fetchEmployeeAnnouncements(user.email, activeOrganizationId)
            : Promise.resolve([]),
          user?.email && activeOrganizationId
            ? supabase
                .from("employees")
                .select("id")
                .eq("email", user.email)
                .eq("organization_id", activeOrganizationId)
                .limit(1)
                .maybeSingle()
            : Promise.resolve({ data: null }),
        ]);

        const feed: ResourceItem[] = [];

        if (empRes.data?.id) {
          const { data: myTasks } = await supabase
            .from("employee_tasks")
            .select("id, title, project_id, priority, created_at")
            .eq("employee_id", empRes.data.id)
            .order("created_at", { ascending: false })
            .limit(10);

          const pIds = Array.from(
            new Set((myTasks ?? []).map((t) => t.project_id).filter(Boolean)),
          );
          if (pIds.length > 0) {
            const { data: projData } = await supabase
              .from("projects")
              .select("id, name, status")
              .in("id", pIds);
            for (const p of projData ?? []) {
              feed.push({
                title: `Project assigned: ${p.name || "Untitled"}`,
                detail: `Status: ${p.status || "Active"}`,
                status: "Project",
              });
            }
          }

          for (const t of myTasks ?? []) {
            feed.push({
              title: `New task: ${t.title || "Untitled"}`,
              detail: `Priority: ${t.priority || "Medium"}`,
              status: "Task",
            });
          }
        }

        for (const n of notifData ?? []) {
          feed.push({
            title: String(n.title || "Announcement"),
            detail: String(n.message || ""),
            status: formatAnnouncementAudience(n.audience),
          });
        }

        setLiveItems(feed);
      };
      void loadAnnouncements().catch((error) => {
        console.error("Failed to load targeted announcements:", error);
      });
      return;
    }

    if (!user?.email || !activeOrganizationId) return;

    const loadLive = async () => {
      const { data: emp } = await supabase
        .from("employees")
        .select("id")
        .eq("email", user.email)
        .eq("organization_id", activeOrganizationId)
        .limit(1)
        .maybeSingle();

      if (!emp?.id) {
        setLiveItems([]);
        return;
      }

      const { data: myTasks } = await supabase
        .from("employee_tasks")
        .select("project_id")
        .eq("employee_id", emp.id);

      const projectIds = Array.from(
        new Set((myTasks ?? []).map((t) => t.project_id).filter(Boolean)),
      );

      if (projectIds.length === 0) {
        setLiveItems([]);
        return;
      }

      if (page === "calendar") {
        const { data: myFullTasks } = await supabase
          .from("employee_tasks")
          .select("id, title, due_date, priority, status, project_id")
          .eq("employee_id", emp.id);

        const { data: projData } = projectIds.length
          ? await supabase
              .from("projects")
              .select("id, name, due_date, status")
              .in("id", projectIds)
          : { data: [] };

        const calItems: ResourceItem[] = [];
        for (const p of projData ?? []) {
          if (p.due_date) {
            calItems.push({
              title: `Project: ${p.name || "Untitled"}`,
              detail: `Due ${new Date(p.due_date).toLocaleDateString()}`,
              status: String(p.status || "Active"),
            });
          }
        }
        for (const t of myFullTasks ?? []) {
          if (t.due_date) {
            calItems.push({
              title: `Task: ${t.title || "Untitled"}`,
              detail: `Due ${new Date(t.due_date).toLocaleDateString()} · ${t.priority || "Medium"} priority`,
              status: String(t.status || "Pending"),
            });
          }
        }
        setLiveItems(calItems);
        return;
      }

      if (page === "projects") {
        const { data: projData } = await supabase
          .from("projects")
          .select("id, name, status, due_date")
          .in("id", projectIds);

        setLiveItems(
          (projData ?? []).map((p) => ({
            title: String(p.name || "Untitled project"),
            detail: p.due_date ? `Due ${new Date(p.due_date).toLocaleDateString()}` : "No due date",
            status: String(p.status || "Active"),
          })),
        );
        return;
      }

      // page === "team": find all employees assigned to the same projectIds
      const { data: sharedTasks } = await supabase
        .from("employee_tasks")
        .select("employee_id, project_id")
        .in("project_id", projectIds);

      const teammateIds = Array.from(
        new Set(
          (sharedTasks ?? [])
            .map((t) => t.employee_id)
            .filter((id): id is string => Boolean(id) && id !== emp.id),
        ),
      );

      if (teammateIds.length === 0) {
        setLiveItems([]);
        return;
      }

      const { data: teammates } = await supabase
        .from("employees")
        .select("id, first_name, last_name, email, title, department")
        .in("id", teammateIds);

      setLiveItems(
        (teammates ?? []).map((m) => ({
          title:
            [m.first_name, m.last_name].filter(Boolean).join(" ").trim() || m.email || "Teammate",
          detail: `${m.title || "Employee"} · ${m.department || "General"}`,
        })),
      );
    };

    loadLive();
  }, [activeOrganizationId, page, user?.email]);

  if (page === "support") return <EmployeeSupportPage />;
  if (page === "settings") return <EmployeeSettingsPage />;

  const content = resourcePages[page];
  const items = liveItems ?? content.items;

  return (
    <>
      <div className="emp-page-heading">
        <div>
          <h1>{content.title}</h1>
          <p>{content.description}</p>
        </div>
      </div>
      {page !== "projects" &&
        page !== "team" &&
        page !== "announcements" &&
        page !== "calendar" && <EmployeeDemoNotice />}
      <section className="emp-card emp-notifications-card">
        <div className="emp-notification-list">
          {items.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">
              {page === "team"
                ? "No teammates on your assigned projects yet."
                : page === "announcements"
                  ? "No announcements yet."
                  : page === "calendar"
                    ? "No upcoming project or task deadlines."
                    : "No assigned projects yet."}
            </p>
          ) : (
            items.map((item) => (
              <article className="emp-notification-row" key={item.title}>
                <div className="emp-notification-copy">
                  <strong>{item.title}</strong>
                  <p>{item.detail}</p>
                </div>
                {item.status && <span className="emp-status info">{item.status}</span>}
              </article>
            ))
          )}
        </div>
      </section>
    </>
  );
}

function EmployeeSupportPage() {
  return (
    <>
      <div className="emp-page-heading">
        <div>
          <h1>Help &amp; Support</h1>
          <p>Get help with your account or employee workspace.</p>
        </div>
      </div>
      <section className="emp-card">
        <h2>Contact support</h2>
        <p className="emp-muted-line">
          Send a message to the TenantOS support team and include a short description of what you
          need help with.
        </p>
        <a
          className="emp-outline-btn"
          href={`mailto:${SUPPORT_EMAIL_RECIPIENTS}?subject=TenantOS%20employee%20support`}
        >
          <Mail size={16} aria-hidden="true" />
          Email support
          <ArrowUpRight size={15} aria-hidden="true" />
        </a>
      </section>
    </>
  );
}

function EmployeeSettingsPage() {
  const [emailUpdates, setEmailUpdates] = useState(true);
  const [taskReminders, setTaskReminders] = useState(true);

  return (
    <>
      <div className="emp-page-heading">
        <div>
          <h1>Settings</h1>
          <p>Manage preferences for your employee workspace.</p>
        </div>
      </div>
      <EmployeeDemoNotice />
      <section className="emp-card">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2>Appearance</h2>
            <p>Choose the color theme for your workspace.</p>
          </div>
          <ThemeToggle />
        </div>
      </section>
      <section className="emp-card">
        <h2>Notifications</h2>
        <div className="emp-notification-list">
          <label className="emp-notification-row">
            <span className="emp-notification-copy">
              <strong>Company updates</strong>
              <p>Receive email updates about company announcements.</p>
            </span>
            <input
              type="checkbox"
              checked={emailUpdates}
              onChange={(event) => setEmailUpdates(event.target.checked)}
            />
          </label>
          <label className="emp-notification-row">
            <span className="emp-notification-copy">
              <strong>Task reminders</strong>
              <p>Receive reminders about upcoming task deadlines.</p>
            </span>
            <input
              type="checkbox"
              checked={taskReminders}
              onChange={(event) => setTaskReminders(event.target.checked)}
            />
          </label>
        </div>
      </section>
    </>
  );
}
