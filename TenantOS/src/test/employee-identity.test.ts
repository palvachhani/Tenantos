import { describe, expect, it } from "vitest";
import { findEmployeeForAccount } from "@/lib/employee-identity";

const employees = [
  {
    id: "employee-1",
    authUserId: null,
    organizationId: "fellow-tech",
    email: "  employee@fellowtechnology.com ",
  },
  {
    id: "employee-2",
    authUserId: "user-2",
    organizationId: "another-org",
    email: "other@another-org.com",
  },
];

describe("findEmployeeForAccount", () => {
  it("matches the account email ignoring surrounding whitespace and case", () => {
    expect(
      findEmployeeForAccount(employees, "user-1", "Employee@FellowTechnology.com", "fellow-tech")
        ?.id,
    ).toBe("employee-1");
  });

  it("never matches an employee from another organization", () => {
    expect(
      findEmployeeForAccount(employees, "user-2", "other@another-org.com", "fellow-tech")?.id,
    ).toBeUndefined();
  });

  it("returns no match without an active organization", () => {
    expect(
      findEmployeeForAccount(employees, "user-1", "employee@fellowtechnology.com", null),
    ).toBeNull();
  });
});
