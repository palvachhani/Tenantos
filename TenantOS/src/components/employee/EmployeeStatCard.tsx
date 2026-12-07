import type { LucideIcon } from "lucide-react";

type EmployeeStatCardProps = {
  label: string;
  value: string;
  helper: string;
  icon: LucideIcon;
};

export function EmployeeStatCard({
  label,
  value,
  helper,
  icon: Icon,
}: EmployeeStatCardProps) {
  return (
    <article className="emp-stat-card">
      <div className="emp-stat-top">
        <span>{label}</span>
        <Icon className="emp-stat-icon" size={18} aria-hidden="true" />
      </div>
      <h2>{value}</h2>
      <small>{helper}</small>
    </article>
  );
}
