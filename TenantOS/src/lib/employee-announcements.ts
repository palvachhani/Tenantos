import { getEmployeeAnnouncementAudiences } from "@/lib/announcement-audience";
import { supabase } from "@/lib/supabase";

export async function fetchEmployeeAnnouncements(email: string, organizationId: string) {
  const { data: employee, error: employeeError } = await supabase
    .from("employees")
    .select("id, department, organization_id, role, title")
    .eq("email", email)
    .eq("organization_id", organizationId)
    .limit(1)
    .maybeSingle();
  if (employeeError) throw employeeError;

  let projectIds: (string | null | undefined)[] = [];
  if (employee?.id) {
    const { data: tasks, error: tasksError } = await supabase
      .from("employee_tasks")
      .select("project_id")
      .eq("employee_id", employee.id);
    if (tasksError) throw tasksError;
    projectIds = (tasks ?? []).map((task) => task.project_id);
  }

  const { data, error } = await supabase
    .from("notifications")
    .select("*")
    .in("audience", getEmployeeAnnouncementAudiences(employee, projectIds))
    .order("created_at", { ascending: false });
  if (error) throw error;

  return data ?? [];
}
