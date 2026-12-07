import { Info } from "lucide-react";

export function EmployeeDemoNotice() {
  return (
    <div className="emp-demo-note" role="note">
      <Info size={16} aria-hidden="true" />
      <span>
        Sample workspace data. Updates on this page are for demonstration and
        aren’t saved to company records.
      </span>
    </div>
  );
}
