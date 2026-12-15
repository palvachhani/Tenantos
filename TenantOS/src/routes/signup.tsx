
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import {
  Eye,
  EyeOff,
  UserCircle2,
  Building2,
  Users,
  ShieldCheck,
  Headphones,
  Mail,
  Copy,
  Clock,
  Send,
  Check,
  Circle,
} from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { AuthLogo } from "@/components/tenant/AuthLogo";
import { useAuth } from "@/lib/auth-context";
import { supabase } from "@/lib/supabase";
import {
  SUPPORT_EMAIL_DISPLAY,
  SUPPORT_EMAIL_LIST,
  SUPPORT_EMAIL_RECIPIENTS,
} from "@/lib/support-contacts";
import {
  loadSignupStep1Draft,
  saveSignupStep1Draft,
} from "@/lib/organization-details";

export const Route = createFileRoute("/signup")({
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
  const [showConfirm, setShowConfirm] = useState(false);
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [legalDialog, setLegalDialog] = useState<"terms" | "privacy" | null>(
    null
  );
  const [submitting, setSubmitting] = useState(false);

  const passwordRules = [
    { label: "At least 8 characters (min 6)", met: password.length >= 8 },
    {
      label: "Uppercase & lowercase letters",
      met: /[a-z]/.test(password) && /[A-Z]/.test(password),
    },
    { label: "At least one number", met: /\d/.test(password) },
    {
      label: "Special character (!@#$...)",
      met: /[^A-Za-z0-9]/.test(password),
    },
  ];
  const metRuleCount = passwordRules.filter((rule) => rule.met).length;
  const passwordStrength =
    password.length < 6 || metRuleCount <= 1
      ? {
          label: "Weak",
          bars: 1,
          textClass: "text-destructive",
          barClass: "bg-destructive",
        }
      : metRuleCount <= 3
        ? {
            label: "Medium",
            bars: 2,
            textClass: "text-warning",
            barClass: "bg-warning",
          }
        : {
            label: "Strong",
            bars: 3,
            textClass: "text-success",
            barClass: "bg-success",
          };

  const [supportOpen, setSupportOpen] = useState(false);
  const [supportEmailInput, setSupportEmailInput] = useState("");
  const [supportSubject, setSupportSubject] = useState("");
  const [supportMessage, setSupportMessage] = useState("");

  const openSupportDialog = () => {
    setSupportEmailInput((prev) => prev || email.trim());
    setSupportOpen(true);
  };

  const handleCopySupportEmail = async () => {
    try {
      await navigator.clipboard.writeText(SUPPORT_EMAIL_LIST);
      toast.success("Support email copied to clipboard.");
    } catch {
      toast.info(`Contact us at ${SUPPORT_EMAIL_DISPLAY}`);
    }
  };

  const handleSupportSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const sender = supportEmailInput.trim();
    const subject = supportSubject.trim() || "TenantOS Sign Up Support Request";
    const bodyText = [
      sender ? `From: ${sender}` : "",
      firstName || lastName ? `Name: ${`${firstName} ${lastName}`.trim()}` : "",
      "",
      supportMessage.trim(),
    ]
      .filter(Boolean)
      .join("\n");

    const mailtoUrl = `mailto:${SUPPORT_EMAIL_RECIPIENTS}?subject=${encodeURIComponent(
      subject
    )}&body=${encodeURIComponent(bodyText)}`;

    window.location.href = mailtoUrl;
    toast.success("Opening your email app to send the support message.");
    setSupportSubject("");
    setSupportMessage("");
    setSupportOpen(false);
  };

  useEffect(() => {
    const draft = loadSignupStep1Draft();
    if (!draft) return;
    setFirstName((prev) => prev || draft.firstName);
    setLastName((prev) => prev || draft.lastName);
    setEmail((prev) => prev || draft.email);
    setPhone((prev) => prev || draft.phone);
  }, []);

  useEffect(() => {
    if (!firstName && !lastName && !email && !phone) return;
    saveSignupStep1Draft({
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      email: email.trim().toLowerCase(),
      phone: phone.trim(),
    });
  }, [firstName, lastName, email, phone]);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    const cleanFirstName = firstName.trim();
    const cleanLastName = lastName.trim();
    const cleanEmail = email.trim().toLowerCase();
    const cleanPhone = phone.trim();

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

    if (password !== confirmPassword) {
      toast.error("Passwords do not match.");
      return;
    }

    if (!acceptedTerms) {
      toast.error("Please accept the Terms of Service and Privacy Policy.");
      return;
    }

    try {
      setSubmitting(true);

      saveSignupStep1Draft({
        firstName: cleanFirstName,
        lastName: cleanLastName,
        email: cleanEmail,
        phone: cleanPhone,
      });

      // Create the Supabase authentication account.
      await signUp(
        cleanEmail,
        password,
        cleanFirstName,
        cleanLastName,
        cleanPhone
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
          <AuthLogo />
        </div>

        <Button
          type="button"
          variant="outline"
          onClick={openSupportDialog}
          className="rounded-xl bg-card/70"
        >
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
          <div className="flex items-center justify-between">
            <div className="grid h-12 w-12 place-items-center rounded-xl bg-muted">
              <UserCircle2 className="h-6 w-6" />
            </div>
            <span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-medium text-primary">
              Step 1 of 2
            </span>
          </div>

          <h1 className="mt-6 text-3xl font-semibold tracking-tight">
            Create an account
          </h1>

          <p className="mt-1 text-sm text-muted-foreground">
            Enter your details first, then add your organization details next.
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

              {password.length > 0 && (
                <div className="space-y-2 pt-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-muted-foreground">
                      Password strength
                    </span>
                    <span className={`font-semibold ${passwordStrength.textClass}`}>
                      {passwordStrength.label}
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    {[1, 2, 3].map((step) => (
                      <div
                        key={step}
                        className={`h-1.5 rounded-full transition-colors ${
                          step <= passwordStrength.bars
                            ? passwordStrength.barClass
                            : "bg-muted"
                        }`}
                      />
                    ))}
                  </div>
                  <ul className="grid grid-cols-1 gap-1 pt-0.5 text-xs sm:grid-cols-2">
                    {passwordRules.map((rule) => (
                      <li
                        key={rule.label}
                        className={`flex items-center gap-1.5 ${
                          rule.met ? "text-success" : "text-muted-foreground"
                        }`}
                      >
                        {rule.met ? (
                          <Check className="h-3.5 w-3.5 shrink-0" />
                        ) : (
                          <Circle className="h-3 w-3 shrink-0 opacity-60" />
                        )}
                        <span>{rule.label}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="cpw">
                Confirm Password <span className="text-destructive">*</span>
              </Label>

              <div className="relative">
                <Input
                  id="cpw"
                  required
                  minLength={6}
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  type={showConfirm ? "text" : "password"}
                  placeholder="Re-enter your password"
                  className="h-11 rounded-xl pr-10"
                />

                <button
                  type="button"
                  aria-label="Toggle confirm password"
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
              {confirmPassword.length > 0 && (
                <p
                  className={`text-xs font-medium ${
                    password === confirmPassword
                      ? "text-success"
                      : "text-destructive"
                  }`}
                >
                  {password === confirmPassword
                    ? "Passwords match"
                    : "Passwords do not match"}
                </p>
              )}
            </div>
          </div>

          <div className="mt-5 flex items-start gap-2.5">
            <Checkbox
              id="accept-terms"
              checked={acceptedTerms}
              onCheckedChange={(checked) => setAcceptedTerms(checked === true)}
              className="mt-0.5"
            />
            <label
              htmlFor="accept-terms"
              className="cursor-pointer text-xs leading-relaxed text-muted-foreground"
            >
              I agree to the{" "}
              <button
                type="button"
                onClick={() => setLegalDialog("terms")}
                className="font-medium text-primary hover:underline"
              >
                Terms of Service
              </button>{" "}
              and{" "}
              <button
                type="button"
                onClick={() => setLegalDialog("privacy")}
                className="font-medium text-primary hover:underline"
              >
                Privacy Policy
              </button>
              . <span className="text-destructive">*</span>
            </label>
          </div>

          <Button
            type="submit"
            disabled={submitting || !acceptedTerms}
            className="mt-5 h-11 w-full rounded-xl"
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

      <Dialog open={supportOpen} onOpenChange={setSupportOpen}>
        <DialogContent className="sm:max-w-lg rounded-2xl">
          <DialogHeader>
            <div className="mb-2 grid h-11 w-11 place-items-center rounded-xl bg-primary/10 text-primary">
              <Headphones className="h-5 w-5" />
            </div>
            <DialogTitle>TenantOS Support</DialogTitle>
            <DialogDescription>
              Need help creating your account or setting up your organization?
              Contact our support team below.
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-3 rounded-xl border bg-muted/40 p-4 text-sm sm:grid-cols-2">
            <div className="flex items-start gap-2.5">
              <Mail className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
              <div className="min-w-0 flex-1">
                <p className="text-xs text-muted-foreground">Support Emails</p>
                <p className="whitespace-pre-line break-all text-xs font-medium">
                  {SUPPORT_EMAIL_DISPLAY}
                </p>
                <button
                  type="button"
                  onClick={handleCopySupportEmail}
                  className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                >
                  <Copy className="h-3 w-3" /> Copy emails
                </button>
              </div>
            </div>

            <div className="flex items-start gap-2.5">
              <Clock className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
              <div>
                <p className="text-xs text-muted-foreground">Support Hours</p>
                <p className="font-medium">Mon – Sat</p>
                <p className="text-xs text-muted-foreground">
                  9:00 AM – 7:00 PM IST
                </p>
              </div>
            </div>
          </div>

          <form onSubmit={handleSupportSubmit} className="space-y-3.5">
            <div className="space-y-1.5">
              <Label htmlFor="support-email">Your Email</Label>
              <Input
                id="support-email"
                type="email"
                required
                placeholder="you@company.com"
                value={supportEmailInput}
                onChange={(e) => setSupportEmailInput(e.target.value)}
                className="h-10 rounded-xl"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="support-subject">Subject</Label>
              <Input
                id="support-subject"
                required
                placeholder="e.g. Help with organization setup"
                value={supportSubject}
                onChange={(e) => setSupportSubject(e.target.value)}
                className="h-10 rounded-xl"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="support-message">Message</Label>
              <Textarea
                id="support-message"
                required
                rows={3}
                placeholder="Describe how we can help you..."
                value={supportMessage}
                onChange={(e) => setSupportMessage(e.target.value)}
                className="rounded-xl"
              />
            </div>

            <div className="flex gap-2 pt-1">
              <Button
                type="button"
                variant="outline"
                onClick={() => setSupportOpen(false)}
                className="h-10 flex-1 rounded-xl"
              >
                Close
              </Button>
              <Button type="submit" className="h-10 flex-1 rounded-xl">
                <Send className="h-4 w-4" />
                Send Message
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog
        open={legalDialog !== null}
        onOpenChange={(open) => {
          if (!open) setLegalDialog(null);
        }}
      >
        <DialogContent className="sm:max-w-lg rounded-2xl">
          <DialogHeader>
            <DialogTitle>
              {legalDialog === "terms" ? "Terms of Service" : "Privacy Policy"}
            </DialogTitle>
            <DialogDescription>
              {legalDialog === "terms"
                ? "Summary of TenantOS workspace terms for organizations and team members."
                : "How TenantOS handles your account and organization data."}
            </DialogDescription>
          </DialogHeader>

          {legalDialog === "terms" ? (
            <div className="space-y-2.5 text-sm text-muted-foreground">
              <p>
                By creating a TenantOS account, you confirm that you are
                authorized to set up and administer a workspace on behalf of
                your organization.
              </p>
              <p>
                Organization Admins are responsible for managing employee roles,
                access permissions, and accurate organization profile details.
              </p>
              <p>
                You agree not to misuse platform resources, attempt unauthorized
                cross-tenant data access, or share account credentials.
              </p>
            </div>
          ) : (
            <div className="space-y-2.5 text-sm text-muted-foreground">
              <p>
                TenantOS collects only the information needed to authenticate
                your account and isolate your organization&apos;s workspace data
                using row-level security.
              </p>
              <p>
                Organization and employee records belong to your tenant and are
                never shared across other organizations on the platform.
              </p>
              <p>
                For data requests or account deletion, contact{" "}
                <span className="whitespace-pre-line break-all font-medium text-foreground">
                  {SUPPORT_EMAIL_DISPLAY}
                </span>
                .
              </p>
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setLegalDialog(null)}
              className="rounded-xl"
            >
              Close
            </Button>
            <Button
              type="button"
              onClick={() => {
                setAcceptedTerms(true);
                setLegalDialog(null);
              }}
              className="rounded-xl"
            >
              Accept &amp; Continue
            </Button>
          </div>
        </DialogContent>
      </Dialog>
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
