import { supabase } from "@/lib/supabase";

export async function fetchEmployeeNameMap(): Promise<Map<string, string>> {
  const [
    { data: empData },
    { data: profileData },
    { data: authData },
    { data: rpcNames },
  ] = await Promise.all([
    supabase.from("employees").select("*"),
    supabase.from("profiles").select("*"),
    supabase.auth.getUser(),
    supabase.rpc("get_organization_user_names"),
  ]);

  const map = new Map<string, string>();

  const rpcRows = Array.isArray(rpcNames)
    ? (rpcNames as {
        user_id?: string | null;
        full_name?: string | null;
        email?: string | null;
      }[])
    : [];

  for (const row of rpcRows) {
    const label = (row.full_name || row.email || "").trim();
    if (row.user_id && label) {
      map.set(String(row.user_id), label);
    }
  }

  const currentUser = authData?.user;
  if (currentUser) {
    const meta = currentUser.user_metadata as Record<string, unknown> | undefined;
    const metaFullName =
      typeof meta?.["full_name"] === "string" ? meta["full_name"].trim() : "";
    const metaFirst =
      typeof meta?.["first_name"] === "string" ? meta["first_name"].trim() : "";
    const metaLast =
      typeof meta?.["last_name"] === "string" ? meta["last_name"].trim() : "";
    const selfName =
      metaFullName ||
      [metaFirst, metaLast].filter(Boolean).join(" ").trim() ||
      currentUser.email ||
      "";
    if (selfName) {
      map.set(String(currentUser.id), selfName);
    }
  }

  for (const p of profileData ?? []) {
    const name =
      [p.first_name, p.last_name].filter(Boolean).join(" ").trim() ||
      p.full_name ||
      p.name ||
      p.email ||
      "";
    if (name) {
      if (p.id) map.set(String(p.id), name);
      if (p.user_id) map.set(String(p.user_id), name);
    }
  }

  for (const emp of empData ?? []) {
    const name =
      [emp.first_name, emp.last_name].filter(Boolean).join(" ").trim() ||
      emp.full_name ||
      emp.name ||
      emp.email ||
      "";
    if (name) {
      if (emp.id) map.set(String(emp.id), name);
      if (emp.user_id) map.set(String(emp.user_id), name);
      if (emp.auth_user_id) map.set(String(emp.auth_user_id), name);
    }
  }

  return map;
}

export async function fetchAttendance() {
  const { data, error } = await supabase
    .from("emplotte_attendence")
    .select("*");
  if (error) throw error;
  return data ?? [];
}

export async function fetchLeaveRequests() {
  const { data, error } = await supabase
    .from("leave_requests")
    .select("*");
  if (error) throw error;
  return data ?? [];
}

export async function updateLeaveRequestStatus(
  id: string,
  status: "Approved" | "Rejected"
) {
  const { error } = await supabase
    .from("leave_requests")
    .update({ status })
    .eq("id", id);
  if (error) throw error;
}

export async function fetchTasks() {
  const { data, error } = await supabase
    .from("employee_tasks")
    .select("*")
    .order("created_at", { ascending: false });
  if (error) throw error;
  return data ?? [];
}

export async function fetchPayroll() {
  const { data, error } = await supabase
    .from("employee_payroll")
    .select("*")
    .order("created_at", { ascending: false });
  if (error) throw error;
  return data ?? [];
}

export async function fetchRecruitmentJobs() {
  const { data, error } = await supabase
    .from("recruitment_jobs")
    .select("*")
    .order("created_at", { ascending: false });
  if (error) throw error;
  return data ?? [];
}

export async function createRecruitmentJob(input: {
  title: string;
  department?: string;
  location?: string;
  employment_type?: string;
}) {
  const { error } = await supabase.from("recruitment_jobs").insert(input);
  if (error) throw error;
}

export async function fetchPerformanceReviews() {
  const { data, error } = await supabase
    .from("performance_reviews")
    .select("*")
    .order("created_at", { ascending: false });
  if (error) throw error;
  return data ?? [];
}

export async function createPerformanceReview(input: {
  employee_id?: string;
  reviewer_name?: string;
  period: string;
  rating?: number;
  status?: string;
  notes?: string;
}) {
  const { error } = await supabase.from("performance_reviews").insert(input);
  if (error) throw error;
}

export async function fetchNotifications() {
  const { data, error } = await supabase
    .from("notifications")
    .select("*")
    .order("created_at", { ascending: false });
  if (error) throw error;
  return data ?? [];
}

export async function createNotification(input: {
  title: string;
  message: string;
  audience?: string;
}) {
  const { error } = await supabase.from("notifications").insert(input);
  if (error) throw error;
}

async function getCurrentOrgId(): Promise<string | null> {
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;
  const { data } = await supabase
    .from("organization_members")
    .select("organization_id")
    .eq("user_id", user.id)
    .limit(1)
    .maybeSingle();
  return data?.organization_id ?? null;
}

export async function fetchProjects() {
  const { data, error } = await supabase
    .from("projects")
    .select("*")
    .order("created_at", { ascending: false });
  if (error) throw error;
  return data ?? [];
}

export async function createProject(input: {
  name: string;
  description?: string;
  due_date?: string;
}) {
  const organization_id = await getCurrentOrgId();
  const { error } = await supabase
    .from("projects")
    .insert({ ...input, ...(organization_id ? { organization_id } : {}) });
  if (error) throw error;
}

export async function updateProjectStatus(id: string, status: string) {
  const { error } = await supabase
    .from("projects")
    .update({ status })
    .eq("id", id);
  if (error) throw error;
}

export async function deleteProject(id: string) {
  const { error } = await supabase.from("projects").delete().eq("id", id);
  if (error) throw error;
}

export async function createTask(input: {
  project_id: string;
  title: string;
  employee_id?: string;
  priority?: string;
  due_date?: string;
  status?: string;
}) {
  const organization_id = await getCurrentOrgId();
  const { error } = await supabase
    .from("employee_tasks")
    .insert({ ...input, ...(organization_id ? { organization_id } : {}) });
  if (error) {
    console.error("createTask error:", error.message, error.details, error.hint);
    throw new Error(error.message || "Failed to create task");
  }
}

