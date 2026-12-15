import { useEffect, useState } from "react";
import { useAuth } from "@/lib/auth-context";
import { supabase } from "@/lib/supabase";

type EmployeeAvatarProps = {
  name: string;
  avatarPath?: string | null;
  className?: string;
};

export function EmployeeAvatar({
  name,
  avatarPath,
  className = "",
}: EmployeeAvatarProps) {
  const { user } = useAuth();
  const [avatarUrl, setAvatarUrl] = useState("");
  const accountAvatarPath =
    typeof user?.user_metadata?.["avatar_path"] === "string"
      ? user.user_metadata["avatar_path"]
      : "";
  const resolvedAvatarPath = avatarPath === undefined ? accountAvatarPath : avatarPath;

  useEffect(() => {
    let active = true;

    if (!resolvedAvatarPath) {
      setAvatarUrl("");
      return () => {
        active = false;
      };
    }

    const loadAvatar = async () => {
      const { data, error } = await supabase.storage
        .from("employee-avatars")
        .createSignedUrl(resolvedAvatarPath, 60 * 60);
      if (error) {
        console.error("Failed to load employee profile photo:", error);
        return;
      }
      if (active) setAvatarUrl(data.signedUrl);
    };

    void loadAvatar();
    return () => {
      active = false;
    };
  }, [resolvedAvatarPath]);

  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className={`employee-avatar emp-avatar ${className}`} aria-hidden="true">
      {avatarUrl ? <img src={avatarUrl} alt="" /> : initials || "E"}
    </div>
  );
}
