import { describe, expect, it } from "vitest";
import {
  isActiveEmployeeAccount,
  mapMembershipRole,
  selectActiveMembership,
  selectMembershipForLogin,
  selectMembershipForRole,
  type OrganizationMembership,
} from "@/lib/organization-membership";

const adminMembership: OrganizationMembership = {
  organization_id: "org-admin",
  role: "admin",
  status: "active",
};
const employeeMembership: OrganizationMembership = {
  organization_id: "org-employee",
  role: "employee",
  status: "active",
};
const memberships: OrganizationMembership[] = [
  adminMembership,
  employeeMembership,
  { organization_id: "org-inactive", role: "employee", status: "suspended" },
];

describe("organization membership selection", () => {
  it("selects the active membership matching the chosen login role", () => {
    expect(selectMembershipForRole(memberships, "Employee")?.organization_id)
      .toBe("org-employee");
    expect(selectMembershipForRole(memberships, "Organization Admin")?.organization_id)
      .toBe("org-admin");
  });

  it("allows an admin membership to open the employee workspace when selected", () => {
    expect(selectMembershipForLogin(memberships, "Employee")?.organization_id)
      .toBe("org-employee");
    expect(
      selectMembershipForLogin([adminMembership], "Employee")?.organization_id,
    ).toBe("org-admin");
  });

  it("does not allow an employee membership to open the admin workspace", () => {
    expect(
      selectMembershipForLogin([employeeMembership], "Organization Admin"),
    ).toBeUndefined();
  });

  it("keeps the preferred organization selected when loading memberships", () => {
    expect(selectActiveMembership(memberships, "org-employee")?.organization_id)
      .toBe("org-employee");
  });

  it("maps organization role variants consistently", () => {
    expect(mapMembershipRole("OWNER")).toBe("Organization Admin");
    expect(mapMembershipRole("employee")).toBe("Employee");
  });

  it("allows only active employee profiles with an organization to use employee login", () => {
    expect(isActiveEmployeeAccount(employeeMembership)).toBe(true);
    expect(
      isActiveEmployeeAccount({
        ...employeeMembership,
        status: "suspended",
      }),
    ).toBe(false);
    expect(
      isActiveEmployeeAccount({
        ...employeeMembership,
        role: "admin",
      }),
    ).toBe(false);
    expect(
      isActiveEmployeeAccount({
        ...employeeMembership,
        organization_id: "",
      }),
    ).toBe(false);
  });
});
