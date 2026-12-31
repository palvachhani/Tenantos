import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { CheckCircle2, Eye, EyeOff, KeyRound, LogIn, Mail } from "lucide-react";
import { toast } from "sonner";

import { AuthButton as Button } from "@/components/tenant/AuthButton";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { AuthPageShell } from "@/components/tenant/AuthPageShell";

import { useAuth } from "@/lib/auth-context";
import { findEmployeeAccount } from "@/lib/employee-account";
import { supabase } from "@/lib/supabase";
import { isSuperAdminUserId } from "@/lib/super-admin";
import {
  rememberPreferredOrganizationId,
  rememberPreferredLoginRole,
  useTenant,
} from "@/lib/tenant-store";
import {
  isActiveEmployeeAccount,
  mapMembershipRole,
  selectMembershipForLogin,
} from "@/lib/organization-membership";

export const Route = createFileRoute("/login")({
  head: () => ({
    meta: [{ title: "Login — TenantOS" }],
  }),
  component: Login,
});

function Login() {
  const navigate = useNavigate();
  const { signIn, sendLoginOtp, resetPassword } = useAuth();
  const { setRole } = useTenant();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loginMode, setLoginMode] = useState<"password" | "otp">("password");
  const [otpSent, setOtpSent] = useState(false);
  const [otpSending, setOtpSending] = useState(false);
  const [loginAs, setLoginAs] = useState<"Organization Admin" | "Employee">("Organization Admin");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [forgotOpen, setForgotOpen] = useState(false);
  const [resetEmail, setResetEmail] = useState("");
  const [resetSending, setResetSending] = useState(false);
  const [resetSentTo, setResetSentTo] = useState<string | null>(null);

  const openForgotPassword = () => {
    setResetEmail(email.trim());
    setResetSentTo(null);
    setForgotOpen(true);
  };

  const handleForgotSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const cleanResetEmail = resetEmail.trim().toLowerCase();

    if (!cleanResetEmail) {
      toast.error("Please enter your email address.");
      return;
    }

    try {
      setResetSending(true);
      await resetPassword(cleanResetEmail);
      setResetSentTo(cleanResetEmail);
      toast.success("Password reset link sent! Check your email.");
    } catch (error) {
      console.error("Password reset request error:", error);
      toast.error(error instanceof Error ? error.message : "Unable to send password reset email.");
    } finally {
      setResetSending(false);
    }
  };

  const completePostLogin = async () => {
    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser();

    if (userError) throw userError;

    if (!user) {
      throw new Error("Unable to verify your login session.");
    }

    if (await isSuperAdminUserId(user.id)) {
      rememberPreferredOrganizationId(null);
      rememberPreferredLoginRole(null);
      setRole("Super Admin");
      toast.success("Welcome, Super Admin!");
      await navigate({ to: "/app" });
      return;
    }

    // Check whether this user already belongs to an organization.
    const { data: memberships, error: membershipError } = await supabase
      .from("organization_members")
      .select("organization_id, role, status")
      .eq("user_id", user.id);

    if (membershipError) throw membershipError;

    const membershipList = memberships ?? [];
    const activeMemberships = membershipList.filter(
      (item) => (item.status || "").toLowerCase() === "active",
    );
    const membership = selectMembershipForLogin(activeMemberships, loginAs);

    if (membershipList.length === 0) {
      const employeeAccount = await findEmployeeAccount(user.id, user.email);
      if (employeeAccount && employeeAccount.role?.toLowerCase() === "employee") {
        if (!isActiveEmployeeAccount(employeeAccount)) {
          throw new Error(
            "Your employee account is not active. Please contact your organization admin.",
          );
        }

        rememberPreferredOrganizationId(employeeAccount.organization_id);
        rememberPreferredLoginRole("Employee");
        setRole("Employee");
        toast.success("Login successful!");
        await navigate({ to: "/app" });
        return;
      }
    }

    if (membershipList.length && !activeMemberships.length) {
      throw new Error(
        "Your organization membership is not active. Please contact your organization admin.",
      );
    }

    const firstActiveMembership = activeMemberships[0];
    if (firstActiveMembership && !membership) {
      const availableRole = mapMembershipRole(firstActiveMembership.role);
      if (loginAs !== availableRole) {
        throw new Error(
          `This account is assigned the ${availableRole} role. Select ${availableRole} to log in.`,
        );
      }
    }

    if (membershipList.length === 0 && loginAs === "Employee") {
      throw new Error(
        "No employee account is linked to these credentials. Please contact your organization admin.",
      );
    }

    toast.success("Login successful!");

    if (membership) {
      rememberPreferredOrganizationId(membership.organization_id);
      rememberPreferredLoginRole(loginAs === "Employee" ? "Employee" : null);
      setRole(loginAs === "Employee" ? "Employee" : mapMembershipRole(membership.role));
      await navigate({ to: "/app" });
    } else {
      rememberPreferredOrganizationId(null);
      rememberPreferredLoginRole(null);
      await navigate({ to: "/onboarding" });
    }
  };

  const handleSendOtp = async () => {
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail) {
      toast.error("Please enter your email address.");
      return;
    }

    try {
      setOtpSending(true);
      await sendLoginOtp(cleanEmail);
      setOtpSent(true);
      toast.success("Verification link sent! Check your email.");
    } catch (error) {
      console.error("Magic link send error:", error);
      toast.error(error instanceof Error ? error.message : "Unable to send verification link.");
    } finally {
      setOtpSending(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    const cleanEmail = email.trim().toLowerCase();

    if (loginMode === "otp") {
      await handleSendOtp();
      return;
    }

    try {
      setSubmitting(true);
      rememberPreferredLoginRole(loginAs === "Employee" ? "Employee" : null);

      await signIn(cleanEmail, password);
      await completePostLogin();
    } catch (error) {
      rememberPreferredLoginRole(null);
      console.error("Login error:", error);

      const errorMessage =
        error instanceof Error ? error.message : "Login failed. Please check your details.";
      const errorCode =
        typeof error === "object" &&
          error !== null &&
          "code" in error &&
          typeof error.code === "string"
          ? error.code
          : "";
      const needsEmailConfirmation =
        errorCode === "email_not_confirmed" ||
        errorMessage.toLowerCase().includes("email not confirmed");

      toast.error(
        needsEmailConfirmation
          ? "Email confirmation is enabled for this project. Disable Confirm email in Supabase Auth settings to sign in without verification."
          : errorMessage,
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthPageShell contentClassName="max-w-[460px]">
      <div className="auth-panel w-full rounded-3xl p-6 sm:p-8">
        <div className="mt-8 grid h-12 w-12 place-items-center rounded-xl bg-muted">
          <LogIn className="h-6 w-6" />
        </div>

        <h1 className="mt-6 text-3xl font-semibold tracking-tight">Welcome back</h1>

        <p className="mt-2 text-sm text-muted-foreground">
          Sign in to access your TenantOS workspace.
        </p>

        <form onSubmit={handleSubmit} className="mt-7 space-y-5">
          <div className="space-y-1.5">
            <Label>Login as</Label>
            <div className="relative grid grid-cols-2 rounded-xl border border-border/60 bg-muted/30 p-1">
              <div
                aria-hidden="true"
                className={`absolute inset-y-1 left-1 w-[calc(50%-0.25rem)] rounded-lg bg-primary shadow-sm transition-transform duration-300 ease-out ${loginAs === "Employee" ? "translate-x-full" : "translate-x-0"
                  }`}
              />
              <button
                type="button"
                className={`relative z-10 flex h-9 items-center justify-center rounded-lg text-sm font-medium transition-colors duration-200 ${loginAs === "Organization Admin"
                    ? "text-primary-foreground"
                    : "text-muted-foreground hover:text-foreground"
                  }`}
                onClick={() => setLoginAs("Organization Admin")}
              >
                Organization
              </button>
              <button
                type="button"
                className={`relative z-10 flex h-9 items-center justify-center rounded-lg text-sm font-medium transition-colors duration-200 ${loginAs === "Employee"
                    ? "text-primary-foreground"
                    : "text-muted-foreground hover:text-foreground"
                  }`}
                onClick={() => setLoginAs("Employee")}
              >
                Employee
              </button>
            </div>
          </div>

          <div className="space-y-2.5">
            <Label>Sign in method</Label>
            <div className="relative grid grid-cols-2 rounded-xl border border-border/60 bg-muted/30 p-1">
              <div
                aria-hidden="true"
                className={`absolute inset-y-1 left-1 w-[calc(50%-0.25rem)] rounded-lg bg-primary shadow-sm transition-transform duration-300 ease-out ${loginMode === "otp" ? "translate-x-full" : "translate-x-0"
                  }`}
              />
              <button
                type="button"
                className={`relative z-10 flex h-9 items-center justify-center rounded-lg text-sm font-medium transition-colors duration-200 ${loginMode === "password"
                    ? "text-primary-foreground"
                    : "text-muted-foreground hover:text-foreground"
                  }`}
                onClick={() => {
                  setLoginMode("password");
                  setOtpSent(false);
                }}
              >
                Password
              </button>
              <button
                type="button"
                className={`relative z-10 flex h-9 items-center justify-center rounded-lg text-sm font-medium transition-colors duration-200 ${loginMode === "otp"
                    ? "text-primary-foreground"
                    : "text-muted-foreground hover:text-foreground"
                  }`}
                onClick={() => {
                  setLoginMode("otp");
                  setOtpSent(false);
                }}
              >
                <Mail className="mr-1.5 h-4 w-4" />
                Email Link
              </button>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="login-email">Email Address</Label>

            <Input
              id="login-email"
              type="email"
              required
              disabled={loginMode === "otp" && otpSent}
              autoComplete="email"
              placeholder="you@company.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="h-11 rounded-xl"
            />
          </div>

          {loginMode === "password" ? (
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
                  className="auth-password-toggle absolute right-1 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-lg text-muted-foreground hover:text-foreground"
                >
                  {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                </button>
              </div>
            </div>
          ) : otpSent ? (
            <div className="space-y-3 rounded-xl border bg-muted/40 p-4 text-sm">
              <div className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
                <div>
                  <p className="font-medium text-foreground">Check your email</p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    We sent a sign-in verification link to{" "}
                    <span className="font-medium text-foreground">{email.trim().toLowerCase()}</span>.
                    Click the link in that email to sign in.
                  </p>
                </div>
              </div>
              <div className="flex items-center pt-1 text-xs text-muted-foreground">
                <button
                  type="button"
                  onClick={() => setOtpSent(false)}
                  className="hover:text-foreground hover:underline"
                >
                  Change email
                </button>
                <button
                  type="button"
                  disabled={otpSending}
                  onClick={handleSendOtp}
                  className="font-medium text-primary hover:underline disabled:opacity-50"
                >
                  {otpSending ? "Sending..." : "Resend link"}
                </button>
              </div>
            </div>
          ) : (
            <p className="text-xs text-muted-foreground">
              We'll send a verification sign-in link to your email address (no SMTP setup needed).
            </p>
          )}

          <Button
            ripple
            type="submit"
            disabled={submitting || otpSending}
            aria-busy={submitting || otpSending}
            className="auth-submit h-11 w-full rounded-xl"
          >
            {loginMode === "otp"
              ? otpSent
                ? otpSending
                  ? "Resending..."
                  : "Resend verification link"
                : otpSending
                  ? "Sending link..."
                  : "Send verification link"
              : submitting
                ? "Signing in..."
                : "Sign In"}
          </Button>
        </form>

        <p className="mt-6 text-center text-sm text-muted-foreground">
          Don't have an account?{" "}
          <Link to="/signup" className="auth-inline-action font-medium text-primary hover:underline">
            Create account
          </Link>
        </p>

        <p className="mt-2 text-center text-sm text-muted-foreground">
          <Button
            type="button"
            onClick={openForgotPassword}
            variant="link"
            size="sm"
            className="auth-inline-action h-auto p-0 font-medium text-primary hover:underline"
          >
            Forgot password?
          </Button>
        </p>
      </div>

      <Dialog open={forgotOpen} onOpenChange={setForgotOpen}>
        <DialogContent className="auth-panel sm:max-w-md rounded-2xl">
          <DialogHeader>
            <div className="mb-2 grid h-11 w-11 place-items-center rounded-xl bg-primary/10 text-primary">
              {resetSentTo ? (
                <CheckCircle2 className="h-5 w-5" />
              ) : (
                <KeyRound className="h-5 w-5" />
              )}
            </div>
            <DialogTitle>{resetSentTo ? "Check your email" : "Forgot your password?"}</DialogTitle>
            <DialogDescription>
              {resetSentTo
                ? `We sent a password reset link to ${resetSentTo}. Open the link in your email to create a new password.`
                : "Enter your account email and we'll send you a link to set a new password."}
            </DialogDescription>
          </DialogHeader>

          {resetSentTo ? (
            <div className="mt-2 space-y-3">
              <Button
                type="button"
                className="h-10 w-full rounded-xl"
                onClick={() => setForgotOpen(false)}
              >
                Back to Sign In
              </Button>
              <Button
                type="button"
                variant="outline"
                className="h-10 w-full rounded-xl"
                disabled={resetSending}
                onClick={() => setResetSentTo(null)}
              >
                Use a different email
              </Button>
            </div>
          ) : (
            <form onSubmit={handleForgotSubmit} className="mt-2 space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="forgot-email">Email Address</Label>
                <Input
                  id="forgot-email"
                  type="email"
                  required
                  autoFocus
                  placeholder="you@company.com"
                  value={resetEmail}
                  onChange={(e) => setResetEmail(e.target.value)}
                  className="h-11 rounded-xl"
                />
              </div>

              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="outline"
                  className="h-10 flex-1 rounded-xl"
                  onClick={() => setForgotOpen(false)}
                  disabled={resetSending}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  className="auth-submit h-10 flex-1 rounded-xl"
                  disabled={resetSending}
                  aria-busy={resetSending}
                >
                  {resetSending ? "Sending..." : "Send reset link"}
                </Button>
              </div>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </AuthPageShell>
  );
}
