
import {
  createContext,
  useContext,
  useCallback,
  useEffect,
  useState,
  type ReactNode,
} from "react";

import { supabase } from "@/lib/supabase";
import { isSuperAdminUserId } from "@/lib/super-admin";
import { useAuth } from "@/lib/auth-context";
import { findEmployeeAccount } from "@/lib/employee-account";
import {
  isActiveEmployeeAccount,
  mapMembershipRole,
  selectActiveMembership,
  type OrganizationMembership,
} from "@/lib/organization-membership";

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
  authUserId?: string | null;
  organizationId?: string;
  firstName: string;
  lastName: string;
  avatarPath?: string | null;
  email: string;
  phone: string;
  photoPath?: string | null;
  photoUrl?: string | null;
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
  slug: string;
  industry: string;
  owner: string;
  email: string;
  plan: "Starter" | "Growth" | "Enterprise";
  status: "Active" | "Trial" | "Past Due" | "Suspended";
  members: number;
  mrr: number;
  teamSize: string;
  phone: string;
  website: string;
  country: string;
  timezone: string;
  address: string;
  taxId: string;
};

type Ctx = {
  role: Role;
  setRole: (role: Role) => void;

  employees: Employee[];
  orgs: Org[];
  activeOrganizationId: string | null;

  loading: boolean;
  error: string | null;

  addEmployee: (
    employee: Omit<Employee, "id" | "joined" | "org">
  ) => Promise<Employee>;

  updateEmployee: (
    id: string,
    patch: Partial<Employee>
  ) => Promise<void>;

  removeEmployee: (id: string) => Promise<void>;

  refresh: () => Promise<void>;
};

const TenantCtx = createContext<Ctx | null>(null);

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
    authUserId: row.auth_user_id || row.user_id || null,
    organizationId: row.organization_id,
    firstName: row.first_name,
    lastName: row.last_name,
    avatarPath: row.avatar_path || null,
    email: row.email,
    phone: row.phone || "",
    photoPath: row.photo_url || null,
    photoUrl:
      typeof row.photo_url === "string" &&
      /^(https?:|data:|\/)/i.test(row.photo_url.trim())
        ? row.photo_url.trim()
        : null,
    department: row.department || "",
    title: row.title || "",
    role: mapMembershipRole(row.role),
    status: mapStatus(row.status),
    org: organizationName,
    joined: row.joined || "",
  };
}

function mapOrganization(
  row: any,
  memberCount: number,
  metadataFallback?: Record<string, unknown> | null
): Org {
  const fallback =
    metadataFallback &&
    metadataFallback["organization_id"] === row.id
      ? metadataFallback
      : null;

  const pick = (rowVal: unknown, fallbackKey: string): string => {
    if (typeof rowVal === "string" && rowVal.trim()) return rowVal;
    const fb = fallback?.[fallbackKey];
    return typeof fb === "string" ? fb : "";
  };

  return {
    id: row.id,
    name: row.name,
    slug: row.slug || "",
    industry: row.industry || "",
    owner: row.owner || "",
    email: row.email,
    plan: row.plan,
    status: row.status,
    members: memberCount,
    mrr: Number(row.mrr || 0),
    teamSize: pick(row.team_size, "team_size"),
    phone: pick(row.phone, "phone"),
    website: pick(row.website, "website"),
    country: pick(row.country, "country"),
    timezone: pick(row.timezone, "timezone"),
    address: pick(row.address, "address"),
    taxId: pick(row.tax_id, "tax_id"),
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

      const activeMemberships: OrganizationMembership[] = memberships ?? [];

      const organizationIds = [
        ...new Set(
          activeMemberships
            .filter(
              (membership) =>
                (membership.status || "").toLowerCase() === "active",
            )
            .map((membership) => membership.organization_id)
        ),
      ];

      const superAdmin = await isSuperAdminUserId(user.id);

      if (organizationIds.length === 0) {
        if (!superAdmin && (memberships ?? []).length === 0) {
          const employeeAccount = await findEmployeeAccount(user.id, user.email);
          if (isActiveEmployeeAccount(employeeAccount)) {
            const { data: employeeOrganization, error: employeeOrganizationError } =
              await supabase
                .from("organizations")
                .select("*")
                .eq("id", employeeAccount.organization_id)
                .maybeSingle();

            if (employeeOrganizationError) throw employeeOrganizationError;
            if (!employeeOrganization) {
              throw new Error(
                "The organization linked to this employee account could not be found.",
              );
            }

            setEmployees([
              mapEmployee(employeeAccount, employeeOrganization.name || ""),
            ]);
            setOrgs([mapOrganization(employeeOrganization, 1)]);
            setRole("Employee");
            setActiveOrganizationId(employeeAccount.organization_id);
            return;
          }
        }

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
      const selectedMembership = selectActiveMembership(
        activeMemberships,
        getPreferredOrganizationId(),
      );

      // Keep the loaded role aligned with the membership selected at login.
      const selectedOrganization =
        organizations.find(
          (organization) =>
            organization.id === selectedMembership?.organization_id,
        ) ?? organizations[0];

      if (!selectedOrganization) {
        setEmployees([]);
        setOrgs([]);
        setRole(superAdmin ? "Super Admin" : "Employee");
        setActiveOrganizationId(null);
        return;
      }

      const selectedOrganizationMembership = activeMemberships.find(
        (membership) =>
          membership.organization_id === selectedOrganization.id,
      );
      setActiveOrganizationId(selectedOrganization.id);
      setRole(
        superAdmin
          ? "Super Admin"
          : getPreferredLoginRole() ??
              mapMembershipRole(selectedOrganizationMembership?.role),
      );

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

      const employeeList = await Promise.all(
        (employeeRows || []).map(async (employee) => {
          const mappedEmployee = mapEmployee(
            employee,
            organizationNames.get(employee.organization_id) || ""
          );
          if (!mappedEmployee.photoPath || mappedEmployee.photoUrl) {
            return mappedEmployee;
          }

          const { data: photo, error: photoError } = await supabase.storage
            .from("employee-photos")
            .createSignedUrl(mappedEmployee.photoPath, 60 * 60 * 24);
          if (photoError || !photo?.signedUrl) {
            console.warn("Unable to load employee photo:", photoError?.message);
            return mappedEmployee;
          }

          return { ...mappedEmployee, photoUrl: photo.signedUrl };
        })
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

      const rawMetaOrgDetails = user.user_metadata?.["organization_details"];
      const metaOrgDetails =
        rawMetaOrgDetails &&
        typeof rawMetaOrgDetails === "object" &&
        !Array.isArray(rawMetaOrgDetails)
          ? (rawMetaOrgDetails as Record<string, unknown>)
          : null;

      setOrgs(
        organizations.map((organization) =>
          mapOrganization(
            organization,
            counts.get(organization.id) || 0,
            metaOrgDetails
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

    const { data, error } = await supabase
      .from("employees")
      .insert({
        organization_id: activeOrganizationId,
        auth_user_id: null,
        first_name: employee.firstName,
        last_name: employee.lastName,
        avatar_path: employee.avatarPath || null,
        email: employee.email,
        phone: employee.phone || null,
        photo_url: employee.photoPath || null,
        department: employee.department || null,
        title: employee.title || null,
        role: employee.role,
        status: employee.status,
        joined: new Date().toISOString().slice(0, 10),
      })
      .select("*")
      .single();

    if (error) throw error;

    await refresh();
    return mapEmployee(data, orgs.find((organization) => organization.id === activeOrganizationId)?.name || "");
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

    if (patch.avatarPath !== undefined)
      updates["avatar_path"] = patch.avatarPath || null;

    if (patch.email !== undefined)
      updates["email"] = patch.email;

    if (patch.phone !== undefined)
      updates["phone"] = patch.phone || null;

    if (patch.photoPath !== undefined)
      updates["photo_url"] = patch.photoPath || null;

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
    activeOrganizationId,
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

const PREFERRED_ORGANIZATION_ID_KEY = "tenantos.preferred-organization-id";
const PREFERRED_LOGIN_ROLE_KEY = "tenantos.preferred-login-role";

export function rememberPreferredOrganizationId(
  organizationId: string | null,
) {
  if (typeof window === "undefined") return;

  if (organizationId) {
    window.sessionStorage.setItem(
      PREFERRED_ORGANIZATION_ID_KEY,
      organizationId,
    );
  } else {
    window.sessionStorage.removeItem(PREFERRED_ORGANIZATION_ID_KEY);
  }
}

export function rememberPreferredLoginRole(role: "Employee" | null) {
  if (typeof window === "undefined") return;

  if (role) {
    window.sessionStorage.setItem(PREFERRED_LOGIN_ROLE_KEY, role);
  } else {
    window.sessionStorage.removeItem(PREFERRED_LOGIN_ROLE_KEY);
  }
}

function getPreferredOrganizationId() {
  if (typeof window === "undefined") return null;
  return window.sessionStorage.getItem(PREFERRED_ORGANIZATION_ID_KEY);
}

function getPreferredLoginRole(): "Employee" | null {
  if (typeof window === "undefined") return null;
  return window.sessionStorage.getItem(PREFERRED_LOGIN_ROLE_KEY) === "Employee"
    ? "Employee"
    : null;
}

export const canManage = (role: Role) =>
  role === "Super Admin" || role === "Organization Admin";
