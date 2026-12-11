import { useEffect, useMemo, useState } from "react";
import { CheckCircle2, CircleDashed, Clock3, ListTodo, Search } from "lucide-react";
import { EmployeeTaskCompletionAction } from "@/components/employee/EmployeeTaskCompletionAction";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { supabase } from "@/lib/supabase";
import type { Employee } from "@/lib/tenant-store";

type TaskStatus = "To do" | "In progress" | "Done";
type Task = {
  id: string;
  title: string;
  project: string;
  dueDate: string | null;
  dueIn: number;
  priority: "High" | "Medium" | "Low";
  status: TaskStatus;
};

type EmployeeTasksProps = {
  employee: Employee | null;
  onTaskUpdated: () => void;
  taskRefreshKey: number;
};

function dueLabel(days: number) {
  if (days < 0) return "Completed";
  if (days === 0) return "Due today";
  if (days === 1) return "Due tomorrow";
  return `Due in ${days} days`;
}

export function EmployeeTasks({ employee, onTaskUpdated, taskRefreshKey }: EmployeeTasksProps) {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [filter, setFilter] = useState<"All" | TaskStatus>("All");
  const [query, setQuery] = useState("");

  useEffect(() => {
    if (!employee?.id) return;
    const loadMyTasks = async () => {
      const [{ data: taskData }, { data: projData }] = await Promise.all([
        supabase
          .from("employee_tasks")
          .select("*")
          .eq("employee_id", employee.id)
          .order("created_at", { ascending: false }),
        supabase.from("projects").select("id, name"),
      ]);

      const projMap = new Map<string, string>();
      for (const p of projData ?? []) {
        projMap.set(String(p.id), String(p.name || "Project"));
      }

      const mapStatus = (s: unknown): TaskStatus => {
        const lower = String(s || "").toLowerCase();
        if (lower === "done" || lower === "completed") return "Done";
        if (lower === "in progress" || lower === "in_progress") return "In progress";
        return "To do";
      };

      setTasks(
        (taskData ?? []).map((t) => {
          const dueMs = t.due_date ? new Date(t.due_date).getTime() : null;
          const dueIn = dueMs != null ? Math.ceil((dueMs - Date.now()) / (1000 * 60 * 60 * 24)) : 7;
          return {
            id: String(t.id),
            title: String(t.title || t.name || "Untitled task"),
            project: (t.project_id && projMap.get(String(t.project_id))) || "General",
            dueDate: t.due_date ?? null,
            dueIn,
            priority: (t.priority as Task["priority"]) || "Medium",
            status: mapStatus(t.status),
          };
        }),
      );
    };
    loadMyTasks();
  }, [employee?.id, taskRefreshKey]);
  const visibleTasks = useMemo(
    () =>
      tasks.filter((task) => {
        const matchesFilter = filter === "All" || task.status === filter;
        const matchesSearch = `${task.title} ${task.project}`
          .toLowerCase()
          .includes(query.toLowerCase());
        return matchesFilter && matchesSearch;
      }),
    [filter, query, tasks],
  );
  const completed = tasks.filter((task) => task.status === "Done").length;

  return (
    <>
      <div className="emp-page-heading">
        <div>
          <h1>My tasks</h1>
          <p>Stay on top of priorities, deadlines, and progress.</p>
        </div>
        <span className="emp-status info">
          <ListTodo size={14} /> {tasks.length - completed} active
        </span>
      </div>

      <div className="emp-task-summary">
        <div>
          <span>Assigned to you</span>
          <strong>{tasks.length}</strong>
          <small>Across {new Set(tasks.map((t) => t.project)).size} projects</small>
        </div>
        <div>
          <span>In progress</span>
          <strong>{tasks.filter((task) => task.status === "In progress").length}</strong>
          <small>Keep the momentum</small>
        </div>
        <div>
          <span>Completed</span>
          <strong>{completed}</strong>
          <small>Nice work this week</small>
        </div>
        <div>
          <span>Due today</span>
          <strong>
            {tasks.filter((task) => task.dueIn === 0 && task.status !== "Done").length}
          </strong>
          <small>Prioritize these first</small>
        </div>
      </div>

      {tasks.length > 0 && (
        <div className="mb-4 rounded-xl border bg-card p-4">
          <h2 className="mb-2 text-sm font-semibold">My Assigned Projects</h2>
          <div className="flex flex-wrap gap-2">
            {Array.from(new Set(tasks.map((t) => t.project))).map((projName) => (
              <span
                key={projName}
                className="rounded-full bg-primary/10 px-3 py-1 text-xs font-medium text-primary"
              >
                {projName} ({tasks.filter((t) => t.project === projName).length})
              </span>
            ))}
          </div>
        </div>
      )}

      <section className="emp-card emp-table-card">
        <div className="emp-task-toolbar">
          <div className="emp-task-filters" role="group" aria-label="Filter tasks">
            {(["All", "To do", "In progress", "Done"] as const).map((status) => (
              <button
                key={status}
                type="button"
                className={filter === status ? "active" : ""}
                onClick={() => setFilter(status)}
              >
                {status}
              </button>
            ))}
          </div>
          <label className="emp-search">
            <Search size={16} aria-hidden="true" />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search tasks"
            />
          </label>
        </div>
        <div className="emp-task-list">
          {visibleTasks.map((task) => (
            <article className="emp-task-row" key={task.id}>
              <div
                className={`emp-task-check ${task.status === "Done" ? "complete" : ""}`}
                aria-hidden="true"
              >
                {task.status === "Done" ? <CheckCircle2 size={20} /> : <CircleDashed size={20} />}
              </div>
              <div className="emp-task-description">
                <strong>{task.title}</strong>
                <span>{task.project}</span>
              </div>
              <span className={`emp-priority ${task.priority.toLowerCase()}`}>{task.priority}</span>
              <span
                className={`emp-task-due ${task.dueIn === 0 && task.status !== "Done" ? "urgent" : ""}`}
              >
                <Clock3 size={14} />
                {task.status === "Done" ? "Completed" : dueLabel(task.dueIn)}
              </span>
              {task.status === "Done" ? (
                <span className="emp-status success">Done</span>
              ) : (
                <div className="emp-task-status-actions">
                  <Select
                    aria-label={`Update status for ${task.title}`}
                    value={task.status}
                    onValueChange={(status) => {
                      if (status === "To do" || status === "In progress") {
                        setTasks((current) =>
                          current.map((item) => (item.id === task.id ? { ...item, status } : item)),
                        );
                      }
                    }}
                  >
                    <SelectTrigger className="min-w-0 flex-1">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="To do">To do</SelectItem>
                      <SelectItem value="In progress">In progress</SelectItem>
                    </SelectContent>
                  </Select>
                  <EmployeeTaskCompletionAction
                    task={{ id: task.id, title: task.title, dueDate: task.dueDate }}
                    employee={employee}
                    onCompleted={() => {
                      setTasks((current) =>
                        current.map((item) =>
                          item.id === task.id ? { ...item, status: "Done" } : item,
                        ),
                      );
                      onTaskUpdated();
                    }}
                  />
                </div>
              )}
            </article>
          ))}
          {visibleTasks.length === 0 && (
            <div className="emp-no-results">No tasks match your search.</div>
          )}
        </div>
      </section>
    </>
  );
}
