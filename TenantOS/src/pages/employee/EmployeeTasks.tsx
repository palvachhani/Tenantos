import { useMemo, useState } from "react";
import { CheckCircle2, CircleDashed, Clock3, ListTodo, Search } from "lucide-react";
import { EmployeeDemoNotice } from "@/components/employee/EmployeeDemoNotice";

type TaskStatus = "To do" | "In progress" | "Done";
type Task = {
  id: number;
  title: string;
  project: string;
  dueIn: number;
  priority: "High" | "Medium" | "Low";
  status: TaskStatus;
};

const initialTasks: Task[] = [
  { id: 1, title: "Review onboarding flow", project: "Employee experience", dueIn: 0, priority: "High", status: "In progress" },
  { id: 2, title: "Prepare sprint planning notes", project: "Platform redesign", dueIn: 1, priority: "Medium", status: "To do" },
  { id: 3, title: "Share weekly team update", project: "Team operations", dueIn: 1, priority: "Low", status: "To do" },
  { id: 4, title: "Validate dashboard metrics", project: "Analytics", dueIn: 3, priority: "Medium", status: "In progress" },
  { id: 5, title: "Update component documentation", project: "Design system", dueIn: -1, priority: "Low", status: "Done" },
];

function dueLabel(days: number) {
  if (days < 0) return "Completed";
  if (days === 0) return "Due today";
  if (days === 1) return "Due tomorrow";
  return `Due in ${days} days`;
}

export function EmployeeTasks() {
  const [tasks, setTasks] = useState(initialTasks);
  const [filter, setFilter] = useState<"All" | TaskStatus>("All");
  const [query, setQuery] = useState("");
  const visibleTasks = useMemo(
    () =>
      tasks.filter((task) => {
        const matchesFilter = filter === "All" || task.status === filter;
        const matchesSearch = `${task.title} ${task.project}`.toLowerCase().includes(query.toLowerCase());
        return matchesFilter && matchesSearch;
      }),
    [filter, query, tasks],
  );
  const completed = tasks.filter((task) => task.status === "Done").length;

  return (
    <>
      <div className="emp-page-heading">
        <div><h1>My tasks</h1><p>Stay on top of priorities, deadlines, and progress.</p></div>
        <span className="emp-status info"><ListTodo size={14} /> {tasks.length - completed} active</span>
      </div>

      <EmployeeDemoNotice />

      <div className="emp-task-summary">
        <div><span>Assigned to you</span><strong>{tasks.length}</strong><small>Across 4 projects</small></div>
        <div><span>In progress</span><strong>{tasks.filter((task) => task.status === "In progress").length}</strong><small>Keep the momentum</small></div>
        <div><span>Completed</span><strong>{completed}</strong><small>Nice work this week</small></div>
        <div><span>Due today</span><strong>{tasks.filter((task) => task.dueIn === 0 && task.status !== "Done").length}</strong><small>Prioritize these first</small></div>
      </div>

      <section className="emp-card emp-table-card">
        <div className="emp-task-toolbar">
          <div className="emp-task-filters" role="group" aria-label="Filter tasks">
            {(["All", "To do", "In progress", "Done"] as const).map((status) => (
              <button key={status} type="button" className={filter === status ? "active" : ""} onClick={() => setFilter(status)}>{status}</button>
            ))}
          </div>
          <label className="emp-search">
            <Search size={16} aria-hidden="true" />
            <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search tasks" />
          </label>
        </div>
        <div className="emp-task-list">
          {visibleTasks.map((task) => (
            <article className="emp-task-row" key={task.id}>
              <div className={`emp-task-check ${task.status === "Done" ? "complete" : ""}`} aria-hidden="true">
                {task.status === "Done" ? <CheckCircle2 size={20} /> : <CircleDashed size={20} />}
              </div>
              <div className="emp-task-description">
                <strong>{task.title}</strong>
                <span>{task.project}</span>
              </div>
              <span className={`emp-priority ${task.priority.toLowerCase()}`}>{task.priority}</span>
              <span className={`emp-task-due ${task.dueIn === 0 && task.status !== "Done" ? "urgent" : ""}`}><Clock3 size={14} />{dueLabel(task.dueIn)}</span>
              <select aria-label={`Update status for ${task.title}`} value={task.status} onChange={(event) => {
                const status = event.target.value;
                if (status === "To do" || status === "In progress" || status === "Done") {
                  setTasks((current) => current.map((item) => item.id === task.id ? { ...item, status } : item));
                }
              }}>
                <option>To do</option><option>In progress</option><option>Done</option>
              </select>
            </article>
          ))}
          {visibleTasks.length === 0 && <div className="emp-no-results">No tasks match your search.</div>}
        </div>
      </section>
    </>
  );
}
