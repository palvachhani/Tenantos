import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState, type ChangeEvent } from "react";
import { Building2, Camera, LoaderCircle, Save } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/tenant/StatusBadge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/lib/auth-context";
import { useTenant } from "@/lib/tenant-store";
import { uploadOrganizationLogo } from "@/lib/org-logo";

export const Route = createFileRoute("/app/profile")({
  head: () => ({ meta: [{ title: "Profile & Settings — TenantOS" }] }),
  component: ProfilePage,
});

const ALLOWED_IMAGE_TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

function ProfilePage() {
  const { user } = useAuth();
  const { role, activeOrganizationId } = useTenant();
  const [displayName, setDisplayName] = useState(
    user?.user_metadata?.["full_name"] || "Super Admin"
  );
  const [saving, setSaving] = useState(false);

  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [photoPath, setPhotoPath] = useState("");
  const [photoUrl, setPhotoUrl] = useState("");

  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [logoPath, setLogoPath] = useState("");
  const [logoUrl, setLogoUrl] = useState("");

  const savedPhotoPath =
    typeof user?.user_metadata?.["avatar_path"] === "string"
      ? user.user_metadata["avatar_path"]
      : "";
  const savedLogoPath =
    typeof user?.user_metadata?.["company_logo_path"] === "string"
      ? user.user_metadata["company_logo_path"]
      : "";

  useEffect(() => {
    let active = true;
    if (!savedPhotoPath) {
      setPhotoPath("");
      setPhotoUrl("");
      return;
    }
    const loadPhoto = async () => {
      const { data, error } = await supabase.storage
        .from("employee-avatars")
        .createSignedUrl(savedPhotoPath, 60 * 60);
      if (error) {
        console.error("Failed to load profile photo:", error);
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

  useEffect(() => {
    let active = true;
    if (!savedLogoPath) {
      setLogoPath("");
      setLogoUrl("");
      return;
    }
    const loadLogo = async () => {
      const { data, error } = await supabase.storage
        .from("employee-avatars")
        .createSignedUrl(savedLogoPath, 60 * 60);
      if (error) {
        console.error("Failed to load company logo:", error);
        return;
      }
      if (active) {
        setLogoPath(savedLogoPath);
        setLogoUrl(data.signedUrl);
      }
    };
    void loadLogo();
    return () => {
      active = false;
    };
  }, [savedLogoPath]);

  const uploadImage = async (
    event: ChangeEvent<HTMLInputElement>,
    kind: "avatar" | "logo"
  ) => {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = "";
    if (!file) return;

    if (!user) {
      toast.error("Sign in to upload an image.");
      return;
    }
    const ext = ALLOWED_IMAGE_TYPES[file.type];
    if (!ext) {
      toast.error("Choose a JPG, PNG, or WebP image.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error("Images must be 5 MB or smaller.");
      return;
    }

    const folder = kind === "avatar" ? user.id : activeOrganizationId || user.id;
    const setBusy = kind === "avatar" ? setUploadingPhoto : setUploadingLogo;
    const previousPath = kind === "avatar" ? photoPath : logoPath;

    setBusy(true);
    try {
      let nextPath: string;
      let signedUrl: string;

      if (kind === "logo") {
        const result = await uploadOrganizationLogo(folder, file, ext);
        nextPath = result.path;
        signedUrl = result.signedUrl;
      } else {
        nextPath = `${folder}/${user.id}/profile-${Date.now()}.${ext}`;
        const { error: uploadError } = await supabase.storage
          .from("employee-avatars")
          .upload(nextPath, file, {
            contentType: file.type,
            upsert: false,
          });
        if (uploadError) throw uploadError;

        const { data: signedUrlData, error: signedUrlError } = await supabase.storage
          .from("employee-avatars")
          .createSignedUrl(nextPath, 60 * 60);
        if (signedUrlError) throw signedUrlError;
        signedUrl = signedUrlData.signedUrl;
      }

      const metadataKey = kind === "avatar" ? "avatar_path" : "company_logo_path";
      const { error: metadataError } = await supabase.auth.updateUser({
        data: { [metadataKey]: nextPath },
      });
      if (metadataError) throw metadataError;

      if (previousPath && previousPath !== nextPath) {
        const { error: removeError } = await supabase.storage
          .from("employee-avatars")
          .remove([previousPath]);
        if (removeError) {
          console.error(`Failed to remove previous ${kind}:`, removeError);
        }
      }

      if (kind === "avatar") {
        setPhotoPath(nextPath);
        setPhotoUrl(signedUrl);
        toast.success("Profile photo updated.");
      } else {
        setLogoPath(nextPath);
        setLogoUrl(signedUrl);
        toast.success("Company logo updated.");
      }
    } catch (err) {
      toast.error(
        err instanceof Error
          ? err.message
          : `Failed to upload ${kind === "avatar" ? "profile photo" : "company logo"}.`
      );
    } finally {
      setBusy(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSaving(true);
      const { error } = await supabase.auth.updateUser({
        data: { full_name: displayName.trim() },
      });
      if (error) throw error;
      toast.success("Profile updated.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to update profile.");
    } finally {
      setSaving(false);
    }
  };

  const initials = displayName
    .split(/\s+/)
    .filter(Boolean)
    .map((word: string) => word[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <div>
      <PageHeader
        title="Profile & Settings"
        sub="Manage your personal account details and preferences."
      />

      <form onSubmit={handleSave} className="max-w-xl space-y-5 rounded-xl border bg-card p-6 shadow-sm">
        <div className="flex items-center gap-4">
          <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-full border bg-primary/10">
            {photoUrl ? (
              <img
                src={photoUrl}
                alt="Profile"
                className="h-full w-full object-cover"
              />
            ) : (
              <span className="grid h-full w-full place-items-center text-lg font-bold text-primary">
                {initials || "A"}
              </span>
            )}
          </div>
          <div className="space-y-1">
            <Label htmlFor="admin-profile-photo">Profile Photo</Label>
            <p className="text-xs text-muted-foreground">
              JPG, PNG, or WebP. Max 5 MB.
            </p>
            <label
              htmlFor="admin-profile-photo"
              className="inline-flex cursor-pointer items-center gap-2 rounded-md border bg-background px-3 py-1.5 text-xs font-medium hover:bg-muted"
            >
              {uploadingPhoto ? (
                <LoaderCircle className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Camera className="h-3.5 w-3.5" />
              )}
              {uploadingPhoto ? "Uploading…" : photoUrl ? "Change Photo" : "Upload Photo"}
            </label>
            <input
              id="admin-profile-photo"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="sr-only"
              disabled={uploadingPhoto}
              onChange={(e) => void uploadImage(e, "avatar")}
            />
          </div>
        </div>

        <div className="space-y-2">
          <Label>Email</Label>
          <Input value={user?.email || ""} disabled />
        </div>

        <div className="space-y-2">
          <Label>Role</Label>
          <Input value={role} disabled />
        </div>

        <div className="space-y-2">
          <Label htmlFor="displayName">Display Name</Label>
          <Input
            id="displayName"
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
          />
        </div>

        <Button type="submit" disabled={saving}>
          <Save className="mr-2 h-4 w-4" /> {saving ? "Saving…" : "Save Profile"}
        </Button>
      </form>
    </div>
  );
}
