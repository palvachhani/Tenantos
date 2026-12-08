import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { OrganizationSection } from "@/pages/organization/OrganizationSection";
import { supabase } from "@/lib/supabase";
import { useTenant } from "@/lib/tenant-store";

export const Route = createFileRoute("/app/departments")({ component: Departments });

type Department = {
  id: string;
  name: string;
};

const demoDepartments = [
  { id: "demo-engineering", name: "Engineering", sampleCount: 42 },
  { id: "demo-product", name: "Product", sampleCount: 18 },
  { id: "demo-marketing", name: "Marketing", sampleCount: 15 },
  { id: "demo-people", name: "People & Culture", sampleCount: 9 },
];

function Departments() {
  const { activeOrganizationId, employees } = useTenant();
  const [departments, setDepartments] = useState<Department[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [name, setName] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;

    async function loadDepartments() {
      if (!activeOrganizationId) {
        setDepartments([]);
        setErrorMessage("No active organization is selected.");
        setLoading(false);
        return;
      }

      setLoading(true);
      setErrorMessage(null);
      const { data, error } = await supabase
        .from("departments")
        .select("id, name")
        .eq("organization_id", activeOrganizationId)
        .order("name");

      if (!active) return;
      if (error) {
        setErrorMessage(error.message);
      } else {
        setDepartments(data ?? []);
      }
      setLoading(false);
    }

    void loadDepartments();
    return () => {
      active = false;
    };
  }, [activeOrganizationId]);

  const demoPreview = !loading && departments.length === 0;
  const displayedDepartments = demoPreview ? demoDepartments : departments;

  async function createDepartment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!activeOrganizationId) {
      toast.error("No active organization is selected.");
      return;
    }

    setSaving(true);
    const { data, error } = await supabase
      .from("departments")
      .insert({
        organization_id: activeOrganizationId,
        name: name.trim(),
      })
      .select("id, name")
      .single();
    setSaving(false);

    if (error) {
      toast.error(`Could not add department: ${error.message}`);
      return;
    }

    setDepartments((current) => [...current, data].sort((a, b) => a.name.localeCompare(b.name)));
    setName("");
    setDialogOpen(false);
    toast.success("Department added.");
  }

  return (
    <>
      <OrganizationSection
        title="Departments"
        description="Manage your organization structure and teams."
        action="Add department"
        onAction={() => setDialogOpen(true)}
      >
        {errorMessage && <p role="alert" className="mb-4 text-sm text-destructive">{errorMessage}</p>}
        {loading ? (
          <p role="status" className="text-sm text-muted-foreground">Loading departments…</p>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {displayedDepartments.map((department) => {
              const count = demoPreview
                ? department.sampleCount
                : employees.filter((employee) => employee.department === department.name).length;
              return (
                <section key={department.id} className="rounded-xl border bg-card p-5 shadow-sm">
                  <div className="flex items-start justify-between">
                    <div>
                      <h2 className="font-semibold">{department.name}</h2>
                      <p className="mt-1 text-sm text-muted-foreground">
                        Organization department
                      </p>
                    </div>
                    <span className="rounded-full bg-primary/10 px-3 py-1 text-sm font-medium text-primary">{count}</span>
                  </div>
                  <p className="mt-5 border-t pt-4 text-sm text-muted-foreground">Employees in department</p>
                </section>
              );
            })}
          </div>
        )}
      </OrganizationSection>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Add department</DialogTitle></DialogHeader>
          <form onSubmit={createDepartment} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="department-name">Department name</Label>
              <Input id="department-name" value={name} onChange={(event) => setName(event.target.value)} required maxLength={100} />
            </div>
            <Button type="submit" disabled={saving || !name.trim()} className="w-full">
              {saving ? "Saving…" : "Add department"}
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
