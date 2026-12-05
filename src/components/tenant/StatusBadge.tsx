import type { ReactNode } from "react";
const styles: Record<string, string> = {
  Active: "bg-success/15 text-success",
  Trial: "bg-info/15 text-info",
  Invited: "bg-info/15 text-info",
  "Past Due": "bg-warning/15 text-warning",
  Suspended: "bg-destructive/10 text-destructive",
};
export function StatusBadge({ status }: { status: string }) {
  return <span className={`inline-flex rounded-full px-3 py-1 text-xs font-medium ${styles[status] ?? "bg-muted"}`}>{status}</span>;
}
export function PageHeader({ title, sub, children }: { title: string; sub: string; children?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div><h1 className="text-3xl font-semibold tracking-tight">{title}</h1><p className="mt-1 text-sm text-muted-foreground">{sub}</p></div>
      {children}
    </div>
  );
}
