import { createFileRoute } from "@tanstack/react-router";
import {
  CalendarDays,
  ChartNoAxesCombined,
  ClipboardCheck,
  FileText,
  Info,
  Users,
  WalletCards,
} from "lucide-react";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { PublicSiteLayout } from "@/components/tenant/PublicSiteLayout";
import { ORGANIZATION_PLANS } from "@/lib/organization-details";

export const Route = createFileRoute("/further-information")({
  head: () => ({
    meta: [
      { title: "Further Information — TenantOS" },
      {
        name: "description",
        content: "Explore TenantOS features, onboarding, workspace plans, and common questions.",
      },
    ],
  }),
  component: FurtherInformationPage,
});

const modules = [
  {
    icon: Users,
    title: "Employees & Departments",
    description: "Maintain a team directory, assign departments, and manage member statuses.",
  },
  {
    icon: CalendarDays,
    title: "Leave Management",
    description: "Submit, review, and track employee leave requests and approvals.",
  },
  {
    icon: ClipboardCheck,
    title: "Tasks & Project Management",
    description: "Create projects, assign tasks, track progress, and coordinate work across your team.",
  },
  {
    icon: WalletCards,
    title: "Payroll",
    description: "Manage payroll summaries and employee salary information.",
  },
  {
    icon: FileText,
    title: "Documents",
    description: "Keep company policies and employee documents organized in one place.",
  },
  {
    icon: ChartNoAxesCombined,
    title: "Reports & Analytics",
    description:
      "Download summary reports for employees, payroll, projects, and tasks.",
  },
];

const faqs = [
  {
    question: "How is each organization's data kept separate?",
    answer:
      "Each organization has its own workspace and records, protected by tenant-aware access controls.",
  },
  {
    question: "Which roles can use TenantOS?",
    answer:
      "Super Admins manage the platform, Organization Admins manage their organization, and Employees access permitted team features.",
  },
  {
    question: "How do I set up a workspace?",
    answer: "Create your account, then complete your organization profile during onboarding.",
  },
];

function FurtherInformationPage() {
  return (
    <PublicSiteLayout>
      <section className="rounded-3xl border bg-card p-6 shadow-sm sm:p-10">
        <span className="inline-flex items-center gap-2 rounded-full bg-primary/10 px-3 py-1.5 text-sm font-medium text-primary">
          <Info className="h-4 w-4" />
          Further Information
        </span>
        <h1 className="mt-4 text-3xl font-semibold tracking-tight">
          Everything included in your TenantOS workspace
        </h1>
        <p className="mt-2 max-w-2xl text-muted-foreground">
          Explore the core modules, onboarding steps, workspace plans, and answers to common
          questions.
        </p>
        <div className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {modules.map((module) => (
            <article key={module.title} className="rounded-2xl border bg-muted/40 p-5">
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-primary/10 text-primary">
                <module.icon className="h-5 w-5" />
              </span>
              <h2 className="mt-4 font-semibold">{module.title}</h2>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                {module.description}
              </p>
            </article>
          ))}
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-3xl border bg-card p-6 shadow-sm sm:p-8">
          <h2 className="text-xl font-semibold">How Onboarding Works</h2>
          <div className="mt-5 space-y-3">
            {[
              ["01", "Create Your Account", "Sign up with your name, work email, and password."],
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
            ].map(([step, title, description]) => (
              <div key={step} className="flex gap-4 rounded-xl border bg-muted/40 p-4">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-primary text-sm font-semibold text-primary-foreground">
                  {step}
                </span>
                <div>
                  <h3 className="font-semibold">{title}</h3>
                  <p className="mt-1 text-sm text-muted-foreground">{description}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-3xl border bg-card p-6 shadow-sm sm:p-8">
          <h2 className="text-xl font-semibold">Workspace Plans</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Choose the plan that fits your organization during setup.
          </p>
          <div className="mt-5 space-y-3">
            {ORGANIZATION_PLANS.map((plan) => (
              <div
                key={plan.value}
                className="flex items-center justify-between gap-3 rounded-xl border bg-muted/40 p-4"
              >
                <div>
                  <h3 className="font-semibold">{plan.label}</h3>
                  <p className="text-sm text-muted-foreground">{plan.description}</p>
                </div>
                <span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-medium text-primary">
                  Included
                </span>
              </div>
            ))}
          </div>
        </section>
      </div>

      <section className="rounded-3xl border bg-card p-6 shadow-sm sm:p-8">
        <h2 className="text-xl font-semibold">Frequently Asked Questions</h2>
        <Accordion type="single" collapsible className="mt-4">
          {faqs.map((faq, index) => (
            <AccordionItem key={faq.question} value={`faq-${index}`}>
              <AccordionTrigger>{faq.question}</AccordionTrigger>
              <AccordionContent className="text-muted-foreground">{faq.answer}</AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </section>
    </PublicSiteLayout>
  );
}
