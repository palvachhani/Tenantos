import { supabase } from "@/lib/supabase";

export const ORGANIZATION_INDUSTRIES = [
  "Software & IT",
  "Finance & Banking",
  "Healthcare",
  "E-commerce & Retail",
  "Education",
  "Manufacturing",
  "Consulting & Services",
  "Media & Marketing",
  "Real Estate",
  "Other",
] as const;

export const ORGANIZATION_TEAM_SIZES = [
  "1–10",
  "11–50",
  "51–200",
  "200+",
] as const;

export const ORGANIZATION_PLANS = [
  {
    value: "Starter",
    label: "Starter",
    description: "Core HR & workspace",
  },
  {
    value: "Growth",
    label: "Growth",
    description: "Growing teams & payroll",
  },
  {
    value: "Enterprise",
    label: "Enterprise",
    description: "Full scale & controls",
  },
] as const;

export type OrganizationPlan = (typeof ORGANIZATION_PLANS)[number]["value"];

export const ORGANIZATION_COUNTRIES = [
  "India",
  "United States",
  "United Kingdom",
  "Canada",
  "Australia",
  "United Arab Emirates",
  "Singapore",
  "Germany",
  "Other",
] as const;

export const ORGANIZATION_TIMEZONES = [
  "Asia/Kolkata",
  "America/New_York",
  "America/Los_Angeles",
  "Europe/London",
  "Europe/Berlin",
  "Asia/Dubai",
  "Asia/Singapore",
  "Australia/Sydney",
  "UTC",
] as const;

export type ExtendedOrganizationDetails = {
  teamSize: string;
  phone: string;
  website: string;
  country: string;
  timezone: string;
  address: string;
  taxId: string;
};

export type SignupStep1Draft = {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
};

const SIGNUP_STEP1_DRAFT_KEY = "tenantos.signup-step1-draft";

const FREE_EMAIL_DOMAINS = new Set([
  "gmail.com",
  "googlemail.com",
  "yahoo.com",
  "yahoo.co.in",
  "outlook.com",
  "hotmail.com",
  "live.com",
  "msn.com",
  "icloud.com",
  "me.com",
  "proton.me",
  "protonmail.com",
  "aol.com",
  "zoho.com",
  "rediffmail.com",
]);

export function saveSignupStep1Draft(draft: SignupStep1Draft): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(
      SIGNUP_STEP1_DRAFT_KEY,
      JSON.stringify(draft),
    );
  } catch {
    // Ignore storage quota / privacy mode errors.
  }
}

export function loadSignupStep1Draft(): SignupStep1Draft | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem(SIGNUP_STEP1_DRAFT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    return {
      firstName:
        typeof parsed["firstName"] === "string" ? parsed["firstName"] : "",
      lastName:
        typeof parsed["lastName"] === "string" ? parsed["lastName"] : "",
      email: typeof parsed["email"] === "string" ? parsed["email"] : "",
      phone: typeof parsed["phone"] === "string" ? parsed["phone"] : "",
    };
  } catch {
    return null;
  }
}

export function clearSignupStep1Draft(): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.removeItem(SIGNUP_STEP1_DRAFT_KEY);
  } catch {
    // Ignore storage errors.
  }
}

export function inferWebsiteFromWorkEmail(email: string): string {
  const clean = email.trim().toLowerCase();
  const atIndex = clean.lastIndexOf("@");
  if (atIndex === -1) return "";
  const domain = clean.slice(atIndex + 1);
  if (!domain || !domain.includes(".") || FREE_EMAIL_DOMAINS.has(domain)) {
    return "";
  }
  return `https://${domain}`;
}

export function slugifyOrganizationName(name: string): string {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}

const COUNTRY_TIMEZONE_MAP: Record<string, string> = {
  India: "Asia/Kolkata",
  "United States": "America/New_York",
  "United Kingdom": "Europe/London",
  Canada: "America/New_York",
  Australia: "Australia/Sydney",
  "United Arab Emirates": "Asia/Dubai",
  Singapore: "Asia/Singapore",
  Germany: "Europe/Berlin",
};

export function getDefaultTimezoneForCountry(country: string): string {
  return COUNTRY_TIMEZONE_MAP[country] ?? "UTC";
}

function isMissingColumnError(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const record = error as Record<string, unknown>;
  const code = typeof record["code"] === "string" ? record["code"] : "";
  const message =
    typeof record["message"] === "string"
      ? record["message"].toLowerCase()
      : "";

  return (
    code === "PGRST204" ||
    code === "42703" ||
    message.includes("schema cache") ||
    message.includes("column")
  );
}

/**
 * Persists extended organization fields to the `organizations` table when the
 * columns exist, falling back to user metadata if the DB migration hasn't run yet.
 */
export async function saveExtendedOrganizationDetails(
  organizationId: string,
  details: ExtendedOrganizationDetails,
): Promise<{ savedToTable: boolean }> {
  const payload = {
    team_size: details.teamSize.trim() || null,
    phone: details.phone.trim() || null,
    website: details.website.trim() || null,
    country: details.country.trim() || null,
    timezone: details.timezone.trim() || null,
    address: details.address.trim() || null,
    tax_id: details.taxId.trim() || null,
  };

  const { error } = await supabase
    .from("organizations")
    .update(payload)
    .eq("id", organizationId);

  if (!error) {
    return { savedToTable: true };
  }

  if (!isMissingColumnError(error)) {
    throw error;
  }

  // Backup in user metadata so entered organization details are not lost
  // before the SQL column migration is executed in Supabase.
  await supabase.auth.updateUser({
    data: {
      organization_details: {
        organization_id: organizationId,
        ...payload,
      },
    },
  });

  return { savedToTable: false };
}
