import { useState, type FormEvent } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Clock, Copy, Headphones, Mail, Send } from "lucide-react";
import { toast } from "sonner";
import { PublicSiteLayout } from "@/components/tenant/PublicSiteLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  SUPPORT_EMAIL_DISPLAY,
  SUPPORT_EMAIL_LIST,
  SUPPORT_EMAIL_RECIPIENTS,
} from "@/lib/support-contacts";

export const Route = createFileRoute("/support")({
  head: () => ({
    meta: [
      { title: "Support — TenantOS" },
      {
        name: "description",
        content: "Contact TenantOS support for help with your organization workspace.",
      },
    ],
  }),
  component: SupportPage,
});

function SupportPage() {
  const [email, setEmail] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");

  const copySupportEmail = async () => {
    try {
      await navigator.clipboard.writeText(SUPPORT_EMAIL_LIST);
      toast.success("Support email addresses copied.");
    } catch {
      toast.info(`Contact us at ${SUPPORT_EMAIL_DISPLAY}`);
    }
  };

  const sendSupportMessage = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const body = [email.trim() ? `From: ${email.trim()}` : "", "", message.trim()]
      .filter(Boolean)
      .join("\n");
    const mailto = `mailto:${SUPPORT_EMAIL_RECIPIENTS}?subject=${encodeURIComponent(
      subject.trim(),
    )}&body=${encodeURIComponent(body)}`;
    window.location.href = mailto;
  };

  return (
    <PublicSiteLayout>
      <section className="mx-auto w-full max-w-3xl rounded-3xl border bg-card p-6 shadow-sm sm:p-10">
        <div className="flex items-start gap-4">
          <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
            <Headphones className="h-6 w-6" />
          </span>
          <div>
            <h1 className="text-3xl font-semibold tracking-tight">TenantOS Support</h1>
            <p className="mt-2 text-muted-foreground">
              Have questions or need help setting up your organization? Contact our support team.
            </p>
          </div>
        </div>

        <div className="mt-7 grid gap-4 rounded-2xl border bg-muted/40 p-5 sm:grid-cols-2">
          <div className="flex gap-3">
            <Mail className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
            <div>
              <p className="text-sm text-muted-foreground">Support Emails</p>
              <p className="whitespace-pre-line break-all font-medium">
                {SUPPORT_EMAIL_DISPLAY}
              </p>
              <button
                type="button"
                onClick={copySupportEmail}
                className="mt-2 inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline"
              >
                <Copy className="h-3.5 w-3.5" />
                Copy emails
              </button>
            </div>
          </div>
          <div className="flex gap-3">
            <Clock className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
            <div>
              <p className="text-sm text-muted-foreground">Support Hours</p>
              <p className="font-medium">Mon – Sat</p>
              <p className="text-sm text-muted-foreground">9:00 AM – 7:00 PM IST</p>
            </div>
          </div>
        </div>

        <form onSubmit={sendSupportMessage} className="mt-7 space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="support-email">Your Email</Label>
            <Input
              id="support-email"
              type="email"
              required
              placeholder="you@company.com"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="support-subject">Subject</Label>
            <Input
              id="support-subject"
              required
              placeholder="Question about organization setup"
              value={subject}
              onChange={(event) => setSubject(event.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="support-message">Message</Label>
            <Textarea
              id="support-message"
              required
              rows={5}
              placeholder="Describe how we can help you..."
              value={message}
              onChange={(event) => setMessage(event.target.value)}
            />
          </div>
          <Button type="submit" className="w-full sm:w-auto">
            <Send />
            Send Message
          </Button>
        </form>
      </section>
    </PublicSiteLayout>
  );
}
