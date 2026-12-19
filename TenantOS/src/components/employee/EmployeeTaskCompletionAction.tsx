import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { completeEmployeeTask } from "@/lib/employee-task-completion";
import type { Employee } from "@/lib/tenant-store";

type EmployeeTaskCompletionActionProps = {
  task: {
    id: string;
    title: string;
    dueDate: string | null;
  };
  employee: Employee | null;
  onCompleted: () => void;
};

export function EmployeeTaskCompletionAction({
  task,
  employee,
  onCompleted,
}: EmployeeTaskCompletionActionProps) {
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  const confirmCompletion = async (event: React.MouseEvent<HTMLButtonElement>) => {
    event.preventDefault();
    if (!employee?.id || !employee.organizationId) {
      toast.error("Your employee or organization record could not be found.");
      return;
    }

    try {
      setSaving(true);
      const { notificationError } = await completeEmployeeTask({
        taskId: task.id,
        taskTitle: task.title,
        dueDate: task.dueDate,
        employeeId: employee.id,
        employeeName: `${employee.firstName} ${employee.lastName}`,
        department: employee.department,
        organizationId: employee.organizationId,
      });

      onCompleted();
      setOpen(false);
      if (notificationError) {
        console.error(
          "Task was completed, but organization admins could not be notified:",
          notificationError,
        );
        toast.error("Task marked done, but the organization admins could not be notified.");
      } else {
        toast.success("Task marked done. Organization admins have been notified.");
      }
    } catch (error) {
      console.error("Failed to complete employee task:", error);
      toast.error(error instanceof Error ? error.message : "Failed to mark task as done.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <Button
        type="button"
        size="sm"
        className="h-7 shrink-0 bg-primary px-2.5 text-[11px] text-primary-foreground shadow-none hover:bg-primary/90"
        disabled={!employee?.id || !employee.organizationId}
        onClick={() => setOpen(true)}
      >
        Task done
      </Button>
      <AlertDialog
        open={open}
        onOpenChange={(nextOpen) => {
          if (!saving) setOpen(nextOpen);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Mark this task as done?</AlertDialogTitle>
            <AlertDialogDescription>
              After confirming, you can’t undo this step. This will update the task status to Done
              and notify your organization admins.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={saving}>Cancel</AlertDialogCancel>
            <AlertDialogAction disabled={saving} onClick={confirmCompletion}>
              {saving ? "Saving..." : "Yes, done"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
