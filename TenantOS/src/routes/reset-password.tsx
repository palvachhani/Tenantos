import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { AlertCircle, CheckCircle2, Eye, EyeOff, KeyRound } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { AuthLogo } from "@/components/tenant/AuthLogo";

import { useAuth } from "@/lib/auth-context";
import { supabase } from "@/lib/supabase";

export const Route = createFileRoute("/reset-password")({
  head: () => ({
    meta: [{ title: "Reset Password — TenantOS" }],
  }),
  component: ResetPassword,
});

function ResetPassword() {
  const navigate = useNavigate();
  const { updatePassword, resetPassword, signOut } = useAuth();

  const [checking, setChecking] = useState(true);
  const [hasRecoverySession, setHasRecoverySession] = useState(false);
  const [linkError, setLinkError] = useState<string | null>(null);

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [updated, setUpdated] = useState(false);

  const [resendEmail, setResendEmail] = useState("");
  const [resending, setResending] = useState(false);

  useEffect(() => {
    let mounted = true;

    const searchParams = new URLSearchParams(window.location.search);
    const hashParams = new URLSearchParams(
      window.location.hash.replace(/^#/, "")
    );

    const urlError =
      searchParams.get("error_description") ||
      hashParams.get("error_description") ||
      searchParams.get("error") ||
      hashParams.get("error");

    if (urlError) {
      setLinkError(urlError.replace(/\+/g, " "));
      setChecking(false);
      return;
    }

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (!mounted) return;
      if (event === "PASSWORD_RECOVERY" || (event === "SIGNED_IN" && session)) {
        setHasRecoverySession(true);
        setChecking(false);
      }
    });

    const verifyRecovery = async () => {
      try {
        const tokenHash = searchParams.get("token_hash");
        const type = searchParams.get("type");

        if (tokenHash && type === "recovery") {
          const { error } = await supabase.auth.verifyOtp({
            token_hash: tokenHash,
            type: "recovery",
          });
          if (error) throw error;
        }

        const { data, error } = await supabase.auth.getSession();
        if (error) throw error;

        if (!mounted) return;
        if (data.session) {
          setHasRecoverySession(true);
          setChecking(false);
          return;
        }

        // Allow brief time for Supabase URL/PKCE detection to finish if code/hash exists.
        const hasAuthParams =
          searchParams.has("code") ||
          hashParams.has("access_token") ||
          hashParams.has("type");

        if (hasAuthParams) {
          setTimeout(async () => {
            if (!mounted) return;
            const { data: retryData } = await supabase.auth.getSession();
            if (!mounted) return;
            setHasRecoverySession(Boolean(retryData.session));
            setChecking(false);
          }, 800);
        } else {
          setChecking(false);
        }
      } catch (err) {
        if (!mounted) return;
        setLinkError(
          err instanceof Error
            ? err.message
            : "This password reset link is invalid or has expired."
        );
        setChecking(false);
      }
    };

    void verifyRecovery();

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (password.length < 6) {
      toast.error("Password must contain at least 6 characters.");
      return;
    }

    if (password !== confirmPassword) {
      toast.error("Passwords do not match.");
      return;
    }

    try {
      setSubmitting(true);
      await updatePassword(password);
      setUpdated(true);
      toast.success("Password updated successfully! Please sign in.");

      try {
        await signOut();
      } catch {
        // Ignore signOut cleanup errors after password update.
      }
    } catch (error) {
      console.error("Password update error:", error);
      toast.error(
        error instanceof Error
          ? error.message
          : "Unable to update your password."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleResend = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const cleanEmail = resendEmail.trim().toLowerCase();
    if (!cleanEmail) {
      toast.error("Please enter your email address.");
      return;
    }

    try {
      setResending(true);
      await resetPassword(cleanEmail);
      toast.success("New password reset link sent! Check your email.");
      await navigate({ to: "/login" });
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Unable to send password reset link."
      );
    } finally {
      setResending(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-sky px-5 py-10">
      <div className="w-full max-w-md rounded-3xl border bg-card p-8 shadow-sm">
        <AuthLogo />

        {checking ? (
          <div className="mt-8 py-6 text-center">
            <div className="mx-auto grid h-12 w-12 place-items-center rounded-xl bg-muted">
              <KeyRound className="h-6 w-6 animate-pulse" />
            </div>
            <h1 className="mt-5 text-2xl font-semibold tracking-tight">
              Verifying reset link
            </h1>
            <p className="mt-2 text-sm text-muted-foreground">
              Please wait while we verify your password recovery session...
            </p>
          </div>
        ) : updated ? (
          <div className="mt-8">
            <div className="grid h-12 w-12 place-items-center rounded-xl bg-primary/10 text-primary">
              <CheckCircle2 className="h-6 w-6" />
            </div>
            <h1 className="mt-6 text-3xl font-semibold tracking-tight">
              Password updated
            </h1>
            <p className="mt-2 text-sm text-muted-foreground">
              Your password has been changed. You can now sign in with your new
              password.
            </p>
            <Button asChild className="mt-7 h-11 w-full rounded-xl">
              <Link to="/login">Go to Sign In</Link>
            </Button>
          </div>
        ) : hasRecoverySession ? (
          <>
            <div className="mt-8 grid h-12 w-12 place-items-center rounded-xl bg-muted">
              <KeyRound className="h-6 w-6" />
            </div>

            <h1 className="mt-6 text-3xl font-semibold tracking-tight">
              Set new password
            </h1>

            <p className="mt-2 text-sm text-muted-foreground">
              Choose a strong new password for your TenantOS account.
            </p>

            <form onSubmit={handleSubmit} className="mt-7 space-y-5">
              <div className="space-y-1.5">
                <Label htmlFor="new-password">New Password</Label>
                <div className="relative">
                  <Input
                    id="new-password"
                    type={showPassword ? "text" : "password"}
                    required
                    minLength={6}
                    autoComplete="new-password"
                    placeholder="At least 6 characters"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="h-11 rounded-xl pr-10"
                  />
                  <button
                    type="button"
                    aria-label="Toggle new password visibility"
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

              <div className="space-y-1.5">
                <Label htmlFor="confirm-new-password">
                  Confirm New Password
                </Label>
                <div className="relative">
                  <Input
                    id="confirm-new-password"
                    type={showConfirm ? "text" : "password"}
                    required
                    minLength={6}
                    autoComplete="new-password"
                    placeholder="Re-enter your new password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="h-11 rounded-xl pr-10"
                  />
                  <button
                    type="button"
                    aria-label="Toggle confirm password visibility"
                    onClick={() => setShowConfirm(!showConfirm)}
                    className="absolute right-3 top-3 text-muted-foreground"
                  >
                    {showConfirm ? (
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
                {submitting ? "Updating password..." : "Update Password"}
              </Button>
            </form>
          </>
        ) : (
          <div className="mt-8">
            <div className="grid h-12 w-12 place-items-center rounded-xl bg-destructive/10 text-destructive">
              <AlertCircle className="h-6 w-6" />
            </div>

            <h1 className="mt-6 text-2xl font-semibold tracking-tight">
              Reset link invalid or expired
            </h1>

            <p className="mt-2 text-sm text-muted-foreground">
              {linkError ||
                "Your password reset link has expired or was already used. Request a new link below."}
            </p>

            <form onSubmit={handleResend} className="mt-6 space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="resend-email">Email Address</Label>
                <Input
                  id="resend-email"
                  type="email"
                  required
                  placeholder="you@company.com"
                  value={resendEmail}
                  onChange={(e) => setResendEmail(e.target.value)}
                  className="h-11 rounded-xl"
                />
              </div>
              <Button
                type="submit"
                disabled={resending}
                className="h-11 w-full rounded-xl"
              >
                {resending ? "Sending..." : "Send new reset link"}
              </Button>
            </form>

            <p className="mt-6 text-center text-sm text-muted-foreground">
              Remembered your password?{" "}
              <Link to="/login" className="font-medium text-primary">
                Back to Sign In
              </Link>
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
