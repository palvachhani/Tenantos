import { useEffect, useState } from "react";
import { Download, FileText, Upload } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/lib/auth-context";
import { useTenant } from "@/lib/tenant-store";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { supabase } from "@/lib/supabase";

type DocRow = {
  id: string;
  file_name: string;
  project_name: string;
  uploaded_by_name: string;
  file_size: string;
  file_url?: string | null;
  created_at: string;
};

type ProjectOption = {
  id: string;
  name: string;
};

export function EmployeeDocuments() {
  const { user } = useAuth();
  const { activeOrganizationId } = useTenant();
  const [docs, setDocs] = useState<DocRow[]>([]);
  const [projects, setProjects] = useState<ProjectOption[]>([]);
  const [selectedProjectId, setSelectedProjectId] = useState("");
  const [empName, setEmpName] = useState("Employee");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [note, setNote] = useState("");
  const [uploading, setUploading] = useState(false);

  const loadDocs = async () => {
    if (!user?.email) return;
    const { data: emp } = await supabase
      .from("employees")
      .select("id, first_name, last_name, email")
      .eq("email", user.email)
      .limit(1)
      .maybeSingle();

    if (emp) {
      setEmpName(
        [emp.first_name, emp.last_name].filter(Boolean).join(" ").trim() ||
          emp.email ||
          "Employee"
      );
    }

    const { data: myTasks } = emp?.id
      ? await supabase
          .from("employee_tasks")
          .select("project_id")
          .eq("employee_id", emp.id)
      : { data: [] };

    const projectIds = Array.from(
      new Set((myTasks ?? []).map((t) => t.project_id).filter(Boolean))
    );

    const { data: projData } = projectIds.length
      ? await supabase.from("projects").select("id, name").in("id", projectIds)
      : { data: [] };

    const projList = (projData ?? []).map((p) => ({
      id: String(p.id),
      name: String(p.name || "Project"),
    }));
    setProjects(projList);
    if (projList.length > 0 && !selectedProjectId) {
      setSelectedProjectId(projList[0].id);
    }

    const projMap = new Map(projList.map((p) => [p.id, p.name]));

    const { data: docData } = projectIds.length
      ? await supabase
          .from("project_documents")
          .select("*")
          .or(`project_id.in.(${projectIds.join(",")}),uploaded_by_email.eq.${user.email}`)
          .order("created_at", { ascending: false })
      : await supabase
          .from("project_documents")
          .select("*")
          .eq("uploaded_by_email", user.email)
          .order("created_at", { ascending: false });

    setDocs(
      (docData ?? []).map((d) => ({
        id: String(d.id),
        file_name: String(d.file_name || "Document"),
        project_name:
          (d.project_id && projMap.get(String(d.project_id))) || "Project",
        uploaded_by_name: String(d.uploaded_by_name || d.uploaded_by_email || "Teammate"),
        file_size: String(d.file_size || "—"),
        file_url: d.file_url ?? null,
        created_at: d.created_at
          ? new Date(d.created_at).toLocaleDateString()
          : "—",
      }))
    );
  };

  useEffect(() => {
    loadDocs();
  }, [user?.email]);

  const handleUploadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFile) {
      toast.error("Please choose a file first.");
      return;
    }

    try {
      setUploading(true);
      const sizeKb = `${Math.max(1, Math.round(selectedFile.size / 1024))} KB`;
      const reader = new FileReader();
      const dataUrl = await new Promise<string>((resolve) => {
        reader.onload = () => resolve(String(reader.result || ""));
        reader.readAsDataURL(selectedFile);
      });

      const { error } = await supabase.from("project_documents").insert({
        organization_id: activeOrganizationId,
        project_id: selectedProjectId || null,
        uploaded_by_email: user?.email ?? null,
        uploaded_by_name: empName,
        file_name: selectedFile.name,
        file_url: dataUrl,
        file_size: sizeKb,
      });
      if (error) {
        console.error("Upload document error:", error.message, error.details);
        throw new Error(error.message);
      }

      const projName =
        projects.find((p) => p.id === selectedProjectId)?.name || "General";
      await supabase.from("notifications").insert({
        title: `New document uploaded: ${selectedFile.name}`,
        message: `${empName} uploaded ${selectedFile.name} to ${projName}${
          note.trim() ? ` — Note: ${note.trim()}` : "."
        }`,
        audience: "Organization Admins",
      });

      toast.success(`Uploaded ${selectedFile.name} and notified Organization Admin.`);
      setSelectedFile(null);
      setNote("");
      await loadDocs();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to upload document.");
    } finally {
      setUploading(false);
    }
  };

  return (
    <>
      <div className="emp-page-heading">
        <div>
          <h1>Documents</h1>
          <p>Upload and share documents with your project teammates and Organization Admin.</p>
        </div>
      </div>

      <section className="emp-card mb-6 p-5">
        <form onSubmit={handleUploadSubmit} className="space-y-4">
          <div className="flex flex-wrap items-end gap-4">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-muted-foreground">
                Project
              </label>
              <Select
                value={selectedProjectId}
                onValueChange={setSelectedProjectId}
              >
                <SelectTrigger className="h-9 w-auto min-w-48 bg-background">
                  <SelectValue placeholder="General (no assigned project)" />
                </SelectTrigger>
                <SelectContent>
                  {projects.map((project) => (
                    <SelectItem key={project.id} value={project.id}>
                      {project.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <label className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-md border bg-background px-3 text-sm font-medium hover:bg-muted">
              <Upload size={15} />
              <span>{selectedFile ? selectedFile.name : "Choose file"}</span>
              <input
                type="file"
                className="hidden"
                onChange={(e) => setSelectedFile(e.target.files?.[0] ?? null)}
              />
            </label>
          </div>

          {selectedFile && (
            <div className="flex flex-wrap items-end gap-3">
              <div className="min-w-[240px] flex-1">
                <label className="mb-1.5 block text-xs font-medium text-muted-foreground">
                  Note for this document
                </label>
                <input
                  type="text"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Add a note for your team and Organization Admin..."
                  className="h-9 w-full rounded-md border bg-background px-3 text-sm"
                />
              </div>
              <button
                type="submit"
                disabled={uploading}
                className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground shadow-sm hover:bg-primary/90 disabled:opacity-50"
              >
                <Upload size={15} />
                <span>{uploading ? "Uploading..." : "Upload Document"}</span>
              </button>
            </div>
          )}
        </form>
      </section>

      <section className="emp-card emp-notifications-card">
        <div className="emp-notification-list">
          {docs.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">
              No project documents uploaded yet.
            </p>
          ) : (
            docs.map((doc) => (
              <article className="emp-notification-row" key={doc.id}>
                <span className="emp-notification-icon">
                  <FileText size={18} />
                </span>
                <div className="emp-notification-copy">
                  <strong>{doc.file_name}</strong>
                  <p>
                    {doc.project_name} · Uploaded by {doc.uploaded_by_name}
                  </p>
                  <small>
                    {doc.file_size} · {doc.created_at}
                  </small>
                </div>
                {doc.file_url && (
                  <a
                    href={doc.file_url}
                    download={doc.file_name}
                    className="emp-mark-read inline-flex items-center gap-1"
                  >
                    <Download size={14} /> Download
                  </a>
                )}
              </article>
            ))
          )}
        </div>
      </section>
    </>
  );
}
