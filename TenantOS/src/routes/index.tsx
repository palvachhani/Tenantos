import { useEffect, useState, type FormEvent } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowRight,
  Check,
  Building2,
  CalendarDays,
  ClipboardCheck,
  FileText,
  Layers,
  MessageCircle,
  Send,
  Sparkles,
  Users,
  WalletCards,
  ShieldCheck,
} from "lucide-react";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PublicSiteLayout } from "@/components/tenant/PublicSiteLayout";
import { Textarea } from "@/components/ui/textarea";
import { SUPPORT_EMAIL_RECIPIENTS } from "@/lib/support-contacts";
import { ORGANIZATION_PLANS } from "@/lib/organization-details";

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

const TOOL_PREVIEWS = [
  {
    id: "organizations",
    label: "Organizations",
    description: "Organization dashboard overview — manage workspaces, metrics, and tenant-isolated settings.",
    image: "/previews/organizations.png",
  },
  {
    id: "employees",
    label: "Employees",
    description: "Employee dashboard overview — track tasks, leave balance, quick links, and team updates.",
    image: "/previews/employees.png",
  },
  {
    id: "attendance",
    label: "Attendance & leave",
    description: "Track daily check-ins, time off requests, and team availability.",
    image: "/previews/attendance.png",
  },
  {
    id: "payroll",
    label: "Payroll",
    description: "Review pay cycles, salary records, and compensation summaries.",
    image: "/previews/payroll.png",
  },
  {
    id: "projects",
    label: "Projects",
    description: "Coordinate tasks, milestones, and team deliverables in one place.",
    image: "/previews/projects.png",
  },
] as const;

function WelcomePage() {
  const [activeTool, setActiveTool] = useState<(typeof TOOL_PREVIEWS)[number]["id"]>("organizations");
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const selectedPreview = TOOL_PREVIEWS.find((item) => item.id === activeTool) ?? TOOL_PREVIEWS[0];

  useEffect(() => {
    const timer = window.setInterval(() => {
      setActiveTool((current) => {
        const index = TOOL_PREVIEWS.findIndex((item) => item.id === current);
        const nextIndex = (index + 1) % TOOL_PREVIEWS.length;
        return TOOL_PREVIEWS[nextIndex]?.id ?? "organizations";
      });
    }, 3500);

    return () => window.clearInterval(timer);
  }, [activeTool]);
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
    <PublicSiteLayout interactive>
      <section
        id="welcome"
        className="grid gap-8 py-4 lg:grid-cols-[1.08fr_0.92fr] lg:items-center lg:py-8"
      >
        <div className="flex flex-col justify-between p-2 sm:p-5">
          <div>
            <div className="text-2xl font-bold tracking-tight text-primary sm:text-5xl lg:text-5xl">
              TenantOS - Multi Tenant HR Workspace
            </div>
            <h1 className="relative mt-5 max-w-2xl text-4xl font-semibold leading-tight tracking-tight text-foreground sm:text-5xl">
              One platform. Every organization. One focused workspace.
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg">
              TenantOS brings organization management and everyday team operations together. Manage
              employees, attendance, leave, payroll, tasks, and documents in one workspace.
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
              {["Organization management", "Role-based access", "Team operations"].map((item) => (
                <span key={item} className="inline-flex items-center gap-1.5">
                  <Check className="h-4 w-4" />
                  {item}
                </span>
              ))}
            </div>
          </div>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Button ripple asChild size="lg" className="h-12 rounded-xl px-6">
              <Link to="/signup">
                Start Your Organization
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
          </div>
        </div>

        <div
          data-cursor-glow
          className="flex min-h-[440px] flex-col rounded-2xl border bg-card p-5 shadow-sm sm:p-7"
        >
          <div className="relative flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">
                Organization Workspace
              </p>
              <h2 className="mt-1 text-xl font-semibold">Your team, organized</h2>
              <p className="mt-1 text-xs text-muted-foreground">Everyday tools in one place</p>
            </div>
            <span className="grid h-10 w-10 place-items-center rounded-xl border bg-background">
              <Building2 className="h-5 w-5" />
            </span>
          </div>

          <div className="mt-6 grid flex-1 gap-3 sm:grid-cols-2">
            {[
              { icon: Users, title: "Employees", detail: "Team directory and roles" },
              {
                icon: CalendarDays,
                title: "Attendance & leave",
                detail: "Track time and requests",
              },
              { icon: ClipboardCheck, title: "Tasks & projects", detail: "Coordinate team work" },
              {
                icon: WalletCards,
                title: "Payroll & documents",
                detail: "Keep records together",
              },
            ].map(({ icon: Icon, title, detail }) => (
              <div
                key={title}
                className="flex items-start gap-3 rounded-xl border bg-background p-4"
              >
                <Icon className="mt-0.5 h-5 w-5 shrink-0 text-muted-foreground" />
                <div>
                  <h3 className="text-sm font-semibold">{title}</h3>
                  <p className="mt-1 text-xs text-muted-foreground">{detail}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="space-y-8 border-y py-10 sm:py-12">
        <div className="grid gap-4 sm:grid-cols-[0.75fr_1.25fr] sm:items-center">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">
              Built for growing teams
            </p>
            <p className="mt-1.5 text-base text-muted-foreground">
              The tools your organization uses every day
            </p>
          </div>
          <div className="flex flex-wrap gap-x-8 gap-y-3 text-base" role="tablist" aria-label="Workspace tools">
            {TOOL_PREVIEWS.map((item) => {
              const isActive = item.id === activeTool;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setActiveTool(item.id)}
                  className={`cursor-pointer bg-transparent p-0 text-base transition-colors duration-300 focus-visible:outline-none focus-visible:underline ${isActive
                    ? "font-bold text-foreground"
                    : "font-normal text-muted-foreground hover:text-foreground"
                    }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="mx-auto w-full max-w-6xl pt-2">
          <p className="mb-5 text-center text-base text-muted-foreground transition-opacity duration-500">
            {selectedPreview.description}
          </p>
          <p className="mt-3 leading-relaxed text-muted-foreground">
            From onboarding a small team to coordinating multiple departments, keep people,
            requests, payroll, tasks, and documents organized.
          </p>
          <Button ripple asChild className="mt-6 rounded-xl">
            <Link to="/about">
              Learn About TenantOS
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          {[
            {
              icon: ShieldCheck,
              title: "Organization workspaces",
              text: "Keep each organization's records in its own workspace.",
            },
            {
              icon: Users,
              title: "Role-based access",
              text: "Support Super Admin, Organization Admin, and Employee roles.",
            },
            {
              icon: Sparkles,
              title: "Guided onboarding",
              text: "Set up an account and organization profile step by step.",
            },
            {
              icon: Layers,
              title: "Team operations",
              text: "Manage people, leave, payroll, tasks, and documents together.",
            },
          ].map(({ icon: Icon, title, text }) => (
            <article data-cursor-glow key={title} className="rounded-2xl border bg-card p-5">
              <Icon className="h-5 w-5 text-muted-foreground" />
              <h3 className="mt-4 font-semibold">{title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{text}</p>
            </article>
          ))}
        </div>
      </section>

      <section data-cursor-glow className="rounded-3xl border bg-card p-6 shadow-sm sm:p-8">
        <div className="mx-auto max-w-2xl text-center">
          <span className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">
            Workspace Suite
          </span>
          <h2 className="mt-2 text-3xl font-semibold tracking-tight">
            Everything included in your TenantOS workspace
          </h2>
          <p className="mt-3 text-muted-foreground">
            Manage employees, approvals, projects, payroll, documents, and reporting from one
            isolated workspace.
          </p>
        </div>
        <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {[
            {
              icon: Users,
              title: "Employees & Departments",
              text: "Maintain a team directory, assign departments, and manage member statuses.",
            },
            {
              icon: CalendarDays,
              title: "Leave Management",
              text: "Submit, review, and track employee leave requests.",
            },
            {
              icon: ClipboardCheck,
              title: "Tasks & Projects",
              text: "Create projects, assign tasks, and track progress.",
            },
            {
              icon: WalletCards,
              title: "Payroll",
              text: "Manage payroll summaries and employee salary information.",
            },
            {
              icon: FileText,
              title: "Documents",
              text: "Keep company policies and employee documents organized.",
            },
            {
              icon: Layers,
              title: "Reports & Analytics",
              text: "Download summary reports for employees, payroll, projects, and tasks.",
            },
          ].map(({ icon: Icon, title, text }) => (
            <div key={title} className="rounded-2xl border bg-background p-5">
              <Icon className="h-5 w-5 text-muted-foreground" />
              <h3 className="mt-4 font-semibold">{title}</h3>
              <p className="mt-1 text-sm text-muted-foreground">{text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="grid gap-8 pt-6 pb-3 sm:pt-8 sm:pb-4 lg:grid-cols-2">
        <div data-cursor-glow className="rounded-3xl border bg-card p-6 sm:p-8">
          <span className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">
            Quick Setup
          </span>
          <h2 className="mt-2 text-3xl font-semibold tracking-tight">How Onboarding Works</h2>
          <div className="mt-6 space-y-5">
            {[
              [
                "01",
                "Create Your Account",
                "Sign up with your name, work email, and secure password.",
              ],
              [
                "02",
                "Configure Your Organization",
                "Add your company profile and choose a workspace plan.",
              ],
              [
                "03",
                "Invite & Manage Your Team",
                "Bring your team in and open your role-based workspace.",
              ],
            ].map(([number, title, text]) => (
              <div key={number} className="flex gap-4">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border text-sm font-semibold">
                  {number}
                </span>
                <div>
                  <h3 className="font-semibold">{title}</h3>
                  <p className="mt-1 text-sm text-muted-foreground">{text}</p>
                </div>
              </div>
            ))}
              </div>
        </div>
      </section>

      <section className="mx-auto w-full max-w-3xl pt-3 pb-6 sm:pt-4 sm:pb-8">
        <div className="text-center">
          <span className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">
            FAQ
          </span>
          <h2 className="mt-2 text-3xl font-semibold tracking-tight">Frequently Asked Questions</h2>
        </div>
        <div className="mt-6 divide-y rounded-2xl border bg-card px-5 sm:px-7">
          {[
            [
              "How is each organization's data kept separate?",
              "Each organization has its own workspace and records, protected by tenant-aware access controls.",
            ],
            [
              "Which roles can use TenantOS?",
              "Super Admins manage the platform, Organization Admins manage their organization, and Employees access permitted team features.",
            ],
            [
              "How do I set up a workspace?",
              "Create your account, then complete your organization profile during onboarding.",
            ],
          ].map(([question, answer]) => (
            <details key={question} className="group py-4">
              <summary className="cursor-pointer list-none text-sm font-semibold">
                {question}
              </summary>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{answer}</p>
            </details>
          ))}
        </div>
      </section>

    </PublicSiteLayout>
  );
}
