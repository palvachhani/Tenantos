import { useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import { Camera, LoaderCircle, UserRound } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/lib/auth-context";
import { supabase } from "@/lib/supabase";
import type { Employee } from "@/lib/tenant-store";

type EmployeeProfileProps = {
  employee: Employee | null;
  onSave: (patch: Partial<Employee>) => Promise<void>;
};

export function EmployeeProfile({ employee, onSave }: EmployeeProfileProps) {
  const { user } = useAuth();
  const [saving, setSaving] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [photoUrl, setPhotoUrl] = useState("");
  const [photoPath, setPhotoPath] = useState("");

  const savedPhotoPath =
    typeof user?.user_metadata?.["avatar_path"] === "string"
      ? user.user_metadata["avatar_path"]
      : employee?.avatarPath || "";

  useEffect(() => {
    let active = true;

    if (!savedPhotoPath) {
      setPhotoPath("");
      setPhotoUrl("");
      return () => {
        active = false;
      };
    }

    const loadPhoto = async () => {
      const { data, error } = await supabase.storage
        .from("employee-avatars")
        .createSignedUrl(savedPhotoPath, 60 * 60);
      if (error) {
        console.error("Failed to load employee profile photo:", error);
        if (active) toast.error("Could not load your profile photo.");
        return;
      }
      if (active) {
        setPhotoPath(savedPhotoPath);
        setPhotoUrl(data.signedUrl);
      }
    };

    void loadPhoto();
    return () => {
      active = false;
    };
  }, [savedPhotoPath]);

  async function handlePhotoChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = "";
    if (!file) return;

    if (!user || !employee) {
      toast.error("Sign in to add a profile photo.");
      return;
    }
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      toast.error("Choose a JPG, PNG, or WebP image.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error("Profile photos must be 5 MB or smaller.");
      return;
    }

    const extensionByType: Record<string, string> = {
      "image/jpeg": "jpg",
      "image/png": "png",
      "image/webp": "webp",
    };
    if (!employee.organizationId) {
      toast.error("Your employee profile is not linked to an organization.");
      return;
    }

    const nextPath = `${employee.organizationId}/${employee.id}/profile-${Date.now()}.${extensionByType[file.type]}`;
    setUploadingPhoto(true);
    let photoUploaded = false;
    let employeePhotoSaved = false;

    try {
      const { error: uploadError } = await supabase.storage
        .from("employee-avatars")
        .upload(nextPath, file, {
          contentType: file.type,
          upsert: false,
        });
      if (uploadError) throw uploadError;
      photoUploaded = true;

      const { data: signedUrlData, error: signedUrlError } = await supabase.storage
        .from("employee-avatars")
        .createSignedUrl(nextPath, 60 * 60);
      if (signedUrlError) throw signedUrlError;

      await onSave({ avatarPath: nextPath });
      employeePhotoSaved = true;

      const { error: metadataError } = await supabase.auth.updateUser({
        data: { avatar_path: nextPath },
      });
      if (metadataError) throw metadataError;

      if (photoPath && photoPath !== nextPath) {
        const { error: removeError } = await supabase.storage
          .from("employee-avatars")
          .remove([photoPath]);
        if (removeError) {
          console.error("Failed to remove the previous employee profile photo:", removeError);
        }
      }

      setPhotoPath(nextPath);
      setPhotoUrl(signedUrlData.signedUrl);
      toast.success("Profile photo updated.");
    } catch (error) {
      if (employeePhotoSaved) {
        try {
          await onSave({ avatarPath: employee.avatarPath || null });
        } catch (rollbackError) {
          console.error("Failed to restore employee photo link:", rollbackError);
        }
      }
      if (photoUploaded) {
        const { error: cleanupError } = await supabase.storage
          .from("employee-avatars")
          .remove([nextPath]);
        if (cleanupError) {
          console.error("Failed to clean up an unlinked employee photo:", cleanupError);
        }
      }
      console.error("Failed to upload employee profile photo:", error);
      toast.error(error instanceof Error ? error.message : "Could not upload your profile photo.");
    } finally {
      setUploadingPhoto(false);
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!employee) return;

    const formData = new FormData(event.currentTarget);
    const patch = {
      firstName: String(formData.get("firstName") || "").trim(),
      lastName: String(formData.get("lastName") || "").trim(),
      phone: String(formData.get("phone") || "").trim(),
    };

    setSaving(true);
    try {
      await onSave(patch);
      toast.success("Profile updated");
    } catch (error) {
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
          <div className="emp-profile-photo">
            <div className="emp-profile-photo-preview">
              {photoUrl ? (
                <img src={photoUrl} alt={`${employee.firstName} ${employee.lastName}`} />
              ) : (
                <UserRound size={32} aria-hidden="true" />
              )}
            </div>
            <div className="emp-profile-photo-details">
              <strong>Profile photo</strong>
              <span>JPG, PNG, or WebP · up to 5 MB</span>
              <label className="emp-outline-btn emp-profile-photo-button">
                {uploadingPhoto ? (
                  <LoaderCircle size={15} className="animate-spin" aria-hidden="true" />
                ) : (
                  <Camera size={15} aria-hidden="true" />
                )}
                {uploadingPhoto ? "Uploading..." : photoUrl ? "Change photo" : "Add photo"}
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  aria-label="Add or change profile photo"
                  disabled={uploadingPhoto}
                  onChange={handlePhotoChange}
                />
              </label>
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
