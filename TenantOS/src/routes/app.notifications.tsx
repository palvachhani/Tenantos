import { createFileRoute } from "@tanstack/react-router";
import { OrganizationSection } from "@/pages/organization/OrganizationSection";

export const Route = createFileRoute("/app/notifications")({ component: Notifications });

function Notifications() {
  const items = [["Leave request received","Arjun Mehta requested annual leave for Dec 12–14.","10 min ago"],["Payroll review required","December payroll is ready for final review.","1 hour ago"],["New candidate applied","A candidate applied for Senior React Developer.","3 hours ago"],["Attendance alert","Six employees arrived after 9:15 AM.","Today"]];
  return <OrganizationSection title="Notifications" description="Stay updated with organization activity." action="Notification settings">
    <div className="overflow-hidden rounded-xl border bg-card">{items.map(([title,body,time],i) => <div key={title} className={`flex gap-4 p-5 ${i ? "border-t" : ""}`}><span className="mt-1 h-2.5 w-2.5 shrink-0 rounded-full bg-primary" /><div className="flex-1"><p className="font-medium">{title}</p><p className="mt-1 text-sm text-muted-foreground">{body}</p></div><span className="shrink-0 text-xs text-muted-foreground">{time}</span></div>)}</div>
  </OrganizationSection>;
}
