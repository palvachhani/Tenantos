import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { OrganizationSection } from "@/pages/organization/OrganizationSection";
import { supabase } from "@/lib/supabase";
import { useTenant } from "@/lib/tenant-store";

export const Route = createFileRoute("/app/recruitment")({ component: Recruitment });

type JobPosting = {
  id: string;
  title: string;
  department: string;
  status: string;
  employment_type: string;
  created_at: string;
};

const demoJobs: JobPosting[] = [
  { id: "demo-job-1", title: "Frontend Engineer", department: "Engineering", status: "Open", employment_type: "Full-time", created_at: "2026-12-02T09:00:00Z" },
  { id: "demo-job-2", title: "People Operations Specialist", department: "People & Culture", status: "Open", employment_type: "Full-time", created_at: "2026-11-28T09:00:00Z" },
  { id: "demo-job-3", title: "Product Designer", department: "Product", status: "On hold", employment_type: "Contract", created_at: "2026-11-20T09:00:00Z" },
];

function Recruitment() {
  const { activeOrganizationId } = useTenant();
  const [jobs, setJobs] = useState<JobPosting[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    async function loadJobs() {
      if (!activeOrganizationId) {
        setJobs([]);
        setErrorMessage("No active organization is selected.");
        setLoading(false);
        return;
      }

      setLoading(true);
      setErrorMessage(null);
      const { data, error } = await supabase
        .from("job_postings")
        .select("id, title, department, status, employment_type, created_at")
        .eq("organization_id", activeOrganizationId)
        .order("created_at", { ascending: false });

      if (!active) return;
      if (error) setErrorMessage(error.message);
      else setJobs(data ?? []);
      setLoading(false);
    }

    void loadJobs();
    return () => {
      active = false;
    };
  }, [activeOrganizationId]);

  const demoPreview = !loading && jobs.length === 0;
  const displayedJobs = demoPreview ? demoJobs : jobs;

  async function createJob(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!activeOrganizationId) {
      toast.error("No active organization is selected.");
      return;
    }
    const formData = new FormData(event.currentTarget);
    const title = String(formData.get("title") ?? "").trim();
    const department = String(formData.get("department") ?? "").trim();
    const employmentType = String(formData.get("employmentType") ?? "Full-time");

    setSaving(true);
    const { data, error } = await supabase
      .from("job_postings")
      .insert({
        organization_id: activeOrganizationId,
        title,
        department,
        employment_type: employmentType,
        status: "Open",
      })
      .select("id, title, department, status, employment_type, created_at")
      .single();
    setSaving(false);

    if (error) {
      toast.error(`Could not post job: ${error.message}`);
      return;
    }
    setJobs((current) => [data, ...current]);
    setDialogOpen(false);
    toast.success("Job posting created.");
  }

  return (
    <>
      <OrganizationSection
        title="Recruitment"
        description="Manage open roles across your organization."
        action="Post a job"
        onAction={() => setDialogOpen(true)}
      >
        {errorMessage && <p role="alert" className="mb-4 text-sm text-destructive">{errorMessage}</p>}
        <div className="mb-6 grid gap-4 sm:grid-cols-4">
          {[
            [String(displayedJobs.filter((job) => job.status === "Open").length), "Open roles"],
            [String(displayedJobs.length), "Total job postings"],
            ["0", "Candidates"],
            ["0", "Interviews"],
          ].map(([value, label]) => (
            <div key={label} className="rounded-xl border bg-card p-5">
              <p className="text-2xl font-semibold">{value}</p>
              <p className="mt-1 text-sm text-muted-foreground">{label}</p>
            </div>
          ))}
        </div>
        {loading ? (
          <p role="status" className="text-sm text-muted-foreground">Loading job postings…</p>
        ) : (
          <div className="grid gap-4 lg:grid-cols-2">
            {displayedJobs.map((job) => (
              <section key={job.id} className="rounded-xl border bg-card p-5">
                <div className="flex justify-between gap-4">
                  <div><h2 className="font-semibold">{job.title}</h2><p className="mt-1 text-sm text-muted-foreground">{job.department} · {job.employment_type}</p></div>
                  <span className="h-fit rounded-full bg-primary/10 px-2.5 py-1 text-xs text-primary">{job.status}</span>
                </div>
                <p className="mt-4 border-t pt-3 text-xs text-muted-foreground">Posted {new Date(job.created_at).toLocaleDateString()}</p>
              </section>
            ))}
          </div>
        )}
      </OrganizationSection>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Post a job</DialogTitle></DialogHeader>
          <form onSubmit={createJob} className="space-y-4">
            <div className="space-y-2"><Label htmlFor="job-title">Job title</Label><Input id="job-title" name="title" required maxLength={120} /></div>
            <div className="space-y-2"><Label htmlFor="job-department">Department</Label><Input id="job-department" name="department" required maxLength={100} /></div>
            <div className="space-y-2">
              <Label>Employment type</Label>
              <Select name="employmentType" defaultValue="Full-time">
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="Full-time">Full-time</SelectItem>
                  <SelectItem value="Part-time">Part-time</SelectItem>
                  <SelectItem value="Contract">Contract</SelectItem>
                  <SelectItem value="Internship">Internship</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <Button type="submit" disabled={saving} className="w-full">{saving ? "Posting…" : "Create job posting"}</Button>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
