import { useState } from "react";
import { EmployeeHeader } from "@/components/employee/EmployeeHeader";
import { EmployeeSidebar, type EmployeePageKey } from "@/components/employee/EmployeeSidebar";
import { EmployeeAttendance } from "@/pages/employee/EmployeeAttendance";
import { EmployeeDashboard } from "@/pages/employee/EmployeeDashboard";
import { EmployeeDocuments } from "@/pages/employee/EmployeeDocuments";
import { EmployeeLeave } from "@/pages/employee/EmployeeLeave";
import { EmployeeNotifications } from "@/pages/employee/EmployeeNotifications";
import { EmployeeProfile } from "@/pages/employee/EmployeeProfile";
import { EmployeeSalary } from "@/pages/employee/EmployeeSalary";
import { EmployeeTasks } from "@/pages/employee/EmployeeTasks";
import {
  EmployeeResourcePage,
  type EmployeeResourcePageKey,
} from "@/pages/employee/EmployeeResourcePages";
import { useAuth } from "@/lib/auth-context";
import { useTenant } from "@/lib/tenant-store";
import "@/styles/employee/employee.css";

export function EmployeeWorkspace() {
  const { user } = useAuth();
  const { employees, activeOrganizationId, loading, error, updateEmployee } = useTenant();
  const [activePage, setActivePage] = useState<EmployeePageKey>("dashboard");
  const [taskRefreshKey, setTaskRefreshKey] = useState(0);
  const refreshTasks = () => setTaskRefreshKey((current) => current + 1);
  const employee =
    employees.find(
      (item) => item.authUserId === user?.id && item.organizationId === activeOrganizationId,
    ) ??
    employees.find(
      (item) =>
        item.email.toLowerCase() === user?.email?.toLowerCase() &&
        item.organizationId === activeOrganizationId,
    ) ??
    null;
  const name = employee
    ? `${employee.firstName} ${employee.lastName}`.trim()
    : String(
        user?.user_metadata?.full_name ||
          user?.user_metadata?.first_name ||
          user?.email ||
          "Employee",
      );

  if (loading) {
    return (
      <div className="emp-loading" role="status">
        Loading your employee workspace…
      </div>
    );
  }

  if (error) {
    return (
      <div className="emp-loading" role="alert">
        Could not load your employee workspace: {error}
      </div>
    );
  }

  return (
    <div className="emp-workspace">
      <EmployeeSidebar
        activePage={activePage}
        onNavigate={setActivePage}
        name={name}
        email={employee?.email || user?.email || ""}
      />
      <div className="emp-main">
        <EmployeeHeader activePage={activePage} name={name} onNavigate={setActivePage} />
        <main className="emp-content">
          <div className="emp-page-view" hidden={activePage !== "dashboard"}>
            <EmployeeDashboard
              employee={employee}
              onNavigate={setActivePage}
              onTaskUpdated={refreshTasks}
              taskRefreshKey={taskRefreshKey}
            />
          </div>
          <div className="emp-page-view" hidden={activePage !== "profile"}>
            <EmployeeProfile
              employee={employee}
              onSave={(patch) =>
                employee ? updateEmployee(employee.id, patch) : Promise.resolve()
              }
            />
          </div>
          <div className="emp-page-view" hidden={activePage !== "attendance"}>
            <EmployeeAttendance
              employeeId={employee?.id ?? null}
              organizationId={activeOrganizationId}
            />
          </div>
          <div className="emp-page-view" hidden={activePage !== "tasks"}>
            <EmployeeTasks
              employee={employee}
              onTaskUpdated={refreshTasks}
              taskRefreshKey={taskRefreshKey}
            />
          </div>
          {(["projects", "team", "announcements", "calendar", "support", "settings"] as const).map(
            (page: EmployeeResourcePageKey) => (
              <div className="emp-page-view" hidden={activePage !== page} key={page}>
                <EmployeeResourcePage page={page} />
              </div>
            ),
          )}
          <div className="emp-page-view" hidden={activePage !== "leave"}>
            <EmployeeLeave
              employeeId={employee?.id ?? null}
              organizationId={activeOrganizationId}
            />
          </div>
          <div className="emp-page-view" hidden={activePage !== "salary"}>
            <EmployeeSalary />
          </div>
          <div className="emp-page-view" hidden={activePage !== "documents"}>
            <EmployeeDocuments />
          </div>
          <div className="emp-page-view" hidden={activePage !== "notifications"}>
            <EmployeeNotifications />
          </div>
        </main>
      </div>
    </div>
  );
}
