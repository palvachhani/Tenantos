const raw: string = (import.meta as ImportMeta & {
    readonly env: Record<string, string | undefined>;
}).env["VITE_SUPER_ADMIN_EMAILS"] ?? "";

export const SUPER_ADMIN_EMAILS = raw
    .split(",")
    .map((e: string) => e.trim().toLowerCase())
    .filter(Boolean);

export function isSuperAdminEmail(email?: string | null): boolean {
    if (!email) return false;
    return SUPER_ADMIN_EMAILS.includes(email.trim().toLowerCase());
}