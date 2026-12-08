import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { OrganizationSection } from "@/pages/organization/OrganizationSection";
import { supabase } from "@/lib/supabase";
import { useTenant } from "@/lib/tenant-store";

export const Route = createFileRoute("/app/tasks")({ component: Tasks });

type Project = {
  id: string;
  name: string;
  status: string;
  due_date: string | null;
  description: string | null;
};

const demoProjects: Project[] = [
  {
    id: "demo-employee-portal",
    name: "Employee Portal Refresh",
    status: "In progress",
    due_date: "2027-01-15",
    description: "Improve onboarding, profile management, and self-service workflows.",
  },
  {
    id: "demo-analytics",
    name: "Operations Analytics",
    status: "Planning",
    due_date: "2027-02-01",
    description: "Build a shared view of team capacity and delivery milestones.",
  },
  {
    id: "demo-knowledge-base",
    name: "Knowledge Base",
    status: "On hold",
    due_date: null,
    description: "Collect internal guides and frequently asked questions.",
  },
];

function Tasks() {
  const { activeOrganizationId } = useTenant();
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    async function loadProjects() {
      if (!activeOrganizationId) {
        setProjects([]);
        setErrorMessage("No active organization is selected.");
        setLoading(false);
        return;
      }

      setLoading(true);
      setErrorMessage(null);
      const { data, error } = await supabase
        .from("projects")
        .select("id, name, status, due_date, description")
        .eq("organization_id", activeOrganizationId)
        .order("created_at", { ascending: false });

      if (!active) return;
      if (error) setErrorMessage(error.message);
      else setProjects(data ?? []);
      setLoading(false);
    }

    void loadProjects();
    return () => {
      active = false;
    };
  }, [activeOrganizationId]);

  const demoPreview = !loading && projects.length === 0;
  const displayedProjects = demoPreview ? demoProjects : projects;

  async function createProject(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!activeOrganizationId) {
      toast.error("No active organization is selected.");
      return;
    }

    const formData = new FormData(event.currentTarget);
    const name = String(formData.get("name") ?? "").trim();
    const dueDate = String(formData.get("dueDate") ?? "");
    const description = String(formData.get("description") ?? "").trim();
    const status = String(formData.get("status") ?? "Planning");

    setSaving(true);
    const { data, error } = await supabase
      .from("projects")
      .insert({
        organization_id: activeOrganizationId,
        name,
        status,
        due_date: dueDate || null,
        description: description || null,
      })
      .select("id, name, status, due_date, description")
      .single();
    setSaving(false);

    if (error) {
      toast.error(`Could not create project: ${error.message}`);
      return;
    }

    setProjects((current) => [data, ...current]);
    setDialogOpen(false);
    toast.success("Project created.");
  }

  return (
    <>
      <OrganizationSection
        title="Tasks & Projects"
        description="Track projects, deadlines and team progress."
        action="New project"
        onAction={() => setDialogOpen(true)}
      >
        {errorMessage && <p role="alert" className="mb-4 text-sm text-destructive">{errorMessage}</p>}
        {loading ? (
          <p role="status" className="text-sm text-muted-foreground">Loading projects…</p>
        ) : (
          <div className="grid gap-4 lg:grid-cols-2">
            {displayedProjects.map((project) => (
              <section key={project.id} className="rounded-xl border bg-card p-5">
                <div className="flex justify-between gap-4">
                  <div>
                    <h2 className="font-semibold">{project.name}</h2>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {project.due_date ? `Due ${new Date(`${project.due_date}T12:00:00`).toLocaleDateString()}` : "No due date"}
                    </p>
                    {project.description && <p className="mt-2 text-sm text-muted-foreground">{project.description}</p>}
                  </div>
                  <span className="h-fit rounded-full bg-muted px-2.5 py-1 text-xs">{project.status}</span>
                </div>
              </section>
            ))}
          </div>
        )}
      </OrganizationSection>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>New project</DialogTitle></DialogHeader>
          <form onSubmit={createProject} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="project-name">Project name</Label>
              <Input id="project-name" name="name" required maxLength={150} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="project-due-date">Due date</Label>
              <Input id="project-due-date" name="dueDate" type="date" />
            </div>
            <div className="space-y-2">
              <Label>Status</Label>
              <Select name="status" defaultValue="Planning">
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="Planning">Planning</SelectItem>
                  <SelectItem value="In progress">In progress</SelectItem>
                  <SelectItem value="On hold">On hold</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="project-description">Description</Label>
              <Textarea id="project-description" name="description" rows={3} />
            </div>
            <Button type="submit" disabled={saving} className="w-full">{saving ? "Creating…" : "Create project"}</Button>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
