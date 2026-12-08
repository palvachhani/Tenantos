import { useState } from "react";
import { ArrowUpRight, Mail } from "lucide-react";
import { EmployeeDemoNotice } from "@/components/employee/EmployeeDemoNotice";

export type EmployeeResourcePageKey =
  | "projects"
  | "team"
  | "announcements"
  | "calendar"
  | "support"
  | "settings";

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
    description: "Updates shared with your company.",
    items: [
      {
        title: "Quarterly town hall",
        detail: "People & Culture · Friday at 3:00 PM",
        status: "This week",
      },
      {
        title: "Benefits enrollment is open",
        detail: "People & Culture · Review your options by December 20",
        status: "Action needed",
      },
      {
        title: "Office holiday schedule",
        detail: "Operations · Updated December 1",
        status: "Company update",
      },
    ],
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

export function EmployeeResourcePage({
  page,
}: {
  page: EmployeeResourcePageKey;
}) {
  if (page === "support") return <EmployeeSupportPage />;
  if (page === "settings") return <EmployeeSettingsPage />;

  const content = resourcePages[page];

  return (
    <>
      <div className="emp-page-heading">
        <div>
          <h1>{content.title}</h1>
          <p>{content.description}</p>
        </div>
      </div>
      <EmployeeDemoNotice />
      <section className="emp-card emp-notifications-card">
        <div className="emp-notification-list">
          {content.items.map((item) => (
            <article className="emp-notification-row" key={item.title}>
              <div className="emp-notification-copy">
                <strong>{item.title}</strong>
                <p>{item.detail}</p>
              </div>
              {item.status && (
                <span className="emp-status info">{item.status}</span>
              )}
            </article>
          ))}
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
          Send a message to the TenantOS support team and include a short
          description of what you need help with.
        </p>
        <a
          className="emp-outline-btn"
          href="mailto:support@tenantos.io?subject=TenantOS%20employee%20support"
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
