
import {
  createContext,
  useContext,
  useCallback,
  useEffect,
  useState,
  type ReactNode,
} from "react";

import { supabase } from "@/lib/supabase";
import { isSuperAdminEmail } from "@/lib/super-admin";
import { useAuth } from "@/lib/auth-context";

export type Role =
  | "Super Admin"
  | "Organization Admin"
  | "Employee";

export const ROLES: { name: Role; desc: string }[] = [
  { name: "Super Admin", desc: "Manage the overall platform" },
  { name: "Organization Admin", desc: "Manage their organization" },
  { name: "Employee", desc: "Access permitted organization features" },
];

export type Status = "Active" | "Invited" | "Suspended";

export type Employee = {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  department: string;
  title: string;
  role: Role;
  status: Status;
  org: string;
  joined: string;
};

export type Org = {
  id: string;
  name: string;
  industry: string;
  owner: string;
  email: string;
  plan: "Starter" | "Growth" | "Enterprise";
  status: "Active" | "Trial" | "Past Due" | "Suspended";
  members: number;
  mrr: number;
};

type Ctx = {
  role: Role;
  setRole: (role: Role) => void;

  employees: Employee[];
  orgs: Org[];

  loading: boolean;
  error: string | null;

  addEmployee: (
    employee: Omit<Employee, "id" | "joined" | "org">
  ) => Promise<void>;

  updateEmployee: (
    id: string,
    patch: Partial<Employee>
  ) => Promise<void>;

  removeEmployee: (id: string) => Promise<void>;

  refresh: () => Promise<void>;
};

const TenantCtx = createContext<Ctx | null>(null);

function mapRole(value: string | null | undefined): Role {
  const role = (value || "").toLowerCase();

  if (role === "owner" || role === "admin" ||
      role === "organization admin") {
    return "Organization Admin";
  }

  if (role === "super admin") {
    return "Super Admin";
  }

  return "Employee";
}

function mapStatus(value: string | null | undefined): Status {
  const status = (value || "active").toLowerCase();

  if (status === "invited") return "Invited";
  if (status === "suspended") return "Suspended";

  return "Active";
}

function mapEmployee(
  row: any,
  organizationName: string
): Employee {
  return {
    id: row.id,
    firstName: row.first_name,
    lastName: row.last_name,
    email: row.email,
    phone: row.phone || "",
    department: row.department || "",
    title: row.title || "",
    role: mapRole(row.role),
    status: mapStatus(row.status),
    org: organizationName,
    joined: row.joined || "",
  };
}

function mapOrganization(
  row: any,
  memberCount: number
): Org {
  return {
    id: row.id,
    name: row.name,
    industry: row.industry || "",
    owner: row.owner || "",
    email: row.email,
    plan: row.plan,
    status: row.status,
    members: memberCount,
    mrr: Number(row.mrr || 0),
  };
}

export function TenantProvider({
  children,
}: {
  children: ReactNode;
}) {
  const { user, loading: authLoading } = useAuth();

  const [role, setRole] = useState<Role>("Employee");
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [orgs, setOrgs] = useState<Org[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [activeOrganizationId, setActiveOrganizationId] =
    useState<string | null>(null);

  const refresh = useCallback(async () => {
    if (authLoading) return;

    if (!user) {
      setEmployees([]);
      setOrgs([]);
      setRole("Employee");
      setActiveOrganizationId(null);
      setLoading(false);
      setError(null);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      // 1. Find the logged-in user's memberships.
      const { data: memberships, error: membershipError } =
        await supabase
          .from("organization_members")
          .select("organization_id, role, status")
          .eq("user_id", user.id);

      if (membershipError) throw membershipError;

      const activeMemberships = (memberships || []).filter(
        (membership) =>
          (membership.status || "").toLowerCase() === "active"
      );

      const organizationIds = [
        ...new Set(
          activeMemberships.map(
            (membership) => membership.organization_id
          )
        ),
      ];

      const superAdmin = isSuperAdminEmail(user.email);

      if (organizationIds.length === 0) {
        setEmployees([]);
        setOrgs([]);
        setRole(superAdmin ? "Super Admin" : "Employee");
        setActiveOrganizationId(null);
        return;
      }

      // 2. Load the user's organizations.
      const { data: organizationRows, error: organizationError } =
        await supabase
          .from("organizations")
          .select("*")
          .in("id", organizationIds);

      if (organizationError) throw organizationError;

      const organizations = organizationRows || [];

      // 3. Select the first available organization.
      const selectedOrganization = organizations[0];

      if (!selectedOrganization) {
        setEmployees([]);
        setOrgs([]);
        setRole(superAdmin ? "Super Admin" : "Employee");
        setActiveOrganizationId(null);
        return;
      }

      const selectedMembership = activeMemberships.find(
        (membership) =>
          membership.organization_id === selectedOrganization.id
      );

      setActiveOrganizationId(selectedOrganization.id);
      setRole(superAdmin ? "Super Admin" : mapRole(selectedMembership?.role));

      // 4. Load employees belonging to accessible organizations.
      const { data: employeeRows, error: employeeError } =
        await supabase
          .from("employees")
          .select("*")
          .in("organization_id", organizationIds);

      if (employeeError) throw employeeError;

      const organizationNames = new Map(
        organizations.map((organization) => [
          organization.id,
          organization.name,
        ])
      );

      const employeeList = (employeeRows || []).map((employee) =>
        mapEmployee(
          employee,
          organizationNames.get(employee.organization_id) || ""
        )
      );

      setEmployees(employeeList);

      // 5. Load membership counts for each organization.
      const { data: allMemberships, error: countError } =
        await supabase
          .from("organization_members")
          .select("organization_id")
          .in("organization_id", organizationIds);

      if (countError) throw countError;

      const counts = new Map<string, number>();

      (allMemberships || []).forEach((membership) => {
        counts.set(
          membership.organization_id,
          (counts.get(membership.organization_id) || 0) + 1
        );
      });

      setOrgs(
        organizations.map((organization) =>
          mapOrganization(
            organization,
            counts.get(organization.id) || 0
          )
        )
      );
    } catch (err) {
      console.error("Tenant data loading failed:", err);

      setError(
        err instanceof Error
          ? err.message
          : "Unable to load organization data."
      );

      setEmployees([]);
      setOrgs([]);
    } finally {
      setLoading(false);
    }
  }, [user, authLoading]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  // Add an employee to the active organization.
  const addEmployee = async (
    employee: Omit<Employee, "id" | "joined" | "org">
  ) => {
    if (!user) throw new Error("Please log in first.");

    if (!activeOrganizationId) {
      throw new Error("You do not belong to an active organization.");
    }

    const { error } = await supabase
      .from("employees")
      .insert({
        organization_id: activeOrganizationId,
        auth_user_id: null,
        first_name: employee.firstName,
        last_name: employee.lastName,
        email: employee.email,
        phone: employee.phone || null,
        department: employee.department || null,
        title: employee.title || null,
        role: employee.role,
        status: employee.status,
        joined: new Date().toISOString().slice(0, 10),
      });

    if (error) throw error;

    await refresh();
  };

  // Update an existing employee.
  const updateEmployee = async (
    id: string,
    patch: Partial<Employee>
  ) => {
    const updates: Record<string, unknown> = {};

    if (patch.firstName !== undefined)
      updates["first_name"] = patch.firstName;

    if (patch.lastName !== undefined)
      updates["last_name"] = patch.lastName;

    if (patch.email !== undefined)
      updates["email"] = patch.email;

    if (patch.phone !== undefined)
      updates["phone"] = patch.phone || null;

    if (patch.department !== undefined)
      updates["department"] = patch.department || null;

    if (patch.title !== undefined)
      updates["title"] = patch.title || null;

    if (patch.role !== undefined)
      updates["role"] = patch.role;

    if (patch.status !== undefined)
      updates["status"] = patch.status;

    if (patch.joined !== undefined)
      updates["joined"] = patch.joined || null;

    if (Object.keys(updates).length === 0) return;

    const { error } = await supabase
      .from("employees")
      .update(updates)
      .eq("id", id);

    if (error) throw error;

    await refresh();
  };

  // Delete an employee.
  const removeEmployee = async (id: string) => {
    const { error } = await supabase
      .from("employees")
      .delete()
      .eq("id", id);

    if (error) throw error;

    await refresh();
  };

  const value: Ctx = {
    role,
    setRole,
    employees,
    orgs,
    loading,
    error,
    addEmployee,
    updateEmployee,
    removeEmployee,
    refresh,
  };

  return (
    <TenantCtx.Provider value={value}>
      {children}
    </TenantCtx.Provider>
  );
}

export function useTenant() {
  const context = useContext(TenantCtx);

  if (!context) {
    throw new Error("useTenant must be used inside TenantProvider");
  }

  return context;
}

export const canManage = (role: Role) =>
  role === "Super Admin" || role === "Organization Admin";
