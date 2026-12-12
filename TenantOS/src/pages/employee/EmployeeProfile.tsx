import { useEffect, useState, type FormEvent } from "react";
import { ImagePlus } from "lucide-react";
import { toast } from "sonner";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useAuth } from "@/lib/auth-context";
import { supabase } from "@/lib/supabase";
import type { Employee } from "@/lib/tenant-store";

type EmployeeProfileProps = {
  employee: Employee | null;
  onSave: (patch: Partial<Employee>) => Promise<void>;
};

export function EmployeeProfile({ employee, onSave }: EmployeeProfileProps) {
  const [saving, setSaving] = useState(false);
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(employee?.photoUrl ?? null);
  const { user } = useAuth();

  useEffect(() => {
    if (!photoFile) {
      setPhotoPreview(employee?.photoUrl ?? null);
      return;
    }

    const previewUrl = URL.createObjectURL(photoFile);
    setPhotoPreview(previewUrl);
    return () => URL.revokeObjectURL(previewUrl);
  }, [employee?.photoUrl, photoFile]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!employee) return;

    const formData = new FormData(event.currentTarget);
    const patch: Partial<Employee> = {
      firstName: String(formData.get("firstName") || "").trim(),
      lastName: String(formData.get("lastName") || "").trim(),
      phone: String(formData.get("phone") || "").trim(),
    };

    setSaving(true);
    let uploadedPath: string | null = null;
    let saved = false;
    try {
      if (photoFile) {
        if (!employee.organizationId || !user?.id || employee.authUserId !== user.id) {
          throw new Error("Your employee account is not linked correctly. Ask your organization admin for help.");
        }
        if (!["image/jpeg", "image/png", "image/webp"].includes(photoFile.type)) {
          throw new Error("Choose a JPG, PNG, or WebP photo.");
        }
        if (photoFile.size > 5 * 1024 * 1024) {
          throw new Error("The photo must be 5 MB or smaller.");
        }

        const extension = photoFile.type === "image/jpeg" ? "jpg" : photoFile.type.split("/")[1];
        uploadedPath = `${employee.organizationId}/${user.id}/${crypto.randomUUID()}.${extension}`;
        const { error: uploadError } = await supabase.storage
          .from("employee-photos")
          .upload(uploadedPath, photoFile, { contentType: photoFile.type });
        if (uploadError) throw uploadError;
        patch.photoPath = uploadedPath;
      }

      await onSave(patch);
      saved = true;
      if (
        uploadedPath &&
        employee.photoPath?.startsWith(`${employee.organizationId}/${user?.id}/`)
      ) {
        const { error: removeError } = await supabase.storage
          .from("employee-photos")
          .remove([employee.photoPath]);
        if (removeError) console.error("Failed to remove replaced profile photo:", removeError);
      }
      setPhotoFile(null);
      toast.success("Profile updated");
    } catch (error) {
      if (uploadedPath && !saved) {
        const { error: cleanupError } = await supabase.storage
          .from("employee-photos")
          .remove([uploadedPath]);
        if (cleanupError) console.error("Failed to clean up employee profile photo:", cleanupError);
      }
      toast.error(error instanceof Error ? error.message : "Could not update your profile");
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="emp-card">
      <h2>Personal information</h2>
      <p>Keep your contact details up to date.</p>
      {!employee ? (
        <div className="emp-empty-state">
          <strong>No employee profile found</strong>
          <p>Your signed-in account does not match an employee record.</p>
        </div>
      ) : (
        <form onSubmit={handleSubmit}>
          <div className="mb-6 flex items-center gap-4">
            <Avatar className="emp-profile-avatar">
              <AvatarImage src={photoPreview ?? undefined} alt={`${employee.firstName} ${employee.lastName}`} className="object-cover" />
              <AvatarFallback>{employee.firstName[0]}{employee.lastName[0]}</AvatarFallback>
            </Avatar>
            <div>
              <label className="emp-primary-btn inline-flex cursor-pointer items-center gap-2">
                <ImagePlus size={16} aria-hidden="true" />
                {photoPreview ? "Change photo" : "Add photo"}
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  className="sr-only"
                  disabled={saving}
                  onChange={(event) => setPhotoFile(event.currentTarget.files?.[0] ?? null)}
                />
              </label>
              <p className="mt-2 text-sm text-muted-foreground">JPG, PNG or WebP, up to 5 MB</p>
            </div>
          </div>
          <div className="emp-form-grid">
            <label>
              First name
              <input name="firstName" defaultValue={employee.firstName} required />
            </label>
            <label>
              Last name
              <input name="lastName" defaultValue={employee.lastName} required />
            </label>
            <label>
              Work email
              <input value={employee.email} readOnly />
            </label>
            <label>
              Phone
              <input name="phone" type="tel" defaultValue={employee.phone} />
            </label>
            <label>
              Department
              <input value={employee.department || "Not set"} readOnly />
            </label>
            <label>
              Job title
              <input value={employee.title || "Not set"} readOnly />
            </label>
          </div>
          <button className="emp-primary-btn" type="submit" disabled={saving}>
            {saving ? "Saving…" : "Save changes"}
          </button>
        </form>
      )}
    </section>
  );
}
