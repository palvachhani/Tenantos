import { Link } from "@tanstack/react-router";
import { ArrowLeft, Plus } from "lucide-react";
import type { ReactNode } from "react";

type SectionProps = {
  title: string;
  description: string;
  action?: string;
  onAction?: () => void;
  children: ReactNode;
};

export function OrganizationSection({
  title,
  description,
  action = "Add new",
  onAction,
  children,
}: SectionProps) {
  return (
    <div>
      <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <Link
            to="/app"
            className="mb-2 flex items-center gap-1 text-xs font-medium text-muted-foreground hover:text-primary"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to dashboard
          </Link>
          <h1 className="text-3xl font-semibold tracking-tight">{title}</h1>
          <p className="mt-1 text-sm text-muted-foreground">{description}</p>
        </div>
        <button
          type="button"
          onClick={onAction}
          className="flex cursor-pointer items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground shadow-sm transition hover:bg-primary/90"
        >
          {!["refresh", "save changes"].includes(action.toLowerCase()) && (
            <Plus className="h-4 w-4" />
          )}{" "}
          {action}
        </button>
      </header>
      {children}
    </div>
  );
}
