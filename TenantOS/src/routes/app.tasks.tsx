import { createFileRoute } from "@tanstack/react-router";
import { ArrowLeft, CheckCircle2, FolderKanban, Plus, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { getTodayDateInputValue } from "@/lib/utils";
import {
  createProject,
  createTask,
  deleteProject,
  fetchEmployeeNameMap,
  fetchProjects,
  fetchTasks,
  updateProjectStatus,
} from "@/lib/org-api";
import { supabase } from "@/lib/supabase";
import { OrganizationSection } from "@/pages/organization/OrganizationSection";

export const Route = createFileRoute("/app/tasks")({ component: Tasks });

type ProjectRow = {
  id: string;
  name: string;
  description: string;
  status: string;
  due_date: string;
  raw_due_date?: string | null;
};

function getProjectBadgeClass(status: string, rawDueDate?: string | null) {
  if (status.toLowerCase() === "completed") {
    return "bg-success/15 text-success";
  }
  if (rawDueDate) {
    const diffDays = (new Date(rawDueDate).getTime() - Date.now()) / (1000 * 60 * 60 * 24);
    if (diffDays <= 3) {
      return "bg-destructive/15 text-destructive";
    }
  }
  return "bg-yellow-500/15 text-yellow-600";
}

type TaskRow = {
  id: string;
  project_id?: string | null;
  title: string;
  assignee: string;
  due_date: string;
  priority: string;
  status: string;
};

type EmployeeOption = {
  id: string;
  name: string;
  department: string;
};

function Tasks() {
  const today = getTodayDateInputValue();
  const [projects, setProjects] = useState<ProjectRow[]>([]);
  const [tasks, setTasks] = useState<TaskRow[]>([]);
  const [employees, setEmployees] = useState<EmployeeOption[]>([]);
  const [departments, setDepartments] = useState<string[]>([]);
  const [selectedProject, setSelectedProject] = useState<ProjectRow | null>(null);
  const [loading, setLoading] = useState(true);

  const [projectOpen, setProjectOpen] = useState(false);
  const [projName, setProjName] = useState("");
  const [projDesc, setProjDesc] = useState("");
  const [projDue, setProjDue] = useState("");

  const [taskOpen, setTaskOpen] = useState(false);
  const [taskTitle, setTaskTitle] = useState("");
  const [taskDepartment, setTaskDepartment] = useState("");
  const [taskEmpId, setTaskEmpId] = useState("");
  const [taskPriority, setTaskPriority] = useState("Medium");
  const [taskDue, setTaskDue] = useState("");
  const [saving, setSaving] = useState(false);

  const loadData = async () => {
    try {
      setLoading(true);
      const [projData, taskData, empMap, empRes, deptRes] = await Promise.all([
        fetchProjects(),
        fetchTasks(),
        fetchEmployeeNameMap(),
        supabase.from("employees").select("id, first_name, last_name, email, department"),
        supabase.from("departments").select("name").order("name", { ascending: true }),
      ]);
      if (deptRes.error) throw deptRes.error;

      setProjects(
        projData.map((p) => ({
          id: String(p.id),
          name: p.name || "Untitled project",
          description: p.description || "No description",
          status: p.status || "Active",
          due_date: p.due_date ? new Date(p.due_date).toLocaleDateString() : "—",
          raw_due_date: p.due_date ?? null,
        }))
      );

      setTasks(
        taskData.map((r) => {
          const empKey = r.employee_id || r.assigned_to || r.user_id;
          return {
            id: String(r.id),
            project_id: r.project_id ?? null,
            title: r.title || r.name || "Untitled task",
            assignee: (empKey && empMap.get(empKey)) || empKey || "Unassigned",
            due_date: r.due_date ? new Date(r.due_date).toLocaleDateString() : "—",
            priority: r.priority || "Medium",
            status: r.status || "Pending",
          };
        })
      );

      const employeeOptions = (empRes.data ?? []).map((e) => ({
        id: String(e.id),
        name: [e.first_name, e.last_name].filter(Boolean).join(" ").trim() || e.email || "Unnamed",
        department:
          typeof e.department === "string" && e.department.trim()
            ? e.department.trim()
            : "Unassigned",
      }));
      setEmployees(employeeOptions);

      const departmentsByName = new Map<string, string>();
      for (const department of [
        ...(deptRes.data ?? []).map((row) => row.name),
        ...employeeOptions.map((employee) => employee.department),
      ]) {
        if (typeof department !== "string" || !department.trim()) continue;
        const name = department.trim();
        departmentsByName.set(name.toLowerCase(), name);
      }
      setDepartments([...departmentsByName.values()].sort((a, b) => a.localeCompare(b)));
    } catch (err) {
      console.error("Failed to load projects/tasks:", err);
      toast.error(err instanceof Error ? err.message : "Failed to load projects & tasks.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!projName.trim()) return;
    try {
      setSaving(true);
      await createProject({
        name: projName.trim(),
        description: projDesc.trim() || undefined,
        due_date: projDue || undefined,
      });
      toast.success("Project created.");
      setProjName("");
      setProjDesc("");
      setProjDue("");
      setProjectOpen(false);
      await loadData();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to create project.");
    } finally {
      setSaving(false);
    }
  };

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProject || !taskTitle.trim()) return;
    if (!taskDepartment) {
      toast.error("Select a department before creating the task.");
      return;
    }
    try {
      setSaving(true);
      await createTask({
        project_id: selectedProject.id,
        title: taskTitle.trim(),
        employee_id: taskEmpId || undefined,
        priority: taskPriority,
        due_date: taskDue || undefined,
      });
      toast.success("Task created.");
      setTaskTitle("");
      setTaskDepartment("");
      setTaskEmpId("");
      setTaskPriority("Medium");
      setTaskDue("");
      setTaskOpen(false);
      await loadData();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to create task.");
    } finally {
      setSaving(false);
    }
  };

  const departmentEmployees = employees.filter(
    (employee) => employee.department.toLowerCase() === taskDepartment.toLowerCase(),
  );

  if (selectedProject) {
    const projectTasks = tasks.filter((t) => t.project_id === selectedProject.id);
    return (
      <div>
        <button
          type="button"
          onClick={() => setSelectedProject(null)}
          className="mb-4 flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-primary"
        >
          <ArrowLeft className="h-4 w-4" /> Back to projects
        </button>

        <div className="mb-6 flex flex-wrap items-start justify-between gap-4 rounded-xl border bg-card p-6 shadow-sm">
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-2xl font-semibold">{selectedProject.name}</h1>
              <span
                className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${getProjectBadgeClass(
                  selectedProject.status,
                  selectedProject.raw_due_date
                )}`}
              >
                {selectedProject.status}
              </span>
            </div>
            <p className="mt-1 text-sm text-muted-foreground">{selectedProject.description}</p>
            <p className="mt-2 text-xs text-muted-foreground">
              Due date: {selectedProject.due_date} • {projectTasks.length} tasks
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              onClick={async () => {
                const next =
                  selectedProject.status.toLowerCase() === "completed"
                    ? "Active"
                    : "Completed";
                try {
                  await updateProjectStatus(selectedProject.id, next);
                  setSelectedProject({ ...selectedProject, status: next });
                  toast.success(`Project marked as ${next}.`);
                  await loadData();
                } catch (err) {
                  toast.error(
                    err instanceof Error ? err.message : "Failed to update project."
                  );
                }
              }}
            >
              <CheckCircle2 className="h-4 w-4" />
              {selectedProject.status.toLowerCase() === "completed"
                ? "Reopen"
                : "Mark Done"}
            </Button>
            <Button
              variant="destructive"
              onClick={async () => {
                try {
                  await deleteProject(selectedProject.id);
                  toast.success("Project deleted.");
                  setSelectedProject(null);
                  await loadData();
                } catch (err) {
                  toast.error(
                    err instanceof Error ? err.message : "Failed to delete project."
                  );
                }
              }}
            >
              <Trash2 className="h-4 w-4" /> Delete
            </Button>
            <Button
              onClick={() => {
                setTaskTitle("");
                setTaskDepartment("");
                setTaskEmpId("");
                setTaskOpen(true);
              }}
            >
              <Plus className="h-4 w-4" /> Create task
            </Button>
          </div>
        </div>

        <div className="overflow-x-auto rounded-xl border bg-card">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b text-left text-xs uppercase text-muted-foreground">
                {["Task", "Assigned employee", "Due date", "Priority", "Status"].map((h) => (
                  <th key={h} className="px-5 py-4 font-medium">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {projectTasks.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-5 py-8 text-center text-muted-foreground">
                    No tasks in this project yet. Click "Create task" to add one.
                  </td>
                </tr>
              ) : (
                projectTasks.map((r) => (
                  <tr key={r.id} className="border-b last:border-0">
                    <td className="px-5 py-4 font-medium">{r.title}</td>
                    <td className="px-5 py-4">{r.assignee}</td>
                    <td className="px-5 py-4">{r.due_date}</td>
                    <td className="px-5 py-4">{r.priority}</td>
                    <td className="px-5 py-4">
                      <span className="rounded-full bg-primary/10 px-2.5 py-1 text-xs text-primary">
                        {r.status}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <Dialog open={taskOpen} onOpenChange={setTaskOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Create task in {selectedProject.name}</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleCreateTask} className="space-y-4">
              <div>
                <label className="mb-1.5 block text-sm font-medium">Task title</label>
                <Input
                  value={taskTitle}
                  onChange={(e) => setTaskTitle(e.target.value)}
                  placeholder="e.g. Build onboarding flow"
                  required
                />
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium">Department</label>
                <Select
                  value={taskDepartment}
                  onValueChange={(value) => {
                    setTaskDepartment(value);
                    setTaskEmpId("");
                  }}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Select department" />
                  </SelectTrigger>
                  <SelectContent>
                    {departments.map((department) => (
                      <SelectItem key={department} value={department}>
                        {department}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium">Assign employee</label>
                <Select
                  value={taskEmpId}
                  onValueChange={setTaskEmpId}
                  disabled={!taskDepartment}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Unassigned" />
                  </SelectTrigger>
                  <SelectContent>
                    {departmentEmployees.map((emp) => (
                      <SelectItem key={emp.id} value={emp.id}>
                        {emp.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1.5 block text-sm font-medium">Priority</label>
                  <Select
                    value={taskPriority}
                    onValueChange={setTaskPriority}
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Low">Low</SelectItem>
                      <SelectItem value="Medium">Medium</SelectItem>
                      <SelectItem value="High">High</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <label className="mb-1.5 block text-sm font-medium">Due date</label>
                  <Input
                    type="date"
                    min={today}
                    value={taskDue}
                    onChange={(e) => setTaskDue(e.target.value)}
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => setTaskOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={saving}>
                  {saving ? "Saving..." : "Create task"}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>
    );
  }

  return (
    <OrganizationSection
      title="Tasks & Projects"
      description="Create projects and click any project to manage tasks and assign employees."
      action="Create project"
      onAction={() => setProjectOpen(true)}
    >
      {loading ? (
        <div className="rounded-xl border bg-card p-8 text-center text-sm text-muted-foreground">
          Loading projects...
        </div>
      ) : projects.length === 0 ? (
        <div className="rounded-xl border bg-card p-8 text-center text-sm text-muted-foreground">
          No projects yet. Click "Create project" to get started.
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {projects.map((p) => {
            const count = tasks.filter((t) => t.project_id === p.id).length;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => setSelectedProject(p)}
                className="cursor-pointer rounded-xl border bg-card p-5 text-left shadow-sm transition hover:border-primary/50 hover:shadow-md"
              >
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-2">
                    <FolderKanban className="h-5 w-5 text-primary" />
                    <h2 className="font-semibold">{p.name}</h2>
                  </div>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${getProjectBadgeClass(
                      p.status,
                      p.raw_due_date
                    )}`}
                  >
                    {p.status}
                  </span>
                </div>
                <p className="mt-2 line-clamp-2 text-sm text-muted-foreground">
                  {p.description}
                </p>
                <div className="mt-4 flex items-center justify-between border-t pt-3 text-xs text-muted-foreground">
                  <span>Due: {p.due_date}</span>
                  <span className="font-medium text-primary">{count} tasks →</span>
                </div>
              </button>
            );
          })}
        </div>
      )}

      <Dialog open={projectOpen} onOpenChange={setProjectOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create project</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleCreateProject} className="space-y-4">
            <div>
              <label className="mb-1.5 block text-sm font-medium">Project name</label>
              <Input
                value={projName}
                onChange={(e) => setProjName(e.target.value)}
                placeholder="e.g. Q4 Platform Launch"
                required
              />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium">Description</label>
              <Input
                value={projDesc}
                onChange={(e) => setProjDesc(e.target.value)}
                placeholder="Brief summary of the project..."
              />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium">Due date</label>
              <Input
                type="date"
                min={today}
                value={projDue}
                onChange={(e) => setProjDue(e.target.value)}
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setProjectOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={saving}>
                {saving ? "Creating..." : "Create project"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </OrganizationSection>
  );
}
