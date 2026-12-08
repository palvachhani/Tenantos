import { createFileRoute } from "@tanstack/react-router";
import { Pencil } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { supabase } from "@/lib/supabase";
import { OrganizationSection } from "@/pages/organization/OrganizationSection";

export const Route = createFileRoute("/app/departments")({ component: Departments });

type DeptEmployee = {
  id: string;
  name: string;
  email: string;
  title: string;
  status: string;
};

type DepartmentRow = {
  id: string;
  name: string;
  head_name?: string | null;
  open_roles?: number | null;
  employees: DeptEmployee[];
};

function Departments() {
  const [departments, setDepartments] = useState<DepartmentRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [editingDept, setEditingDept] = useState<DepartmentRow | null>(null);
  const [selectedDept, setSelectedDept] = useState<DepartmentRow | null>(null);
  const [name, setName] = useState("");
  const [headName, setHeadName] = useState("");
  const [openRoles, setOpenRoles] = useState("0");
  const [saving, setSaving] = useState(false);

  const loadDepartments = async () => {
    try {
      setLoading(true);
      const [{ data: deptData, error: deptError }, { data: empData }] = await Promise.all([
        supabase.from("departments").select("*").order("name", { ascending: true }),
        supabase
          .from("employees")
          .select("id, first_name, last_name, email, title, status, department"),
      ]);

      if (deptError) throw deptError;

      const byDept = new Map<string, DeptEmployee[]>();
      for (const emp of empData ?? []) {
        const deptKey =
          typeof emp.department === "string" ? emp.department.trim().toLowerCase() : "";
        if (!deptKey) continue;
        const fullName =
          [emp.first_name, emp.last_name].filter(Boolean).join(" ").trim() ||
          emp.email ||
          "Unnamed";
        const list = byDept.get(deptKey) ?? [];
        list.push({
          id: String(emp.id),
          name: fullName,
          email: emp.email || "—",
          title: emp.title || "Employee",
          status: emp.status || "Active",
        });
        byDept.set(deptKey, list);
      }

      setDepartments(
        (deptData ?? []).map((d) => {
          const deptName = String(d.name ?? "Untitled");
          return {
            id: String(d.id),
            name: deptName,
            head_name: d.head_name ?? d.head ?? null,
            open_roles: typeof d.open_roles === "number" ? d.open_roles : null,
            employees: byDept.get(deptName.trim().toLowerCase()) ?? [],
          };
        })
      );
    } catch (err) {
      console.error("Failed to load departments:", err);
      toast.error(err instanceof Error ? err.message : "Failed to load departments.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDepartments();
  }, []);

  const openCreateModal = () => {
    setEditingDept(null);
    setName("");
    setHeadName("");
    setOpenRoles("0");
    setOpen(true);
  };

  const openEditModal = (dept: DepartmentRow) => {
    setEditingDept(dept);
    setName(dept.name);
    setHeadName(dept.head_name ?? "");
    setOpenRoles(String(dept.open_roles ?? 0));
    setOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    try {
      setSaving(true);
      const payload = {
        name: name.trim(),
        head_name: headName.trim() || null,
        open_roles: Number.isFinite(Number(openRoles)) ? Number(openRoles) : 0,
      };

      if (editingDept) {
        const { error } = await supabase
          .from("departments")
          .update(payload)
          .eq("id", editingDept.id);
        if (error) throw error;
        toast.success("Department updated.");
      } else {
        const { error } = await supabase.from("departments").insert(payload);
        if (error) throw error;
        toast.success("Department added.");
      }

      setOpen(false);
      await loadDepartments();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to save department.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <OrganizationSection
      title="Departments"
      description="Manage organization structure and click a department to view its employees."
      action="Add department"
      onAction={openCreateModal}
    >
      {loading ? (
        <div className="rounded-xl border bg-card p-8 text-center text-sm text-muted-foreground">
          Loading departments...
        </div>
      ) : departments.length === 0 ? (
        <div className="rounded-xl border bg-card p-8 text-center text-sm text-muted-foreground">
          No departments found. Click "Add department" to create one.
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {departments.map((dept) => (
            <div
              key={dept.id}
              role="button"
              tabIndex={0}
              onClick={() => setSelectedDept(dept)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") setSelectedDept(dept);
              }}
              className="cursor-pointer rounded-xl border bg-card p-5 text-left shadow-sm transition hover:border-primary/50 hover:shadow-md"
            >
              <div className="flex items-start justify-between">
                <div>
                  <h2 className="font-semibold">{dept.name}</h2>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Department head: {dept.head_name || "Unassigned"}
                  </p>
                </div>
                <span className="rounded-full bg-primary/10 px-3 py-1 text-sm font-medium text-primary">
                  {dept.employees.length}
                </span>
              </div>
              <div className="mt-5 flex items-center justify-between border-t pt-4 text-sm">
                <span>
                  <span className="text-muted-foreground">Open roles:</span>{" "}
                  <strong className="ml-1">
                    {dept.open_roles != null ? dept.open_roles : "—"}
                  </strong>
                </span>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      openEditModal(dept);
                    }}
                    className="inline-flex items-center gap-1 rounded border px-2 py-1 text-xs font-medium hover:bg-muted"
                  >
                    <Pencil className="h-3 w-3" /> Edit
                  </button>
                  <span className="text-xs font-medium text-primary">View employees →</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <Dialog open={!!selectedDept} onOpenChange={(o) => !o && setSelectedDept(null)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>
              {selectedDept?.name} — Employees ({selectedDept?.employees.length ?? 0})
            </DialogTitle>
          </DialogHeader>
          {selectedDept && selectedDept.employees.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">
              No employees assigned to {selectedDept.name} yet.
            </p>
          ) : (
            <div className="max-h-96 overflow-y-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-left text-xs uppercase text-muted-foreground">
                    <th className="py-2 pr-4 font-medium">Name</th>
                    <th className="py-2 pr-4 font-medium">Title</th>
                    <th className="py-2 pr-4 font-medium">Email</th>
                    <th className="py-2 font-medium">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {selectedDept?.employees.map((emp) => (
                    <tr key={emp.id}>
                      <td className="py-2.5 pr-4 font-medium">{emp.name}</td>
                      <td className="py-2.5 pr-4 text-muted-foreground">{emp.title}</td>
                      <td className="py-2.5 pr-4 text-muted-foreground">{emp.email}</td>
                      <td className="py-2.5">
                        <span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-xs text-primary">
                          {emp.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingDept ? "Edit department" : "Add department"}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSave} className="space-y-4">
            <div>
              <label className="mb-1.5 block text-sm font-medium">Department name</label>
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Engineering"
                required
              />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium">Department head</label>
              <Input
                value={headName}
                onChange={(e) => setHeadName(e.target.value)}
                placeholder="e.g. Priya Desai"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium">Open roles</label>
              <Input
                type="number"
                min={0}
                value={openRoles}
                onChange={(e) => setOpenRoles(e.target.value)}
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={saving}>
                {saving ? "Saving..." : editingDept ? "Save changes" : "Create"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </OrganizationSection>
  );
}
