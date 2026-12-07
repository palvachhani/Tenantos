
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { Eye, EyeOff, LogIn } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Logo } from "@/components/tenant/Logo";

import { useAuth } from "@/lib/auth-context";
import { supabase } from "@/lib/supabase";
import { isSuperAdminEmail } from "@/lib/super-admin";
import { useTenant } from "@/lib/tenant-store";

export const Route = createFileRoute("/login")({
  head: () => ({
    meta: [{ title: "Login — TenantOS" }],
  }),
  component: Login,
});

function Login() {
  const navigate = useNavigate();
  const { signIn } = useAuth();
  const { setRole } = useTenant();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loginAs, setLoginAs] = useState<"Organization Admin" | "Employee">(
    "Organization Admin"
  );
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    try {
      setSubmitting(true);

      await signIn(email.trim().toLowerCase(), password);

      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError) throw userError;

      if (!user) {
        throw new Error("Unable to verify your login session.");
      }

      if (isSuperAdminEmail(user.email)) {
        setRole("Super Admin");
        toast.success("Welcome, Super Admin!");
        await navigate({ to: "/app" });
        return;
      }

      // Check whether this user already belongs to an organization.
      const { data: memberships, error: membershipError } = await supabase
        .from("organization_members")
        .select("role, status")
        .eq("user_id", user.id);

      if (membershipError) throw membershipError;

      const membership = memberships?.find(
        (item) => (item.status || "").toLowerCase() === "active"
      );

      if (memberships?.length && !membership) {
        throw new Error(
          "Your organization membership is not active. Please contact your organization admin."
        );
      }

      if (membership) {
        const storedRole = (membership.role || "").toLowerCase();
        const actualRole =
          storedRole === "owner" ||
            storedRole === "admin" ||
            storedRole === "organization admin"
            ? "Organization Admin"
            : "Employee";

        if (loginAs !== actualRole) {
          throw new Error(
            `This account is assigned the ${actualRole} role. Select ${actualRole} to log in.`
          );
        }

        setRole(actualRole);
      }

      toast.success("Login successful!");

      if (membership) {
        await navigate({ to: "/app" });
      } else {
        await navigate({ to: "/onboarding" });
      }
    } catch (error) {
      console.error("Login error:", error);

      toast.error(
        error instanceof Error
          ? error.message
          : "Login failed. Please check your details."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-sky px-5 py-10">
      <div className="w-full max-w-md rounded-3xl border bg-card p-8 shadow-sm">
        <Logo />

        <div className="mt-8 grid h-12 w-12 place-items-center rounded-xl bg-muted">
          <LogIn className="h-6 w-6" />
        </div>

        <h1 className="mt-6 text-3xl font-semibold tracking-tight">
          Welcome back
        </h1>

        <p className="mt-2 text-sm text-muted-foreground">
          Sign in to access your TenantOS workspace.
        </p>

        <form onSubmit={handleSubmit} className="mt-7 space-y-5">
          <div className="space-y-1.5">
            <Label>Login as</Label>
            <div className="grid grid-cols-2 gap-2">
              <Button
                type="button"
                variant={loginAs === "Organization Admin" ? "default" : "outline"}
                className="h-10 rounded-xl"
                onClick={() => setLoginAs("Organization Admin")}
              >
                Organization
              </Button>
              <Button
                type="button"
                variant={loginAs === "Employee" ? "default" : "outline"}
                className="h-10 rounded-xl"
                onClick={() => setLoginAs("Employee")}
              >
                Employee
              </Button>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="login-email">Email Address</Label>

            <Input
              id="login-email"
              type="email"
              required
              autoComplete="email"
              placeholder="you@company.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="h-11 rounded-xl"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="login-password">Password</Label>

            <div className="relative">
              <Input
                id="login-password"
                type={showPassword ? "text" : "password"}
                required
                autoComplete="current-password"
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="h-11 rounded-xl pr-10"
              />

              <button
                type="button"
                aria-label="Toggle password visibility"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-3 text-muted-foreground"
              >
                {showPassword ? (
                  <EyeOff className="h-5 w-5" />
                ) : (
                  <Eye className="h-5 w-5" />
                )}
              </button>
            </div>
          </div>

          <Button
            type="submit"
            disabled={submitting}
            className="h-11 w-full rounded-xl"
          >
            {submitting ? "Signing in..." : "Sign In"}
          </Button>
        </form>

        <p className="mt-6 text-center text-sm text-muted-foreground">
          Don't have an account?{" "}
          <Link to="/" className="font-medium text-primary">
            Create account
          </Link>

        </p>
      </div>
    </div>
  );
}
