
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { Building2, Users, Shield, Layers } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Logo } from "@/components/tenant/Logo";

import { supabase } from "@/lib/supabase";
import { useAuth } from "@/lib/auth-context";
import { useTenant } from "@/lib/tenant-store";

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

const sizes = ["1–10", "11–50", "51–200", "200+"];

function Onboarding() {
  const navigate = useNavigate();

  const { user, loading: authLoading } = useAuth();
  const { refresh } = useTenant();

  const [organizationName, setOrganizationName] = useState("");
  const [size, setSize] = useState("11–50");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (authLoading) {
      return;
    }

    if (!user) {
      toast.error("Please sign in before creating an organization.");
      return;
    }

    const trimmedName = organizationName.trim();

    if (!trimmedName) {
      toast.error("Please enter your organization name.");
      return;
    }

    try {
      setSubmitting(true);

      // Create organization and automatically assign its owner.
      const { data, error } = await supabase.rpc("create_organization", {
        p_name: trimmedName,
        p_industry: "",
      });

      if (error) {
        throw error;
      }

      if (!data) {
        throw new Error("Organization creation returned no ID.");
      }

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
    <div className="grid min-h-screen bg-sky lg:grid-cols-2">
      <div className="flex flex-col px-8 py-8 lg:px-16">
        <Logo />

        <form
          className="my-auto max-w-md py-12"
          onSubmit={handleSubmit}
        >
          <p className="text-sm font-medium text-primary">Step 2 of 2</p>

          <h1 className="mt-2 text-3xl font-semibold tracking-tight">
            Create your Organization
          </h1>

          <p className="mt-2 text-sm text-muted-foreground">
            This is your tenant — where your team works and collaborates.
          </p>

          <div className="mt-8 space-y-5">
            <div className="space-y-1.5">
              <Label htmlFor="org">Organization Name</Label>

              <Input
                id="org"
                required
                autoFocus
                value={organizationName}
                onChange={(e) => setOrganizationName(e.target.value)}
                placeholder="Enter your organization name"
                maxLength={100}
                className="h-11 rounded-full bg-card"
              />
            </div>

            <div className="space-y-1.5">
              <Label>Team size</Label>

              <div className="grid grid-cols-4 gap-2">
                {sizes.map((s) => (
                  <button
                    type="button"
                    key={s}
                    onClick={() => setSize(s)}
                    className={`h-11 rounded-full border text-sm transition ${
                      size === s
                        ? "border-primary bg-primary/10 font-medium text-primary"
                        : "bg-card"
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>

              <p className="text-xs text-muted-foreground">
                You can manage and invite team members after setup.
              </p>
            </div>
          </div>

          <div className="mt-8 grid grid-cols-2 gap-3">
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
