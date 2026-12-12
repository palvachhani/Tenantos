import { useEffect, useState } from "react";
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
import { useTenant, type Employee } from "@/lib/tenant-store";
import { findEmployeeForAccount, mapEmployeeRecord } from "@/lib/employee-identity";
import { supabase } from "@/lib/supabase";
import "@/styles/employee/employee.css";

export function EmployeeWorkspace() {
  const { user } = useAuth();
  const { employees, orgs, activeOrganizationId, loading, error, updateEmployee } = useTenant();
  const [activePage, setActivePage] = useState<EmployeePageKey>("dashboard");
  const [taskRefreshKey, setTaskRefreshKey] = useState(0);
  const [accountEmployee, setAccountEmployee] = useState<Employee | null>(null);
  const [employeeLookupLoading, setEmployeeLookupLoading] = useState(false);
  const [employeeLookupError, setEmployeeLookupError] = useState<string | null>(null);
  const refreshTasks = () => setTaskRefreshKey((current) => current + 1);

  useEffect(() => {
    if (loading) return;
    if (!user?.id) {
      setAccountEmployee(null);
      setEmployeeLookupLoading(false);
      return;
    }

    let active = true;
    const loadAccountEmployee = async () => {
      setEmployeeLookupLoading(true);
      setEmployeeLookupError(null);

      try {
        const { data: linkedEmployees, error: linkedEmployeesError } = await supabase
          .from("employees")
          .select("*")
          .or(`auth_user_id.eq.${user.id},user_id.eq.${user.id}`)
          .limit(20);

        if (linkedEmployeesError) throw linkedEmployeesError;

        let matchedRow = (linkedEmployees ?? []).find(
          (row) => row.organization_id === activeOrganizationId,
        );

        if (!matchedRow && linkedEmployees?.length === 1) {
          matchedRow = linkedEmployees[0];
        }

        if (!matchedRow && (linkedEmployees ?? []).length === 0 && user.email?.trim()) {
          const escapedEmail = user.email.trim().replace(/[\\%_]/g, "\\$&");
          const { data: emailMatches, error: emailMatchesError } = await supabase
            .from("employees")
            .select("*")
            .ilike("email", `%${escapedEmail}%`)
            .limit(20);

          if (emailMatchesError) throw emailMatchesError;

          const exactEmailMatches = (emailMatches ?? []).filter(
            (row) => row.email?.trim().toLowerCase() === user.email?.trim().toLowerCase(),
          );
          matchedRow = exactEmailMatches.find(
            (row) => row.organization_id === activeOrganizationId,
          );
          if (!matchedRow && exactEmailMatches.length === 1) {
            matchedRow = exactEmailMatches[0];
          }
        }

        if (active) {
          const organizationName =
            orgs.find((organization) => organization.id === matchedRow?.organization_id)?.name ??
            "";
          setAccountEmployee(matchedRow ? mapEmployeeRecord(matchedRow, organizationName) : null);
        }
      } catch (lookupError) {
        console.error("Failed to load employee details for the signed-in account:", lookupError);
        if (active) {
          setEmployeeLookupError(
            lookupError instanceof Error ? lookupError.message : "Unable to load employee details.",
          );
        }
      } finally {
        if (active) setEmployeeLookupLoading(false);
      }
    };

    void loadAccountEmployee();
    return () => {
      active = false;
    };
  }, [activeOrganizationId, loading, orgs, user?.email, user?.id]);

  const employee =
    accountEmployee ??
    findEmployeeForAccount(employees, user?.id, user?.email, activeOrganizationId);
  const employeeOrganizationId = employee?.organizationId ?? activeOrganizationId;
  const name = employee
    ? `${employee.firstName} ${employee.lastName}`.trim()
    : String(
        user?.user_metadata?.full_name ||
          user?.user_metadata?.first_name ||
          user?.email ||
          "Employee",
      );

  if (loading || employeeLookupLoading) {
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

  if (!employee && employeeLookupError) {
    return (
      <div className="emp-loading" role="alert">
        Could not load your employee record: {employeeLookupError}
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
        photoUrl={employee?.photoUrl}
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
              organizationId={employeeOrganizationId}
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
              organizationId={employeeOrganizationId}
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
