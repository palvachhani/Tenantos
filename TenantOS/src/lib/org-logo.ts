import { supabase } from "@/lib/supabase";

const BUCKET = "employee-avatars";

/**
 * Fetches a signed URL for the latest uploaded company logo of an organization.
 */
export async function fetchOrganizationLogoUrl(
  organizationId: string | null | undefined,
): Promise<string> {
  if (!organizationId) return "";
  try {
    const folder = `org-logos/${organizationId}`;
    const { data: files, error: listError } = await supabase.storage
      .from(BUCKET)
      .list(folder, {
        limit: 1,
        sortBy: { column: "created_at", order: "desc" },
      });
    if (listError || !files || files.length === 0) return "";
    const latest = files[0];
    if (!latest?.name) return "";
    const path = `${folder}/${latest.name}`;
    const { data, error } = await supabase.storage
      .from(BUCKET)
      .createSignedUrl(path, 60 * 60);
    if (error) return "";
    return data.signedUrl;
  } catch {
    return "";
  }
}

/**
 * Uploads a new company logo for an organization into the shared org-logos folder.
 */
export async function uploadOrganizationLogo(
  organizationId: string,
  file: File,
  ext: string,
): Promise<{ path: string; signedUrl: string }> {
  const folder = `org-logos/${organizationId}`;
  const nextPath = `${folder}/logo-${Date.now()}.${ext}`;

  const { error: uploadError } = await supabase.storage
    .from(BUCKET)
    .upload(nextPath, file, {
      contentType: file.type,
      upsert: false,
    });
  if (uploadError) throw uploadError;

  const { data: signedUrlData, error: signedUrlError } = await supabase.storage
    .from(BUCKET)
    .createSignedUrl(nextPath, 60 * 60);
  if (signedUrlError) throw signedUrlError;

  return { path: nextPath, signedUrl: signedUrlData.signedUrl };
}
