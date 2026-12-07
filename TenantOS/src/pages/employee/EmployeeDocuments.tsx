import { useRef, useState, type ChangeEvent } from "react";
import { Download, FileText, FolderOpen, Search, Upload } from "lucide-react";
import { toast } from "sonner";
import { EmployeeDemoNotice } from "@/components/employee/EmployeeDemoNotice";

type DocumentItem = {
  name: string;
  category: string;
  updated: string;
  size: string;
  status: string;
};

const starterDocuments: DocumentItem[] = [
  { name: "Employee handbook", category: "Policies", updated: "Dec 2, 2026", size: "2.4 MB", status: "Available" },
  { name: "Code of conduct", category: "Policies", updated: "Nov 24, 2026", size: "860 KB", status: "Available" },
  { name: "Benefits overview", category: "Benefits", updated: "Nov 12, 2026", size: "1.1 MB", status: "Available" },
  { name: "Remote work guidelines", category: "Policies", updated: "Oct 30, 2026", size: "540 KB", status: "Available" },
  { name: "Emergency contacts", category: "Personal", updated: "Oct 18, 2026", size: "PDF · Private", status: "Action needed" },
];

export function EmployeeDocuments() {
  const [documents, setDocuments] = useState(starterDocuments);
  const [query, setQuery] = useState("");
  const fileInput = useRef<HTMLInputElement>(null);
  const filtered = documents.filter((document) =>
    `${document.name} ${document.category}`.toLowerCase().includes(query.toLowerCase()),
  );

  function addLocalFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    setDocuments((current) => [
      { name: file.name, category: "My uploads", updated: "Just now", size: "Local file", status: "Local only" },
      ...current,
    ]);
    toast.success("Added to this demo view. The file was not uploaded to the company.");
    event.target.value = "";
  }

  return (
    <>
      <div className="emp-page-heading">
        <div><h1>Documents</h1><p>Find company resources and keep important files organized.</p></div>
        <button className="emp-primary-btn" type="button" onClick={() => fileInput.current?.click()}><Upload size={16} /> Add a file</button>
        <input ref={fileInput} className="emp-visually-hidden" type="file" onChange={addLocalFile} />
      </div>
      <EmployeeDemoNotice />

      <div className="emp-document-summary">
        <div><FolderOpen size={20} /><span><strong>{documents.length}</strong> documents</span></div>
        <p>Shared resources and employee files · sample library</p>
      </div>

      <section className="emp-card emp-table-card">
        <div className="emp-document-toolbar">
          <div><h2>All documents</h2><p>Browse shared files by name or category.</p></div>
          <label className="emp-search"><Search size={16} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search documents" /></label>
        </div>
        <div className="emp-table-wrap">
          <table className="emp-table emp-document-table">
            <thead><tr><th>Document</th><th>Category</th><th>Last updated</th><th>File size</th><th>Status</th><th /></tr></thead>
            <tbody>{filtered.map((document) => (
              <tr key={`${document.name}-${document.updated}`}>
                <td><div className="emp-document-name"><span><FileText size={18} /></span><strong>{document.name}</strong></div></td>
                <td>{document.category}</td><td>{document.updated}</td><td>{document.size}</td>
                <td><span className={`emp-status ${document.status === "Action needed" ? "warning" : "success"}`}>{document.status}</span></td>
                <td><button className="emp-icon-btn" type="button" aria-label={`Download ${document.name}`} onClick={() => toast.info("Document downloads are not connected in this demo.")}><Download size={16} /></button></td>
              </tr>
            ))}</tbody>
          </table>
          {filtered.length === 0 && <div className="emp-no-results">No documents match your search.</div>}
        </div>
      </section>
    </>
  );
}
