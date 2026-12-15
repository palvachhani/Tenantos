import type { FormEvent } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  Headphones,
  Layers,
  MessageCircle,
  Send,
  Sparkles,
  Users,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PublicSiteLayout } from "@/components/tenant/PublicSiteLayout";
import { Textarea } from "@/components/ui/textarea";
import { SUPPORT_EMAIL_RECIPIENTS } from "@/lib/support-contacts";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Welcome to TenantOS — Multi-Tenant B2B Workspace" },
      {
        name: "description",
        content:
          "Manage organizations, employees, attendance, payroll, and role-based access in one secure TenantOS workspace.",
      },
    ],
  }),
  component: WelcomePage,
});

function WelcomePage() {
  const sendQuestion = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const email = String(formData.get("email") ?? "").trim();
    const question = String(formData.get("question") ?? "").trim();
    const mailto = `mailto:${SUPPORT_EMAIL_RECIPIENTS}?subject=${encodeURIComponent(
      "Question from TenantOS website",
    )}&body=${encodeURIComponent(`From: ${email}\n\n${question}`)}`;
    window.location.href = mailto;
  };

  return (
    <PublicSiteLayout>
      <section
        id="welcome"
        className="grid gap-6 rounded-3xl border bg-card/70 p-4 shadow-sm lg:grid-cols-[1.08fr_0.92fr] lg:p-5"
      >
        <div className="relative flex min-h-[530px] flex-col justify-between overflow-hidden rounded-2xl bg-gradient-to-br from-blue-50 via-slate-50 to-sky-100 p-7 dark:from-slate-800 dark:via-slate-900 dark:to-blue-950 sm:p-9">
          <div className="absolute -right-20 -top-20 h-64 w-64 rounded-full bg-blue-300/25 blur-2xl dark:bg-blue-500/15" />
          <div className="absolute -bottom-24 -left-16 h-52 w-52 rounded-full bg-sky-300/25 blur-2xl dark:bg-sky-400/10" />
          <div>
            <span className="inline-flex items-center gap-2 rounded-full bg-blue-100 px-3 py-1.5 text-xs font-semibold text-primary dark:bg-blue-950 dark:text-blue-200">
              <Sparkles className="h-4 w-4" />
              Welcome to TenantOS
            </span>
            <h1 className="relative mt-5 max-w-2xl text-4xl font-semibold leading-tight tracking-tight text-slate-900 dark:text-white sm:text-5xl">
              One platform. Every organization. Completely isolated.
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg">
              TenantOS is a multi-tenant B2B workspace built to manage organizations, employees,
              attendance, leaves, payroll, tasks, and role-based access from one secure hub.
            </p>
            <div className="mt-5 flex flex-wrap gap-x-5 gap-y-2 text-sm text-muted-foreground">
              <span className="inline-flex items-center gap-1.5">
                <Check className="h-4 w-4 text-primary" />
                Tenant isolation
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Check className="h-4 w-4 text-primary" />
                Role-based access
              </span>
            </div>
          </div>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Button asChild size="lg" className="h-12 rounded-xl px-6 shadow-md shadow-primary/15">
              <Link to="/signup">
                Get Started
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
            <Button asChild size="lg" variant="outline" className="h-12 rounded-xl px-6">
              <Link to="/further-information">
                Explore Features
                <ArrowUpRight className="h-4 w-4" />
              </Link>
            </Button>
          </div>
        </div>

        <div className="relative flex min-h-[530px] flex-col overflow-hidden rounded-2xl bg-slate-950 p-5 text-white sm:p-7">
          <div className="absolute -right-16 -top-20 h-52 w-52 rounded-full bg-blue-500/20 blur-3xl" />
          <div className="absolute -bottom-20 -left-20 h-48 w-48 rounded-full bg-sky-400/10 blur-3xl" />
          <div className="relative flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-blue-200">
                Live workspace
              </p>
              <h2 className="mt-1 text-xl font-semibold">Organization overview</h2>
            </div>
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-white/10 ring-1 ring-white/10">
              <Layers className="h-5 w-5 text-blue-200" />
            </span>
          </div>

          <div className="relative mt-6 grid grid-cols-2 gap-3">
            <div className="rounded-2xl border border-white/10 bg-white/[0.07] p-4 backdrop-blur">
              <Users className="h-5 w-5 text-sky-300" />
              <strong className="mt-4 block text-2xl">248</strong>
              <span className="mt-1 block text-xs text-slate-300">Active employees</span>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/[0.07] p-4 backdrop-blur">
              <Check className="h-5 w-5 text-blue-300" />
              <strong className="mt-4 block text-2xl">94%</strong>
              <span className="mt-1 block text-xs text-slate-300">Tasks on track</span>
            </div>
          </div>

          <div className="relative mt-3 flex-1 rounded-2xl border border-white/10 bg-white/[0.07] p-4 backdrop-blur">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-semibold">Weekly activity</p>
                <p className="mt-1 text-xs text-slate-400">Organization performance</p>
              </div>
              <span className="rounded-full bg-blue-400/15 px-2.5 py-1 text-xs font-medium text-blue-200">
                +12.5%
              </span>
            </div>
            <div className="mt-6 flex h-32 items-end justify-between gap-2" aria-hidden="true">
              {[42, 58, 48, 72, 64, 86, 78].map((height, index) => (
                <div key={index} className="flex h-full flex-1 items-end">
                  <div
                    className="w-full rounded-t-md bg-gradient-to-t from-blue-700 to-sky-300"
                    style={{ height: `${height}%`, opacity: 0.55 + index * 0.06 }}
                  />
                </div>
              ))}
            </div>
          </div>

          <Link
            to="/support"
            className="relative mt-3 flex items-center justify-between rounded-xl border border-white/10 bg-white/[0.06] px-4 py-3 text-left transition hover:bg-white/10"
          >
            <span>
              <span className="block text-sm font-medium">Need workspace support?</span>
              <span className="mt-0.5 block text-xs text-slate-400">Our team is ready to help</span>
            </span>
            <span className="grid h-9 w-9 place-items-center rounded-lg bg-blue-500/20 text-blue-200">
              <Headphones className="h-4 w-4" />
            </span>
          </Link>
        </div>
      </section>

      <section className="grid gap-6 rounded-3xl border bg-card p-6 shadow-sm sm:p-8 lg:grid-cols-[0.8fr_1.2fr] lg:gap-10">
        <div className="flex flex-col justify-center">
          <span className="grid h-12 w-12 place-items-center rounded-xl bg-primary/10 text-primary">
            <MessageCircle className="h-6 w-6" />
          </span>
          <h2 className="mt-4 text-2xl font-semibold tracking-tight">
            Have a question? Ask here.
          </h2>
          <p className="mt-2 max-w-md text-muted-foreground">
            Send our team your question and we'll get back to you. Your email app will open so you
            can send it directly to TenantOS Support.
          </p>
        </div>

        <form onSubmit={sendQuestion} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="question-email">Your email</Label>
            <Input
              id="question-email"
              name="email"
              type="email"
              required
              placeholder="you@company.com"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="question-message">Your question</Label>
            <Textarea
              id="question-message"
              name="question"
              required
              rows={4}
              placeholder="What would you like to know?"
            />
          </div>
          <Button type="submit">
            <Send />
            Send Question
          </Button>
        </form>
      </section>
    </PublicSiteLayout>
  );
}
