type EmployeeAudienceProfile = {
  department?: string | null;
  organization_id?: string | null;
  role?: string | null;
  title?: string | null;
} | null;

export type AnnouncementAudienceType = "all" | "managers" | "department" | "project";

export function formatAnnouncementAudience(audience: string | null | undefined) {
  if (!audience) return "All";
  if (audience.startsWith("All Employees:")) return "All Employees";
  if (audience.startsWith("Managers:")) return "Managers";
  if (audience.startsWith("Department:")) {
    const parts = audience.split(":");
    return `Department · ${parts[parts.length - 1]}`;
  }
  if (audience.startsWith("Project:")) return "Project";
  return audience;
}

export function buildAnnouncementAudienceValue(
  type: AnnouncementAudienceType,
  organizationId: string,
  target = "",
) {
  if (type === "all") return `All Employees:${organizationId}`;
  if (type === "managers") return `Managers:${organizationId}`;
  if (type === "department") {
    return `Department:${organizationId}:${target.trim().toLowerCase()}`;
  }
  return `Project:${organizationId}:${target}`;
}

export function getEmployeeAnnouncementAudiences(
  employee: EmployeeAudienceProfile,
  projectIds: readonly (string | null | undefined)[],
) {
  const audiences = new Set(["All Employees", "All"]);

  if (employee) {
    const organizationId = employee.organization_id?.trim();
    if (organizationId) audiences.add(`All Employees:${organizationId}`);

    const role = employee.role?.toLowerCase() ?? "";
    const title = employee.title?.toLowerCase() ?? "";
    if (role.includes("admin") || role.includes("manager") || title.includes("manager")) {
      audiences.add("Managers");
      audiences.add("Organization Admins");
      if (organizationId) audiences.add(`Managers:${organizationId}`);
    }

    const department = employee.department?.trim().toLowerCase();
    if (department) {
      audiences.add(
        organizationId ? `Department:${organizationId}:${department}` : `Department:${department}`,
      );
    }

    for (const projectId of projectIds) {
      if (projectId) {
        audiences.add(
          organizationId ? `Project:${organizationId}:${projectId}` : `Project:${projectId}`,
        );
      }
    }
  }

  return [...audiences];
}
