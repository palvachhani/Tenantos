import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Eye, MoreHorizontal, Pencil, Plus, Search, Trash2, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuSub, DropdownMenuSubContent, DropdownMenuSubTrigger, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { PageHeader, StatusBadge } from "@/components/tenant/StatusBadge";
import { DEPTS, EmployeeSheet } from "@/components/tenant/EmployeeSheet";
import { EmployeeAvatar } from "@/components/employee/EmployeeAvatar";
import { canManage, ROLES, useTenant, type Employee } from "@/lib/tenant-store";
import { supabase } from "@/lib/supabase";

export const Route = createFileRoute("/app/employees")({
  head: () => ({ meta: [{ title: "Employees — TenantOS" }, { name: "description", content: "Add, view, update and remove employees." }, { property: "og:title", content: "Employees — TenantOS" }, { property: "og:description", content: "Add, view, update and remove employees." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: Employees,
});

function Employees() {
  const { employees, role, activeOrganizationId, addEmployee, updateEmployee, removeEmployee } = useTenant();
  const manage = canManage(role);
  const [q, setQ] = useState("");
  const [dept, setDept] = useState("all");
  const [sheet, setSheet] = useState<{ open: boolean; emp?: Employee }>({ open: false });
  const [view, setView] = useState<Employee | null>(null);
  const [del, setDel] = useState<Employee | null>(null);
  const list = employees.filter((e) => `${e.firstName} ${e.lastName} ${e.email}`.toLowerCase().includes(q.toLowerCase()) && (dept === "all" || e.department === dept));

  const uploadEmployeePhoto = async (employee: Employee, file: File) => {
    if (!activeOrganizationId || employee.organizationId !== activeOrganizationId) {
      throw new Error("No matching organization was selected for this employee.");
    }

    const extensionByType: Record<string, string> = {
      "image/jpeg": "jpg",
      "image/png": "png",
      "image/webp": "webp",
    };
    const nextPath = `${activeOrganizationId}/${employee.id}/profile-${Date.now()}.${extensionByType[file.type]}`;
    const { error: uploadError } = await supabase.storage
      .from("employee-avatars")
      .upload(nextPath, file, { contentType: file.type, upsert: false });
    if (uploadError) throw uploadError;

    try {
      await updateEmployee(employee.id, { avatarPath: nextPath });
    } catch (error) {
      const { error: cleanupError } = await supabase.storage
        .from("employee-avatars")
        .remove([nextPath]);
      if (cleanupError) {
        console.error("Failed to clean up an unlinked employee photo:", cleanupError);
      }
      throw error;
    }

    if (employee.avatarPath && employee.avatarPath !== nextPath) {
      const { error: removeError } = await supabase.storage
        .from("employee-avatars")
        .remove([employee.avatarPath]);
      if (removeError) {
        console.error("Failed to remove the previous employee photo:", removeError);
      }
    }
  };

  return (
    <div>
      <PageHeader title="Employees" sub={`${employees.length} people in Fellow Technology`}>
        {manage && <Button onClick={() => setSheet({ open: true })}><Plus className="h-4 w-4" />Add Employee</Button>}
      </PageHeader>
      <div className="mb-4 flex flex-wrap gap-3">
        <div className="relative w-72"><Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" /><Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search employees…" className="bg-card pl-9" /></div>
        <Select value={dept} onValueChange={setDept}><SelectTrigger className="w-44 bg-card"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">All Departments</SelectItem>{DEPTS.map((d) => <SelectItem key={d} value={d}>{d}</SelectItem>)}</SelectContent></Select>
      </div>
      <div className="overflow-x-auto rounded-xl border bg-card shadow-sm">
        <table className="w-full text-sm">
          <thead><tr className="border-b text-left text-xs uppercase tracking-wide text-muted-foreground">{["Employee", "Department", "Role", "Status", "Joined", ""].map((h) => <th key={h} className="px-5 py-4 font-medium">{h}</th>)}</tr></thead>
          <tbody>
            {list.map((e) => (
              <tr key={e.id} className="border-b last:border-0 hover:bg-muted/40">
                <td className="px-5 py-3"><div className="flex items-center gap-3"><EmployeeAvatar name={`${e.firstName} ${e.lastName}`} avatarPath={e.avatarPath} /><div><p className="font-medium">{e.firstName} {e.lastName}</p><p className="text-xs text-muted-foreground">{e.email}</p></div></div></td>
                <td className="px-5 py-3"><p>{e.department}</p><p className="text-xs text-muted-foreground">{e.title}</p></td>
                <td className="px-5 py-3"><span className={`rounded-full px-3 py-1 text-xs ${e.role === "Organization Admin" ? "bg-success/15 text-success" : "bg-muted"}`}>{e.role}</span></td>
                <td className="px-5 py-3"><StatusBadge status={e.status} /></td>
                <td className="px-5 py-3 text-muted-foreground">{e.joined}</td>
                <td className="px-5 py-3 text-right">
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild><Button variant="ghost" size="icon" aria-label={`Actions for ${e.firstName}`}><MoreHorizontal className="h-4 w-4" /></Button></DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onClick={() => setView(e)}><Eye className="h-4 w-4" />View details</DropdownMenuItem>
                      {manage && <>
                        <DropdownMenuItem onClick={() => { setView(null); setSheet({ open: true, emp: e }); }}><Pencil className="h-4 w-4" />Update</DropdownMenuItem>
                        <DropdownMenuSub>
                          <DropdownMenuSubTrigger><ShieldCheck className="mr-2 h-4 w-4" />Assign role</DropdownMenuSubTrigger>
                          <DropdownMenuSubContent>{ROLES.filter((r) => r.name !== "Super Admin").map((r) => (
                            <DropdownMenuItem key={r.name} onClick={() => { updateEmployee(e.id, { role: r.name }); toast.success(`${e.firstName} is now ${r.name}`); }}>{r.name}</DropdownMenuItem>
                          ))}</DropdownMenuSubContent>
                        </DropdownMenuSub>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem className="text-destructive" onClick={() => setDel(e)}><Trash2 className="h-4 w-4" />Remove</DropdownMenuItem>
                      </>}
                    </DropdownMenuContent>
                  </DropdownMenu>
                </td>
              </tr>
            ))}
            {list.length === 0 && <tr><td colSpan={6} className="px-5 py-12 text-center text-muted-foreground">No employees match your search.</td></tr>}
          </tbody>
        </table>
      </div>

      <EmployeeSheet open={sheet.open} initial={sheet.emp} onOpenChange={(o) => setSheet({ open: o })}
        onSave={async (d) => {
          try {
            if (sheet.emp) {
              const { avatarFile, ...patch } = d;
              await updateEmployee(sheet.emp.id, patch);
              if (avatarFile) {
                try {
                  await uploadEmployeePhoto(sheet.emp, avatarFile);
                } catch (error) {
                  console.error("Failed to save employee photo:", error);
                  toast.error(
                    error instanceof Error
                      ? `Employee updated, but photo upload failed: ${error.message}`
                      : "Employee updated, but photo upload failed.",
                  );
                  setSheet({ open: false });
                  return;
                }
              }
              toast.success("Employee updated");
            } else {
              const { password, avatarFile, ...employeeData } = d;
              if (password) {
                if (!activeOrganizationId) {
                  throw new Error("No active organization was selected. Please sign in again.");
                }
                const { error } = await supabase.functions.invoke("create-employee", {
                  body: {
                    email: employeeData.email,
                    password,
                    firstName: employeeData.firstName,
                    lastName: employeeData.lastName,
                    organizationId: activeOrganizationId,
                    role: employeeData.role,
                  },
                });
                if (error) {
                  const errorBody =
                    error.context instanceof Response
                      ? await error.context.clone().text()
                      : "";
                  toast.error(
                    errorBody
                      ? `Employee account creation failed: ${errorBody}`
                      : error.message || "Failed to create employee account",
                  );
                  return;
                }
              }
              const addedEmployee = await addEmployee(employeeData);
              if (avatarFile) {
                try {
                  await uploadEmployeePhoto(addedEmployee, avatarFile);
                } catch (error) {
                  console.error("Failed to save new employee photo:", error);
                  toast.error(
                    error instanceof Error
                      ? `Employee added, but photo upload failed: ${error.message}`
                      : "Employee added, but photo upload failed.",
                  );
                  setSheet({ open: false });
                  return;
                }
              }
              toast.success(`${employeeData.firstName} added`);
            }
            setSheet({ open: false });
          } catch (error) {
            console.error("Failed to save employee:", error);
            toast.error(error instanceof Error ? error.message : "Failed to save employee.");
          }
        }} />

      <Dialog open={!!view} onOpenChange={(o) => !o && setView(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Employee details</DialogTitle></DialogHeader>
          {view && <div>
            <div className="flex items-center gap-4"><EmployeeAvatar name={`${view.firstName} ${view.lastName}`} avatarPath={view.avatarPath} className="employee-avatar-large" /><div><p className="text-lg font-semibold">{view.firstName} {view.lastName}</p><p className="text-sm text-muted-foreground">{view.title}</p></div></div>
            <dl className="mt-6 grid grid-cols-2 gap-4 text-sm">
              {[["Email", view.email], ["Phone", view.phone || "—"], ["Department", view.department], ["Role", view.role], ["Status", view.status], ["Organization", view.org], ["Joined", view.joined]].map(([k, v]) => (
                <div key={k}><dt className="text-xs text-muted-foreground">{k}</dt><dd className="font-medium">{v}</dd></div>
              ))}
            </dl>
          </div>}
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!del} onOpenChange={(o) => !o && setDel(null)}>
        <AlertDialogContent>
          <AlertDialogHeader><AlertDialogTitle>Remove {del?.firstName}?</AlertDialogTitle><AlertDialogDescription>They will lose access to Fellow Technology right away.</AlertDialogDescription></AlertDialogHeader>
          <AlertDialogFooter><AlertDialogCancel>Cancel</AlertDialogCancel><AlertDialogAction onClick={() => { if (del) { removeEmployee(del.id); toast.success("Employee removed"); } setDel(null); }}>Remove</AlertDialogAction></AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
