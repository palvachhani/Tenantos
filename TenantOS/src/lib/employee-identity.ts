import { mapMembershipRole } from "@/lib/organization-membership";
import type { Employee, Status } from "@/lib/tenant-store";

type EmployeeAccountLink = {
  authUserId?: string | null;
  organizationId?: string;
  email: string | null;
};

type EmployeeDatabaseRow = {
  id: string;
  auth_user_id?: string | null;
  user_id?: string | null;
  organization_id?: string;
  first_name?: string | null;
  last_name?: string | null;
  email?: string | null;
  phone?: string | null;
  department?: string | null;
  title?: string | null;
  role?: string | null;
  status?: string | null;
  joined?: string | null;
};

function normalizeEmail(email: string | null | undefined) {
  return email?.trim().toLowerCase() ?? "";
}

function mapEmployeeStatus(value: string | null | undefined): Status {
  const status = (value || "active").toLowerCase();

  if (status === "invited") return "Invited";
  if (status === "suspended") return "Suspended";

  return "Active";
}

export function mapEmployeeRecord(row: EmployeeDatabaseRow, organizationName: string): Employee {
  return {
    id: row.id,
    authUserId: row.auth_user_id || row.user_id || null,
    organizationId: row.organization_id,
    firstName: row.first_name || "",
    lastName: row.last_name || "",
    email: row.email || "",
    phone: row.phone || "",
    department: row.department || "",
    title: row.title || "",
    role: mapMembershipRole(row.role),
    status: mapEmployeeStatus(row.status),
    org: organizationName,
    joined: row.joined || "",
  };
}

export function findEmployeeForAccount<T extends EmployeeAccountLink>(
  employees: readonly T[],
  userId: string | null | undefined,
  email: string | null | undefined,
  organizationId: string | null,
): T | null {
  if (!organizationId) return null;

  const organizationEmployees = employees.filter(
    (employee) => employee.organizationId === organizationId,
  );
  const byUserId = userId
    ? organizationEmployees.find((employee) => employee.authUserId === userId)
    : undefined;

  if (byUserId) return byUserId;

  const normalizedEmail = normalizeEmail(email);
  if (!normalizedEmail) return null;

  return (
    organizationEmployees.find((employee) => normalizeEmail(employee.email) === normalizedEmail) ??
    null
  );
}
