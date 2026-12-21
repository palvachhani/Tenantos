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
      { title: "Welcome to TenantOS â€” Multi-Tenant B2B Workspace" },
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
    description: "Organization dashboard overview â€” manage workspaces, metrics, and tenant-isolated settings.",
    image: "/previews/organizations.png",
  },
  {
    id: "employees",
    label: "Employees",
    description: "Employee dashboard overview â€” track tasks, leave balance, quick links, and team updates.",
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
          <div className="relative h-[400px] w-full sm:h-[540px] lg:h-[600px]">
            {TOOL_PREVIEWS.map((item) => {
              const isActive = item.id === activeTool;
              return failedImages[item.id] ? (
                <div
                  key={item.id}
                  aria-hidden={!isActive}
                  className={`absolute inset-0 flex flex-col items-center justify-center p-6 text-center transition-all duration-700 ease-out ${isActive ? "scale-100 opacity-100" : "pointer-events-none scale-95 opacity-0"
                    }`}
                >
                  <p className="text-sm font-medium text-foreground">{item.label} UI Preview</p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Add screenshot at{" "}
                    <code className="rounded bg-muted px-1.5 py-0.5">{item.image}</code>
                  </p>
                </div>
              ) : (
                <img
                  key={item.id}
                  src={item.image}
                  alt={`${item.label} workspace UI preview`}
                  aria-hidden={!isActive}
                  onError={() => setFailedImages((prev) => ({ ...prev, [item.id]: true }))}
                  className={`absolute inset-0 h-full w-full rounded-xl object-contain transition-all duration-700 ease-out ${isActive ? "scale-100 opacity-100" : "pointer-events-none scale-95 opacity-0"
                    }`}
                />
              );
            })}
          </div>
        </div>
      </section>


    </PublicSiteLayout>
  );
}
