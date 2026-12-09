import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Building2, Users, Shield, Layers } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Logo } from "@/components/tenant/Logo";

import { supabase } from "@/lib/supabase";
import { useAuth } from "@/lib/auth-context";
import { useTenant } from "@/lib/tenant-store";
import {
  clearSignupStep1Draft,
  getDefaultTimezoneForCountry,
  inferWebsiteFromWorkEmail,
  loadSignupStep1Draft,
  ORGANIZATION_COUNTRIES,
  ORGANIZATION_INDUSTRIES,
  ORGANIZATION_PLANS,
  ORGANIZATION_TEAM_SIZES,
  ORGANIZATION_TIMEZONES,
  saveExtendedOrganizationDetails,
  slugifyOrganizationName,
  type OrganizationPlan,
} from "@/lib/organization-details";

export const Route = createFileRoute("/onboarding")({
  head: () => ({
    meta: [
      { title: "Create your organization — TenantOS" },
      {
        name: "description",
        content: "Set up your organization workspace on TenantOS.",
      },
      { property: "og:title", content: "Create your organization — TenantOS" },
      {
        property: "og:description",
        content: "Set up your organization workspace on TenantOS.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Onboarding,
});

function Onboarding() {
  const navigate = useNavigate();

  const { user, loading: authLoading } = useAuth();
  const { refresh } = useTenant();

  const [organizationName, setOrganizationName] = useState("");
  const [slug, setSlug] = useState("");
  const [slugEdited, setSlugEdited] = useState(false);
  const [industry, setIndustry] = useState<string>("Software & IT");
  const [customIndustry, setCustomIndustry] = useState("");
  const [orgEmail, setOrgEmail] = useState("");
  const [ownerName, setOwnerName] = useState("");
  const [phone, setPhone] = useState("");
  const [size, setSize] = useState<string>("11–50");
  const [plan, setPlan] = useState<OrganizationPlan>("Starter");
  const [country, setCountry] = useState<string>("India");
  const [timezone, setTimezone] = useState<string>("Asia/Kolkata");
  const [website, setWebsite] = useState("");
  const [address, setAddress] = useState("");
  const [taxId, setTaxId] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Prefill contact, owner, phone, and website from Step 1 draft and signed-up user.
  useEffect(() => {
    const draft = loadSignupStep1Draft();
    const meta = user?.user_metadata;

    const metaFullName =
      typeof meta?.["full_name"] === "string" ? meta["full_name"].trim() : "";
    const metaFirst =
      typeof meta?.["first_name"] === "string"
        ? meta["first_name"].trim()
        : "";
    const metaLast =
      typeof meta?.["last_name"] === "string" ? meta["last_name"].trim() : "";
    const draftFullName = draft
      ? [draft.firstName, draft.lastName].filter(Boolean).join(" ").trim()
      : "";

    const resolvedFullName =
      metaFullName ||
      [metaFirst, metaLast].filter(Boolean).join(" ").trim() ||
      draftFullName;

    const resolvedEmail = (user?.email || draft?.email || "").trim();
    const metaPhone =
      typeof meta?.["phone"] === "string" ? meta["phone"].trim() : "";
    const resolvedPhone = (
      metaPhone ||
      user?.phone ||
      draft?.phone ||
      ""
    ).trim();
    const suggestedWebsite = inferWebsiteFromWorkEmail(resolvedEmail);

    if (resolvedEmail) {
      setOrgEmail((prev) => prev || resolvedEmail);
    }
    if (resolvedFullName) {
      setOwnerName((prev) => prev || resolvedFullName);
    }
    if (resolvedPhone) {
      setPhone((prev) => prev || resolvedPhone);
    }
    if (suggestedWebsite) {
      setWebsite((prev) => prev || suggestedWebsite);
    }
  }, [user]);

  const handleOrgNameChange = (value: string) => {
    setOrganizationName(value);
    if (!slugEdited) {
      setSlug(slugifyOrganizationName(value));
    }
  };

  const handleCountryChange = (value: string) => {
    setCountry(value);
    setTimezone(getDefaultTimezoneForCountry(value));
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (authLoading) {
      return;
    }

    if (!user) {
      toast.error("Please sign in before creating an organization.");
      await navigate({ to: "/login" });
      return;
    }

    const trimmedName = organizationName.trim();
    const resolvedIndustry =
      industry === "Other" ? customIndustry.trim() : industry.trim();
    const cleanSlug = slugifyOrganizationName(slug || trimmedName);
    const cleanEmail = orgEmail.trim().toLowerCase();
    const cleanOwner = ownerName.trim();
    const cleanPhone = phone.trim();
    const cleanAddress = address.trim();
    const cleanWebsite = website.trim();
    const cleanTaxId = taxId.trim();

    if (!trimmedName) {
      toast.error("Please enter your organization name.");
      return;
    }

    if (!cleanSlug) {
      toast.error("Please enter a valid workspace slug.");
      return;
    }

    if (!resolvedIndustry) {
      toast.error("Please select or enter your organization's industry.");
      return;
    }

    if (!cleanEmail) {
      toast.error("Please enter your official organization email.");
      return;
    }

    if (!cleanOwner) {
      toast.error("Please enter the primary admin / owner name.");
      return;
    }

    if (!cleanPhone) {
      toast.error("Please enter your organization phone number.");
      return;
    }

    if (!cleanAddress) {
      toast.error("Please enter your business address or city.");
      return;
    }

    try {
      setSubmitting(true);

      // Create organization and automatically assign its owner.
      const { data: orgId, error } = await supabase.rpc("create_organization", {
        p_name: trimmedName,
        p_industry: resolvedIndustry,
      });

      if (error) {
        throw error;
      }

      if (!orgId) {
        throw new Error("Organization creation returned no ID.");
      }

      // Update core columns that already exist on the organizations table.
      const corePayload = {
        name: trimmedName,
        industry: resolvedIndustry,
        slug: cleanSlug,
        owner: cleanOwner,
        email: cleanEmail,
        plan,
      };

      const { error: coreUpdateError } = await supabase
        .from("organizations")
        .update(corePayload)
        .eq("id", orgId);

      if (coreUpdateError) {
        const isSlugConflict =
          coreUpdateError.code === "23505" ||
          coreUpdateError.message.toLowerCase().includes("slug");

        if (isSlugConflict) {
          const suffix = Math.random().toString(36).slice(2, 6);
          const { error: retryError } = await supabase
            .from("organizations")
            .update({ ...corePayload, slug: `${cleanSlug}-${suffix}` })
            .eq("id", orgId);

          if (retryError) throw retryError;
        } else {
          throw coreUpdateError;
        }
      }

      // Persist extended organization details cleanly (supports both migrated & pre-migration DB).
      await saveExtendedOrganizationDetails(orgId, {
        teamSize: size,
        phone: cleanPhone,
        website: cleanWebsite,
        country,
        timezone,
        address: cleanAddress,
        taxId: cleanTaxId,
      });

      clearSignupStep1Draft();

      // Refresh organization and employee data.
      await refresh();

      toast.success("Your organization was created successfully!");

      // Navigate only after successful database creation.
      await navigate({ to: "/app" });
    } catch (error) {
      console.error("Organization creation error:", error);

      const message =
        error instanceof Error
          ? error.message
          : "Something went wrong while creating your organization.";

      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="grid min-h-screen bg-sky lg:grid-cols-[1.15fr_0.85fr]">
      <div className="flex flex-col px-6 py-8 sm:px-10 lg:px-14">
        <Logo />

        <form
          className="my-auto w-full max-w-2xl py-8"
          onSubmit={handleSubmit}
        >
          <p className="text-sm font-medium text-primary">Step 2 of 2</p>

          <h1 className="mt-2 text-3xl font-semibold tracking-tight">
            Create your Organization
          </h1>

          <p className="mt-2 text-sm text-muted-foreground">
            Add your organization details to set up your tenant workspace.
          </p>

          {!authLoading && !user && (
            <div className="mt-6 flex items-center justify-between rounded-xl border bg-card p-4 text-sm">
              <span className="text-muted-foreground">
                Please sign in to create your organization.
              </span>
              <Button asChild size="sm" variant="outline">
                <Link to="/login">Go to Login</Link>
              </Button>
            </div>
          )}

          <div className="mt-7 space-y-5 rounded-2xl border bg-card/90 p-6 shadow-sm">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="org">
                  Organization Name <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="org"
                  required
                  autoFocus
                  value={organizationName}
                  onChange={(e) => handleOrgNameChange(e.target.value)}
                  placeholder="Acme Technologies Pvt. Ltd."
                  maxLength={100}
                  className="h-11 rounded-xl bg-background"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="org-slug">
                  Workspace Slug <span className="text-destructive">*</span>
                </Label>
                <div className="flex h-11 items-center overflow-hidden rounded-xl border border-input bg-background focus-within:ring-1 focus-within:ring-ring">
                  <span className="border-r bg-muted/50 px-3 py-2.5 text-xs text-muted-foreground">
                    tenantos.app/
                  </span>
                  <input
                    id="org-slug"
                    required
                    value={slug}
                    onChange={(e) => {
                      setSlugEdited(true);
                      setSlug(slugifyOrganizationName(e.target.value));
                    }}
                    placeholder="acme-tech"
                    maxLength={60}
                    className="h-full w-full bg-transparent px-3 text-sm focus:outline-hidden"
                  />
                </div>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="org-industry">
                  Industry <span className="text-destructive">*</span>
                </Label>
                <Select value={industry} onValueChange={setIndustry}>
                  <SelectTrigger
                    id="org-industry"
                    className="h-11 rounded-xl bg-background"
                  >
                    <SelectValue placeholder="Select industry" />
                  </SelectTrigger>
                  <SelectContent>
                    {ORGANIZATION_INDUSTRIES.map((item) => (
                      <SelectItem key={item} value={item}>
                        {item}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {industry === "Other" ? (
                <div className="space-y-1.5">
                  <Label htmlFor="org-custom-industry">
                    Specify Industry <span className="text-destructive">*</span>
                  </Label>
                  <Input
                    id="org-custom-industry"
                    required
                    value={customIndustry}
                    onChange={(e) => setCustomIndustry(e.target.value)}
                    placeholder="e.g. Logistics & Supply Chain"
                    className="h-11 rounded-xl bg-background"
                  />
                </div>
              ) : (
                <div className="space-y-1.5">
                  <Label htmlFor="org-email">
                    Official Email <span className="text-destructive">*</span>
                  </Label>
                  <Input
                    id="org-email"
                    type="email"
                    required
                    value={orgEmail}
                    onChange={(e) => setOrgEmail(e.target.value)}
                    placeholder="contact@company.com"
                    className="h-11 rounded-xl bg-background"
                  />
                </div>
              )}
            </div>

            {industry === "Other" && (
              <div className="space-y-1.5">
                <Label htmlFor="org-email-other">
                  Official Email <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="org-email-other"
                  type="email"
                  required
                  value={orgEmail}
                  onChange={(e) => setOrgEmail(e.target.value)}
                  placeholder="contact@company.com"
                  className="h-11 rounded-xl bg-background"
                />
              </div>
            )}

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="org-owner">
                  Primary Admin / Owner Name{" "}
                  <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="org-owner"
                  required
                  value={ownerName}
                  onChange={(e) => setOwnerName(e.target.value)}
                  placeholder="Full name of owner"
                  className="h-11 rounded-xl bg-background"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="org-phone">
                  Organization Phone{" "}
                  <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="org-phone"
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 98765 43210"
                  className="h-11 rounded-xl bg-background"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label>
                Team Size <span className="text-destructive">*</span>
              </Label>

              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {ORGANIZATION_TEAM_SIZES.map((s) => (
                  <button
                    type="button"
                    key={s}
                    onClick={() => setSize(s)}
                    className={`h-10 rounded-xl border text-sm transition ${
                      size === s
                        ? "border-primary bg-primary/10 font-medium text-primary"
                        : "bg-background hover:bg-muted/50"
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <Label>
                Workspace Plan <span className="text-destructive">*</span>
              </Label>

              <div className="grid gap-2 sm:grid-cols-3">
                {ORGANIZATION_PLANS.map((item) => (
                  <button
                    type="button"
                    key={item.value}
                    onClick={() => setPlan(item.value)}
                    className={`rounded-xl border p-3 text-left transition ${
                      plan === item.value
                        ? "border-primary bg-primary/10 text-primary"
                        : "bg-background hover:bg-muted/50"
                    }`}
                  >
                    <p className="text-sm font-medium">{item.label}</p>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {item.description}
                    </p>
                  </button>
                ))}
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="org-country">
                  Country / Region <span className="text-destructive">*</span>
                </Label>
                <Select value={country} onValueChange={handleCountryChange}>
                  <SelectTrigger
                    id="org-country"
                    className="h-11 rounded-xl bg-background"
                  >
                    <SelectValue placeholder="Select country" />
                  </SelectTrigger>
                  <SelectContent>
                    {ORGANIZATION_COUNTRIES.map((item) => (
                      <SelectItem key={item} value={item}>
                        {item}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="org-timezone">Timezone</Label>
                <Select value={timezone} onValueChange={setTimezone}>
                  <SelectTrigger
                    id="org-timezone"
                    className="h-11 rounded-xl bg-background"
                  >
                    <SelectValue placeholder="Select timezone" />
                  </SelectTrigger>
                  <SelectContent>
                    {ORGANIZATION_TIMEZONES.map((tz) => (
                      <SelectItem key={tz} value={tz}>
                        {tz}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="org-address">
                Business Address / City{" "}
                <span className="text-destructive">*</span>
              </Label>
              <Input
                id="org-address"
                required
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="123 Business Park, Ahmedabad, Gujarat"
                className="h-11 rounded-xl bg-background"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="org-website">Company Website</Label>
                <Input
                  id="org-website"
                  type="url"
                  value={website}
                  onChange={(e) => setWebsite(e.target.value)}
                  placeholder="https://company.com"
                  className="h-11 rounded-xl bg-background"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="org-tax-id">GST / Tax Registration ID</Label>
                <Input
                  id="org-tax-id"
                  value={taxId}
                  onChange={(e) => setTaxId(e.target.value)}
                  placeholder="Optional (e.g. 24AAACC1206D1ZM)"
                  className="h-11 rounded-xl bg-background"
                />
              </div>
            </div>
          </div>

          <div className="mt-6 grid grid-cols-2 gap-3">
            <Button
              asChild
              variant="outline"
              className="h-11 rounded-full bg-card"
              disabled={submitting}
            >
              <Link to="/">Back</Link>
            </Button>

            <Button
              type="submit"
              className="h-11 rounded-full"
              disabled={submitting || authLoading || !organizationName.trim()}
            >
              {submitting ? "Creating..." : "Create Organization"}
            </Button>
          </div>
        </form>
      </div>

      <div className="hidden items-center justify-center p-12 lg:flex">
        <div className="relative grid w-full max-w-md grid-cols-2 gap-4">
          {[
            {
              i: Building2,
              t: "Organization",
              d: "Your isolated tenant",
            },
            {
              i: Users,
              t: "Members",
              d: "Invite your team",
            },
            {
              i: Shield,
              t: "Roles",
              d: "Control who sees what",
            },
            {
              i: Layers,
              t: "Modules",
              d: "Enable features per tenant",
            },
          ].map((c, idx) => (
            <div
              key={c.t}
              className={`rounded-2xl border bg-card p-6 shadow-sm ${
                idx % 2 ? "translate-y-8" : ""
              }`}
            >
              <div className="grid h-12 w-12 place-items-center rounded-xl bg-primary text-primary-foreground">
                <c.i className="h-6 w-6" />
              </div>

              <p className="mt-4 font-semibold">{c.t}</p>

              <p className="text-sm text-muted-foreground">{c.d}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
