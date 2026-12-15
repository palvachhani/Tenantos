export type OrganizationMembership = {
  organization_id: string;
  role: string | null;
  status: string | null;
};

export type MembershipRole =
  | "Super Admin"
  | "Organization Admin"
  | "Employee";

export function isActiveEmployeeAccount(
  account: OrganizationMembership | null | undefined,
): account is OrganizationMembership {
  return (
    Boolean(account?.organization_id) &&
    (account?.status || "").trim().toLowerCase() === "active" &&
    (account?.role || "").trim().toLowerCase() === "employee"
  );
}

export function mapMembershipRole(
  value: string | null | undefined,
): MembershipRole {
  const role = (value || "").toLowerCase();

  if (role === "owner" || role === "admin" || role === "organization admin") {
    return "Organization Admin";
  }

  if (role === "super admin") return "Super Admin";

  return "Employee";
}

export function selectActiveMembership<T extends OrganizationMembership>(
  memberships: readonly T[],
  preferredOrganizationId?: string | null,
): T | undefined {
  const activeMemberships = memberships
    .filter((membership) => (membership.status || "").toLowerCase() === "active")
    .slice()
    .sort((a, b) => a.organization_id.localeCompare(b.organization_id));

  return (
    activeMemberships.find(
      (membership) => membership.organization_id === preferredOrganizationId,
    ) ?? activeMemberships[0]
  );
}

export function selectMembershipForRole<T extends OrganizationMembership>(
  memberships: readonly T[],
  role: Exclude<MembershipRole, "Super Admin">,
): T | undefined {
  return memberships
    .filter((membership) => (membership.status || "").toLowerCase() === "active")
    .slice()
    .sort((a, b) => a.organization_id.localeCompare(b.organization_id))
    .find((membership) => mapMembershipRole(membership.role) === role);
}

export function selectMembershipForLogin<T extends OrganizationMembership>(
  memberships: readonly T[],
  role: Exclude<MembershipRole, "Super Admin">,
): T | undefined {
  return (
    selectMembershipForRole(memberships, role) ??
    (role === "Employee" ? selectActiveMembership(memberships) : undefined)
  );
}
