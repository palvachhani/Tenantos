
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import {
  Eye,
  EyeOff,
  UserCircle2,
  Building2,
  Users,
  ShieldCheck,
  Headphones,
} from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Logo } from "@/components/tenant/Logo";
import { useAuth } from "@/lib/auth-context";
import { supabase } from "@/lib/supabase";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Create your account — TenantOS" },
      {
        name: "description",
        content:
          "Sign up for TenantOS, the multi-tenant workspace for organizations and their teams.",
      },
      { property: "og:title", content: "Create your account — TenantOS" },
      {
        property: "og:description",
        content: "Multi-tenant B2B SaaS for organizations, employees and roles.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: SignUp,
});

function SignUp() {
  const navigate = useNavigate();
  const { signUp } = useAuth();

  const [show, setShow] = useState(false);
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    const cleanFirstName = firstName.trim();
    const cleanLastName = lastName.trim();
    const cleanEmail = email.trim().toLowerCase();

    if (!cleanFirstName || !cleanLastName) {
      toast.error("Please enter your first and last name.");
      return;
    }

    if (!cleanEmail) {
      toast.error("Please enter your email address.");
      return;
    }

    if (password.length < 6) {
      toast.error("Password must contain at least 6 characters.");
      return;
    }

    try {
      setSubmitting(true);

      // Create the Supabase authentication account.
      await signUp(
        cleanEmail,
        password,
        cleanFirstName,
        cleanLastName
      );

      // Check whether Supabase created an active session.
      const { data, error } = await supabase.auth.getSession();

      if (error) {
        throw error;
      }

      if (data.session) {
        toast.success("Account created successfully!");

        await navigate({ to: "/onboarding" });
      } else {
        toast.success(
          "Account created. Please verify your email, then log in."
        );

        await navigate({ to: "/login" });
      }
    } catch (error) {
      console.error("Signup error:", error);

      toast.error(
        error instanceof Error
          ? error.message
          : "Unable to create your account."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-sky px-6 py-8">
      <header className="mx-auto flex max-w-6xl items-center justify-between">
        <div>
          <Logo />
          <p className="mt-1 text-xs text-muted-foreground">
            Multi-Tenant B2B SaaS Architecture
          </p>
        </div>

        <Button variant="outline" className="rounded-xl bg-card/70">
          <Headphones className="h-4 w-4" />
          Get Support
        </Button>
      </header>

      <div className="mx-auto mt-8 grid max-w-6xl gap-6 rounded-3xl border bg-card/50 p-4 shadow-sm backdrop-blur lg:grid-cols-[1.1fr_1fr]">
        <div className="relative hidden overflow-hidden rounded-2xl bg-sky p-8 lg:block">
          <p className="text-sm font-medium text-primary">
            One platform. Every tenant.
          </p>

          <h2 className="mt-2 text-4xl font-semibold tracking-tight">
            Run every organization from a single, secure workspace.
          </h2>

          <div className="mt-8 space-y-3">
            {[
              {
                icon: Building2,
                t: "Isolated organizations",
                d: "Each tenant's data stays separate.",
              },
              {
                icon: Users,
                t: "Employee management",
                d: "Add, update and remove people in seconds.",
              },
              {
                icon: ShieldCheck,
                t: "Role-based access",
                d: "Organization Admin and Employee.",
              },
            ].map((f) => (
              <div
                key={f.t}
                className="flex items-center gap-3 rounded-xl border bg-card p-4 shadow-sm"
              >
                <div className="grid h-10 w-10 place-items-center rounded-lg bg-primary/10 text-primary">
                  <f.icon className="h-5 w-5" />
                </div>

                <div>
                  <p className="font-medium">{f.t}</p>
                  <p className="text-sm text-muted-foreground">{f.d}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-6 rounded-xl border bg-card p-5 shadow-sm">
            <p className="text-sm font-medium">Your organization, organized.</p>
            <p className="mt-2 text-sm text-muted-foreground">
              Create your workspace, invite your team and manage employee
              access from one secure platform.
            </p>

            <div className="mt-5 grid grid-cols-3 gap-2 text-center">
              <div className="rounded-lg bg-muted p-3">
                <Building2 className="mx-auto h-5 w-5 text-primary" />
                <p className="mt-2 text-xs font-medium">Workspace</p>
              </div>
              <div className="rounded-lg bg-muted p-3">
                <Users className="mx-auto h-5 w-5 text-primary" />
                <p className="mt-2 text-xs font-medium">Team</p>
              </div>
              <div className="rounded-lg bg-muted p-3">
                <ShieldCheck className="mx-auto h-5 w-5 text-primary" />
                <p className="mt-2 text-xs font-medium">Security</p>
              </div>
            </div>
          </div>
        </div>

        <form
          className="rounded-2xl border bg-card p-8"
          onSubmit={handleSubmit}
        >
          <div className="grid h-12 w-12 place-items-center rounded-xl bg-muted">
            <UserCircle2 className="h-6 w-6" />
          </div>

          <h1 className="mt-6 text-3xl font-semibold tracking-tight">
            Create an account
          </h1>

          <p className="mt-1 text-sm text-muted-foreground">
            Set up your organization in minutes.
          </p>

          <div className="mt-6 grid grid-cols-2 gap-4">
            <Field
              label="First Name"
              id="fn"
              placeholder="John"
              value={firstName}
              onChange={setFirstName}
            />

            <Field
              label="Last Name"
              id="ln"
              placeholder="Doe"
              value={lastName}
              onChange={setLastName}
            />
          </div>

          <div className="mt-4 space-y-4">
            <Field
              label="Work Email"
              id="em"
              type="email"
              placeholder="john@company.com"
              value={email}
              onChange={setEmail}
            />

            <Field
              label="Phone Number"
              id="ph"
              placeholder="+91 98765 43210"
              value={phone}
              onChange={setPhone}
              required={false}
            />

            <div className="space-y-1.5">
              <Label htmlFor="pw">
                Password <span className="text-destructive">*</span>
              </Label>

              <div className="relative">
                <Input
                  id="pw"
                  required
                  minLength={6}
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  type={show ? "text" : "password"}
                  placeholder="At least 6 characters"
                  className="h-11 rounded-xl pr-10"
                />

                <button
                  type="button"
                  aria-label="Toggle password"
                  onClick={() => setShow(!show)}
                  className="absolute right-3 top-3 text-muted-foreground"
                >
                  {show ? (
                    <EyeOff className="h-5 w-5" />
                  ) : (
                    <Eye className="h-5 w-5" />
                  )}
                </button>
              </div>
            </div>
          </div>

          <Button
            type="submit"
            disabled={submitting}
            className="mt-6 h-11 w-full rounded-xl"
          >
            {submitting ? "Creating account..." : "Sign Up"}
          </Button>

          <p className="mt-6 text-center text-sm text-muted-foreground">
            Already have an account?{" "}
            <Link to="/login" className="font-medium text-primary">
              Log in
            </Link>
          </p>
        </form>
      </div>
    </div>
  );
}

function Field({
  label,
  id,
  type = "text",
  placeholder,
  value,
  onChange,
  required = true,
}: {
  label: string;
  id: string;
  type?: string;
  placeholder: string;
  value: string;
  onChange: (value: string) => void;
  required?: boolean;
}) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>
        {label} {required && <span className="text-destructive">*</span>}
      </Label>

      <Input
        id={id}
        type={type}
        required={required}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="h-11 rounded-xl"
      />
    </div>
  );
}
