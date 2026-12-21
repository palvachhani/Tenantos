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
}: EmployeeStatCardProps) {
  return (
    <article className="emp-stat-card">
      <div className="emp-stat-top">
        <span>{label}</span>
      </div>
      <h2>{value}</h2>
      <small>{helper}</small>
    </article>
  );
}
