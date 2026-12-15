import { useEffect, useState } from "react";
import { Camera } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { EmployeeAvatar } from "@/components/employee/EmployeeAvatar";
import { toast } from "sonner";
import { ROLES, type Employee, type Role, type Status } from "@/lib/tenant-store";

type Draft = Omit<Employee, "id" | "joined" | "org"> & {
  password?: string;
  salary?: string | number;
  avatarFile?: File | null;
};
const empty: Draft = { firstName: "", lastName: "", email: "", password: "", phone: "", department: "Engineering", title: "", salary: "", role: "Employee", status: "Invited", avatarPath: null, avatarFile: null };
export const DEPTS = ["Engineering", "Design", "Sales", "HR", "Finance", "Operations"];

export function EmployeeSheet({ open, onOpenChange, initial, onSave }: { open: boolean; onOpenChange: (o: boolean) => void; initial?: Employee | undefined; onSave: (d: Draft) => void | Promise<void> }) {
  const [d, setD] = useState<Draft>(empty);
  const [photoPreview, setPhotoPreview] = useState("");
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    if (open) {
      setD(initial ? { ...initial, avatarFile: null } : empty);
    }
  }, [open, initial]);
  useEffect(() => {
    if (!d.avatarFile) {
      setPhotoPreview("");
      return;
    }
    const preview = URL.createObjectURL(d.avatarFile);
    setPhotoPreview(preview);
    return () => URL.revokeObjectURL(preview);
  }, [d.avatarFile]);
  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setD((p) => ({ ...p, [k]: v }));
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full overflow-y-auto sm:max-w-md">
        <SheetHeader><SheetTitle>{initial ? "Update Employee" : "Add Employee"}</SheetTitle></SheetHeader>
        <form className="mt-6 space-y-4 px-4 pb-6" onSubmit={async (e) => {
          e.preventDefault();
          if (saving) return;
          setSaving(true);
          try {
            await onSave(d);
          } finally {
            setSaving(false);
          }
        }}>
          <div className="flex items-center gap-4 rounded-xl border bg-muted/30 p-4">
            {photoPreview ? (
              <div className="employee-avatar employee-avatar-large">
                <img src={photoPreview} alt="Selected employee profile" />
              </div>
            ) : (
              <EmployeeAvatar
                name={`${d.firstName} ${d.lastName}`.trim()}
                avatarPath={d.avatarPath}
                className="employee-avatar-large"
              />
            )}
            <div className="min-w-0">
              <Label htmlFor="employee-photo">Employee photo</Label>
              <p className="mt-1 text-xs text-muted-foreground">JPG, PNG, or WebP · up to 5 MB</p>
              <label
                htmlFor="employee-photo"
                className="mt-2 inline-flex cursor-pointer items-center gap-2 rounded-lg border bg-background px-3 py-2 text-sm font-medium hover:bg-muted"
              >
                <Camera className="h-4 w-4" />
                {photoPreview || d.avatarPath ? "Change photo" : "Add photo"}
              </label>
              <input
                id="employee-photo"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="sr-only"
                onChange={(event) => {
                  const file = event.currentTarget.files?.[0] ?? null;
                  event.currentTarget.value = "";
                  if (!file) return;
                  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
                    toast.error("Choose a JPG, PNG, or WebP image.");
                    return;
                  }
                  if (file.size > 5 * 1024 * 1024) {
                    toast.error("Employee photos must be 5 MB or smaller.");
                    return;
                  }
                  set("avatarFile", file);
                }}
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5"><Label htmlFor="f">First Name</Label><Input id="f" required value={d.firstName} onChange={(e) => set("firstName", e.target.value)} placeholder="John" /></div>
            <div className="space-y-1.5"><Label htmlFor="l">Last Name</Label><Input id="l" required value={d.lastName} onChange={(e) => set("lastName", e.target.value)} placeholder="Doe" /></div>
          </div>
          <div className="space-y-1.5"><Label htmlFor="e">Email</Label><Input id="e" type="email" required value={d.email} onChange={(e) => set("email", e.target.value)} placeholder="john@company.com" /></div>
          {!initial && (
            <div className="space-y-1.5"><Label htmlFor="pw">Password</Label><Input id="pw" type="password" required minLength={6} value={d.password ?? ""} onChange={(e) => set("password", e.target.value)} placeholder="Min. 6 characters" /></div>
          )}
          <div className="space-y-1.5"><Label htmlFor="p">Phone</Label><Input id="p" value={d.phone} onChange={(e) => set("phone", e.target.value)} placeholder="+91 98765 43210" /></div>
          <div className="space-y-1.5"><Label htmlFor="t">Job title</Label><Input id="t" value={d.title} onChange={(e) => set("title", e.target.value)} placeholder="Software Engineer" /></div>
          <div className="space-y-1.5"><Label htmlFor="sal">Salary</Label><Input id="sal" type="number" min={0} value={d.salary ?? ""} onChange={(e) => set("salary", e.target.value)} placeholder="e.g. 60000" /></div>
          <div className="space-y-1.5"><Label>Department</Label>
            <Select value={d.department} onValueChange={(v) => set("department", v)}><SelectTrigger className="w-full"><SelectValue /></SelectTrigger><SelectContent>{DEPTS.map((x) => <SelectItem key={x} value={x}>{x}</SelectItem>)}</SelectContent></Select></div>
          <div className="space-y-1.5"><Label htmlFor="role">Role</Label><Input id="role" value={d.role} onChange={(e) => set("role", e.target.value as Role)} placeholder="e.g. Employee or Organization Admin" /></div>
          {initial && <div className="space-y-1.5"><Label>Status</Label>
            <Select value={d.status} onValueChange={(v) => set("status", v as Status)}><SelectTrigger className="w-full"><SelectValue /></SelectTrigger><SelectContent>{["Active", "Invited", "Suspended"].map((x) => <SelectItem key={x} value={x}>{x}</SelectItem>)}</SelectContent></Select></div>}
          <div className="flex gap-2 pt-2"><Button type="button" variant="outline" className="flex-1" onClick={() => onOpenChange(false)} disabled={saving}>Cancel</Button><Button type="submit" className="flex-1" disabled={saving}>{saving ? "Saving..." : initial ? "Save changes" : "Add Employee"}</Button></div>
        </form>
      </SheetContent>
    </Sheet>
  );
}
