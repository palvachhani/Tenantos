import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import type { Employee } from "@/lib/tenant-store";

type EmployeeProfileProps = {
  employee: Employee | null;
  onSave: (patch: Partial<Employee>) => Promise<void>;
};

export function EmployeeProfile({ employee, onSave }: EmployeeProfileProps) {
  const [saving, setSaving] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!employee) return;

    const formData = new FormData(event.currentTarget);
    const patch = {
      firstName: String(formData.get("firstName") || "").trim(),
      lastName: String(formData.get("lastName") || "").trim(),
      phone: String(formData.get("phone") || "").trim(),
    };

    setSaving(true);
    try {
      await onSave(patch);
      toast.success("Profile updated");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not update your profile");
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="emp-card">
      <h2>Personal information</h2>
      <p>Keep your contact details up to date.</p>
      {!employee ? (
        <div className="emp-empty-state">
          <strong>No employee profile found</strong>
          <p>Your signed-in account does not match an employee record.</p>
        </div>
      ) : (
        <form onSubmit={handleSubmit}>
          <div className="emp-form-grid">
            <label>
              First name
              <input name="firstName" defaultValue={employee.firstName} required />
            </label>
            <label>
              Last name
              <input name="lastName" defaultValue={employee.lastName} required />
            </label>
            <label>
              Work email
              <input value={employee.email} readOnly />
            </label>
            <label>
              Phone
              <input name="phone" type="tel" defaultValue={employee.phone} />
            </label>
            <label>
              Department
              <input value={employee.department || "Not set"} readOnly />
            </label>
            <label>
              Job title
              <input value={employee.title || "Not set"} readOnly />
            </label>
          </div>
          <button className="emp-primary-btn" type="submit" disabled={saving}>
            {saving ? "Saving…" : "Save changes"}
          </button>
        </form>
      )}
    </section>
  );
}
