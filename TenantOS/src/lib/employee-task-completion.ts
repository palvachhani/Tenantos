import { supabase } from "@/lib/supabase";

type CompleteEmployeeTaskInput = {
  taskId: string;
  taskTitle: string;
  dueDate: string | null;
  employeeId: string;
  employeeName: string;
  department: string;
  organizationId: string;
};

export async function completeEmployeeTask(input: CompleteEmployeeTaskInput) {
  const { data: updatedTask, error: taskError } = await supabase
    .from("employee_tasks")
    .update({ status: "Done" })
    .eq("id", input.taskId)
    .eq("employee_id", input.employeeId)
    .select("id")
    .maybeSingle();

  if (taskError) throw taskError;
  if (!updatedTask) {
    throw new Error("This task could not be updated. It may no longer be assigned to you.");
  }

  const parsedDueDate = input.dueDate ? new Date(input.dueDate) : null;
  const dueDateLabel =
    parsedDueDate && !Number.isNaN(parsedDueDate.getTime())
      ? parsedDueDate.toLocaleDateString()
      : "No due date";
  const employeeName = input.employeeName.trim() || "Employee";
  const department = input.department.trim() || "Unassigned";

  const { error: notificationError } = await supabase.from("notifications").insert({
    title: `Task completed: ${input.taskTitle}`,
    message: `${employeeName} (${department}) completed the assigned task "${input.taskTitle}". Due date: ${dueDateLabel}.`,
    audience: `Managers:${input.organizationId}`,
    is_read: false,
  });

  return { notificationError };
}
