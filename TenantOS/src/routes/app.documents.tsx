import { createFileRoute } from "@tanstack/react-router";
import { Download, FileText, Search } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { supabase } from "@/lib/supabase";
import { OrganizationSection } from "@/pages/organization/OrganizationSection";

export const Route = createFileRoute("/app/documents")({ component: Documents });

type OrgDocRow = {
  id: string;
  file_name: string;
  project_name: string;
  uploaded_by: string;
  file_size: string;
  file_url?: string | null;
  created_at: string;
};

function Documents() {
  const [docs, setDocs] = useState<OrgDocRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");

  const loadDocuments = async () => {
    try {
      setLoading(true);
      const [{ data: docData, error: docError }, { data: projData }] = await Promise.all([
        supabase
          .from("project_documents")
          .select("*")
          .order("created_at", { ascending: false }),
        supabase.from("projects").select("id, name"),
      ]);

      if (docError) throw docError;

      const projMap = new Map<string, string>();
      for (const p of projData ?? []) {
        projMap.set(String(p.id), String(p.name || "Project"));
      }

      setDocs(
        (docData ?? []).map((d) => ({
          id: String(d.id),
          file_name: String(d.file_name || "Document"),
          project_name:
            (d.project_id && projMap.get(String(d.project_id))) || "General",
          uploaded_by: String(d.uploaded_by_name || d.uploaded_by_email || "Employee"),
          file_size: String(d.file_size || "—"),
          file_url: d.file_url ?? null,
          created_at: d.created_at
            ? new Date(d.created_at).toLocaleDateString()
            : "—",
        }))
      );
    } catch (err) {
      console.error("Failed to load documents:", err);
      toast.error(err instanceof Error ? err.message : "Failed to load documents.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDocuments();
  }, []);

  const filteredDocs = docs.filter((d) =>
    `${d.file_name} ${d.project_name} ${d.uploaded_by}`
      .toLowerCase()
      .includes(q.toLowerCase())
  );

  return (
    <OrganizationSection
      title="Documents"
      description="View and download documents uploaded by employees across projects."
      action="Refresh"
      onAction={loadDocuments}
    >
      <div className="mb-4 relative max-w-sm">
        <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
        <Input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search documents, projects, or employees..."
          className="bg-card pl-9"
        />
      </div>

      <div className="overflow-x-auto rounded-xl border bg-card">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b text-left text-xs uppercase text-muted-foreground">
              {["Document", "Project", "Uploaded by", "Size", "Date", "Action"].map((h) => (
                <th key={h} className="px-5 py-4 font-medium">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={6} className="px-5 py-8 text-center text-muted-foreground">
                  Loading documents...
                </td>
              </tr>
            ) : filteredDocs.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-5 py-8 text-center text-muted-foreground">
                  {docs.length === 0
                    ? "No documents uploaded by employees yet."
                    : "No documents match your search."}
                </td>
              </tr>
            ) : (
              filteredDocs.map((d) => (
                <tr key={d.id} className="border-b last:border-0">
                  <td className="px-5 py-4 font-medium">
                    <span className="inline-flex items-center gap-2">
                      <FileText className="h-4 w-4 text-primary" />
                      {d.file_name}
                    </span>
                  </td>
                  <td className="px-5 py-4">{d.project_name}</td>
                  <td className="px-5 py-4">{d.uploaded_by}</td>
                  <td className="px-5 py-4">{d.file_size}</td>
                  <td className="px-5 py-4 text-muted-foreground">{d.created_at}</td>
                  <td className="px-5 py-4">
                    {d.file_url ? (
                      <a
                        href={d.file_url}
                        download={d.file_name}
                        className="inline-flex items-center gap-1 rounded border px-2.5 py-1 text-xs font-medium hover:bg-muted"
                      >
                        <Download className="h-3.5 w-3.5" /> Download
                      </a>
                    ) : (
                      <span className="text-xs text-muted-foreground">—</span>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </OrganizationSection>
  );
}
