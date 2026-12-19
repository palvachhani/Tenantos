import { describe, expect, it } from "vitest";
import {
  buildAnnouncementAudienceValue,
  formatAnnouncementAudience,
  getEmployeeAnnouncementAudiences,
} from "@/lib/announcement-audience";

describe("employee announcement audiences", () => {
  it("includes only all-employee, matching department, and assigned project audiences", () => {
    expect(
      getEmployeeAnnouncementAudiences(
        {
          department: "  Engineering ",
          organization_id: "org-1",
          role: "Employee",
          title: "Developer",
        },
        ["project-1", null],
      ),
    ).toEqual([
      "All Employees",
      "All",
      "All Employees:org-1",
      "Department:org-1:engineering",
      "Project:org-1:project-1",
    ]);
  });

  it("includes manager announcements for manager roles and titles", () => {
    expect(
      getEmployeeAnnouncementAudiences(
        {
          department: "People",
          organization_id: "org-1",
          role: "Employee",
          title: "People Manager",
        },
        [],
      ),
    ).toContain("Managers");
    expect(
      getEmployeeAnnouncementAudiences(
        { organization_id: "org-1", role: "Organization Admin" },
        [],
      ),
    ).toContain("Managers:org-1");
  });

  it("does not include department or project targets for employees without those assignments", () => {
    expect(getEmployeeAnnouncementAudiences({ role: "Employee", title: "Developer" }, [])).toEqual([
      "All Employees",
      "All",
    ]);
  });

  it("encodes each audience with the active organization", () => {
    expect(buildAnnouncementAudienceValue("project", "org-1", "project-1")).toBe(
      "Project:org-1:project-1",
    );
    expect(buildAnnouncementAudienceValue("department", "org-1", "People")).toBe(
      "Department:org-1:people",
    );
    expect(buildAnnouncementAudienceValue("all", "org-1")).toBe("All Employees:org-1");
  });

  it("formats targeted audiences without exposing organization and project IDs", () => {
    expect(formatAnnouncementAudience("Department:org-1:people")).toBe("Department · people");
    expect(formatAnnouncementAudience("Project:org-1:project-1")).toBe("Project");
    expect(formatAnnouncementAudience("Managers:org-1")).toBe("Managers");
  });
});
