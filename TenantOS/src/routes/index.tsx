import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  Building2,
  CalendarDays,
  ChartNoAxesCombined,
  Check,
  ClipboardCheck,
  Clock,
  Copy,
  Headphones,
  Info,
  Layers,
  LockKeyhole,
  LogIn,
  Mail,
  Menu,
  Send,
  ShieldCheck,
  Sparkles,
  UserPlus,
  Users,
  WalletCards,
  X,
} from "lucide-react";
import { toast } from "sonner";

import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { ORGANIZATION_PLANS } from "@/lib/organization-details";
import { ROLES } from "@/lib/tenant-store";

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

const supportEmail = "support@tenantos.io";

const modules = [
  {
    icon: Users,
    title: "Employees & Departments",
    description:
      "Maintain a team directory, assign departments, and manage member statuses.",
  },
  {
    icon: CalendarDays,
    title: "Attendance & Leaves",
    description: "Track check-ins, leave requests, and team availability in one place.",
  },
  {
    icon: ClipboardCheck,
    title: "Tasks & Performance",
    description: "Coordinate projects, track execution, and review team performance goals.",
  },
  {
    icon: WalletCards,
    title: "Payroll & Documents",
    description: "Centralize payroll summaries, company policies, and employee records.",
  },
  {
    icon: UserPlus,
    title: "Recruitment & Onboarding",
    description: "Streamline hiring and bring new teammates into your workspace.",
  },
  {
    icon: ChartNoAxesCombined,
    title: "Reports & Audit Logs",
    description:
      "Monitor organization analytics, platform usage, and security activity.",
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
    answer:
      "Create your account, then complete your organization profile during onboarding.",
  },
];

function WelcomePage() {
  const [supportOpen, setSupportOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");

  const openSupport = () => {
    setSupportOpen(true);
    setMobileMenuOpen(false);
  };

  const copySupportEmail = async () => {
    try {
      await navigator.clipboard.writeText(supportEmail);
      toast.success("Support email copied.");
    } catch {
      toast.info(`Contact us at ${supportEmail}`);
    }
  };

  const sendSupportMessage = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const body = [
      email.trim() ? `From: ${email.trim()}` : "",
      "",
      message.trim(),
    ]
      .filter(Boolean)
      .join("\n");
    const mailto = `mailto:${supportEmail}?subject=${encodeURIComponent(
      subject.trim(),
    )}&body=${encodeURIComponent(body)}`;
    window.location.href = mailto;
    setSupportOpen(false);
    setSubject("");
    setMessage("");
  };

  return (
    <div className="min-h-screen scroll-smooth bg-sky-50 text-foreground">
      <header className="sticky top-0 z-30 border-b bg-white/90 backdrop-blur">
        <div className="mx-auto flex h-[76px] max-w-7xl items-center justify-between gap-5 px-5 sm:px-8">
          <a href="#welcome" aria-label="TenantOS home" className="shrink-0">
            <img
              src="/tenantos-auth-logo.svg"
              alt="TenantOS — Multi-Tenant, Secure, Scalable"
              className="h-12 w-auto"
            />
          </a>

          <nav
            aria-label="Main navigation"
            className="hidden items-center gap-8 md:flex"
          >
            <a
              className="text-sm font-medium text-muted-foreground hover:text-primary"
              href="#welcome"
            >
              Welcome
            </a>
            <a
              className="text-sm font-medium text-muted-foreground hover:text-primary"
              href="#about-us"
            >
              About Us
            </a>
            <a
              className="text-sm font-medium text-muted-foreground hover:text-primary"
              href="#further-information"
            >
              Further Information
            </a>
            <button
              type="button"
              onClick={openSupport}
              className="text-sm font-medium text-muted-foreground hover:text-primary"
            >
              Support
            </button>
          </nav>

          <div className="hidden items-center gap-2 md:flex">
            <Button asChild variant="outline" className="rounded-xl bg-white">
              <Link to="/login">
                <LogIn />
                Log In
              </Link>
            </Button>
            <Button asChild className="rounded-xl">
              <Link to="/signup">
                <UserPlus />
                Sign Up
              </Link>
            </Button>
          </div>

          <Button
            type="button"
            variant="outline"
            size="icon"
            aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
            className="md:hidden"
            onClick={() => setMobileMenuOpen((open) => !open)}
          >
            {mobileMenuOpen ? <X /> : <Menu />}
          </Button>
        </div>
        {mobileMenuOpen && (
          <div className="border-t bg-white px-5 py-4 md:hidden">
            <nav aria-label="Mobile navigation" className="flex flex-col gap-3">
              <a
                href="#welcome"
                onClick={() => setMobileMenuOpen(false)}
              >
                Welcome
              </a>
              <a
                href="#about-us"
                onClick={() => setMobileMenuOpen(false)}
              >
                About Us
              </a>
              <a href="#further-information" onClick={() => setMobileMenuOpen(false)}>
                Further Information
              </a>
              <button
                type="button"
                className="text-left"
                onClick={openSupport}
              >
                Support
              </button>
              <div className="grid grid-cols-2 gap-2 pt-2">
                <Button asChild variant="outline">
                  <Link to="/login">Log In</Link>
                </Button>
                <Button asChild>
                  <Link to="/signup">Sign Up</Link>
                </Button>
              </div>
            </nav>
          </div>
        )}
      </header>

      <main className="mx-auto max-w-7xl space-y-8 px-4 py-6 sm:px-8 sm:py-8">
        <section
          id="welcome"
          className="grid scroll-mt-24 gap-6 rounded-3xl border bg-white/70 p-4 shadow-sm lg:grid-cols-[1.08fr_0.92fr] lg:p-5"
        >
          <div className="flex min-h-[530px] flex-col justify-between rounded-2xl bg-gradient-to-br from-sky-100 to-slate-50 p-7 sm:p-9">
            <div>
              <span className="inline-flex items-center gap-2 rounded-full bg-blue-100 px-3 py-1.5 text-xs font-semibold text-primary">
                <Sparkles className="h-4 w-4" />
                Welcome to TenantOS
              </span>
              <h1 className="mt-5 max-w-2xl text-4xl font-semibold leading-tight tracking-tight sm:text-5xl">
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
            <div className="mt-10 grid gap-3 sm:grid-cols-2">
              <a
                href="#about-us"
                className="group rounded-2xl border bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
              >
                <span className="flex items-center justify-between">
                  <Building2 className="h-5 w-5 text-primary" />
                  <ArrowUpRight className="h-4 w-4 text-muted-foreground group-hover:text-primary" />
                </span>
                <span className="mt-3 block font-semibold">About Us</span>
                <span className="mt-1 block text-sm text-muted-foreground">
                  Learn about our mission and platform values.
                </span>
              </a>
              <a
                href="#further-information"
                className="group rounded-2xl border bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
              >
                <span className="flex items-center justify-between">
                  <Info className="h-5 w-5 text-primary" />
                  <ArrowUpRight className="h-4 w-4 text-muted-foreground group-hover:text-primary" />
                </span>
                <span className="mt-3 block font-semibold">Further Information</span>
                <span className="mt-1 block text-sm text-muted-foreground">
                  Explore modules, onboarding, plans, and FAQs.
                </span>
              </a>
            </div>
          </div>

          <div className="flex flex-col rounded-2xl border bg-white p-6 sm:p-8">
            <div className="flex items-center gap-3">
              <span className="grid h-11 w-11 place-items-center rounded-xl bg-blue-50 text-primary">
                <LockKeyhole className="h-5 w-5" />
              </span>
              <div>
                <h2 className="text-xl font-semibold">Workspace Access</h2>
                <p className="text-sm text-muted-foreground">
                  Log in or register a new organization
                </p>
              </div>
            </div>

            <Tabs defaultValue="access" className="mt-6 flex-1">
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="access">Log In / Sign Up</TabsTrigger>
                <TabsTrigger value="roles">Platform Roles</TabsTrigger>
              </TabsList>
              <TabsContent value="access" className="mt-5 space-y-3">
                <div className="rounded-2xl border bg-slate-50/70 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="font-semibold">New to TenantOS?</h3>
                      <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                        Create your account, then configure your organization workspace.
                      </p>
                    </div>
                    <UserPlus className="h-5 w-5 shrink-0 text-primary" />
                  </div>
                  <Button asChild className="mt-4 w-full rounded-xl">
                    <Link to="/signup">Create Account (Sign Up)</Link>
                  </Button>
                </div>
                <div className="rounded-2xl border p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="font-semibold">Already have an account?</h3>
                      <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                        Sign in as an Organization Admin or Employee to open your workspace.
                      </p>
                    </div>
                    <LogIn className="h-5 w-5 shrink-0 text-primary" />
                  </div>
                  <Button asChild variant="outline" className="mt-4 w-full rounded-xl">
                    <Link to="/login">Sign In (Log In)</Link>
                  </Button>
                </div>
              </TabsContent>
              <TabsContent value="roles" className="mt-5 space-y-3">
                {ROLES.map((role) => (
                  <div key={role.name} className="flex gap-3 rounded-xl border bg-slate-50/70 p-4">
                    <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
                    <div>
                      <h3 className="font-semibold">{role.name}</h3>
                      <p className="text-sm text-muted-foreground">{role.desc}</p>
                    </div>
                  </div>
                ))}
              </TabsContent>
            </Tabs>
            <div className="mt-5 flex items-center justify-between border-t pt-4 text-sm">
              <span className="text-muted-foreground">Need help getting started?</span>
              <button
                type="button"
                onClick={openSupport}
                className="inline-flex items-center gap-2 font-medium text-primary"
              >
                <Headphones className="h-4 w-4" /> Contact Support
              </button>
            </div>
          </div>
        </section>

        <section
          id="about-us"
          className="scroll-mt-24 rounded-3xl border bg-white p-6 shadow-sm sm:p-10"
        >
          <div className="grid gap-8 lg:grid-cols-2 lg:items-center">
            <div>
              <span className="inline-flex items-center gap-2 rounded-full bg-blue-50 px-3 py-1.5 text-sm font-medium text-primary">
                <Building2 className="h-4 w-4" /> About Us
              </span>
              <h2 className="mt-4 text-3xl font-semibold tracking-tight">
                Built for modern multi-tenant organizations and growing teams.
              </h2>
              <p className="mt-4 leading-relaxed text-muted-foreground">
                TenantOS brings organization management and everyday team operations together in
                one secure workspace. Each company works in an isolated environment, with tools
                designed for the people who need them.
              </p>
              <p className="mt-3 leading-relaxed text-muted-foreground">
                From onboarding a small team to coordinating multiple departments, admins and
                employees get a clear, focused place to do their work.
              </p>
              <Button asChild className="mt-6 rounded-xl">
                <Link to="/signup">Start Your Organization <ArrowRight /></Link>
              </Button>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              {[
                {
                  icon: Building2,
                  title: "Isolated Organizations",
                  text: "Dedicated workspaces with strict tenant data separation.",
                },
                {
                  icon: ShieldCheck,
                  title: "Role-Based Access",
                  text: "Clear boundaries for Super Admins, Org Admins, and Employees.",
                },
                {
                  icon: Layers,
                  title: "2-Step Onboarding",
                  text: "Create an account and configure your organization profile.",
                },
                {
                  icon: Users,
                  title: "Unified Team Ops",
                  text: "Manage HR, attendance, leaves, payroll, tasks, and documents.",
                },
              ].map((item) => (
                <article key={item.title} className="rounded-2xl border bg-slate-50/70 p-5">
                  <span className="grid h-10 w-10 place-items-center rounded-xl bg-blue-100 text-primary">
                    <item.icon className="h-5 w-5" />
                  </span>
                  <h3 className="mt-4 font-semibold">{item.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{item.text}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section id="further-information" className="scroll-mt-24 space-y-6">
          <div className="rounded-3xl border bg-white p-6 shadow-sm sm:p-10">
            <span className="inline-flex items-center gap-2 rounded-full bg-blue-50 px-3 py-1.5 text-sm font-medium text-primary">
              <Info className="h-4 w-4" /> Further Information
            </span>
            <h2 className="mt-4 text-3xl font-semibold tracking-tight">
              Everything included in your TenantOS workspace
            </h2>
            <p className="mt-2 max-w-2xl text-muted-foreground">
              Explore the core modules, onboarding steps, workspace plans, and
              answers to common questions.
            </p>
            <div className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {modules.map((module) => (
                <article key={module.title} className="rounded-2xl border bg-slate-50/70 p-5">
                  <span className="grid h-10 w-10 place-items-center rounded-xl bg-blue-100 text-primary">
                    <module.icon className="h-5 w-5" />
                  </span>
                  <h3 className="mt-4 font-semibold">{module.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                    {module.description}
                  </p>
                </article>
              ))}
            </div>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <div className="rounded-3xl border bg-white p-6 shadow-sm sm:p-8">
              <h3 className="text-xl font-semibold">How Onboarding Works</h3>
              <div className="mt-5 space-y-3">
                {[
                  [
                    "01",
                    "Create Your Account",
                    "Sign up with your name, work email, and password.",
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
                ].map(([step, title, description]) => (
                  <div key={step} className="flex gap-4 rounded-xl border p-4">
                    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-primary text-sm font-semibold text-white">
                      {step}
                    </span>
                    <div>
                      <h4 className="font-semibold">{title}</h4>
                      <p className="mt-1 text-sm text-muted-foreground">{description}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
            <div className="rounded-3xl border bg-white p-6 shadow-sm sm:p-8">
              <h3 className="text-xl font-semibold">Workspace Plans</h3>
              <p className="mt-1 text-sm text-muted-foreground">
                Choose the plan that fits your organization during setup.
              </p>
              <div className="mt-5 space-y-3">
                {ORGANIZATION_PLANS.map((plan) => (
                  <div
                    key={plan.value}
                    className="flex items-center justify-between gap-3 rounded-xl border p-4"
                  >
                    <div>
                      <h4 className="font-semibold">{plan.label}</h4>
                      <p className="text-sm text-muted-foreground">{plan.description}</p>
                    </div>
                    <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-medium text-primary">
                      Included
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="rounded-3xl border bg-white p-6 shadow-sm sm:p-8">
            <h3 className="text-xl font-semibold">Frequently Asked Questions</h3>
            <Accordion type="single" collapsible className="mt-4">
              {faqs.map((faq, index) => (
                <AccordionItem key={faq.question} value={`faq-${index}`}>
                  <AccordionTrigger>{faq.question}</AccordionTrigger>
                  <AccordionContent className="text-muted-foreground">
                    {faq.answer}
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </div>
        </section>
      </main>

      <footer className="border-t bg-white">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 px-5 py-6 sm:flex-row sm:items-center sm:justify-between sm:px-8">
          <img src="/tenantos-auth-logo.svg" alt="TenantOS" className="h-10 w-auto self-start" />
          <div className="flex flex-wrap items-center gap-5 text-sm text-muted-foreground">
            <a href="#about-us" className="hover:text-primary">About Us</a>
            <a href="#further-information" className="hover:text-primary">Further Information</a>
            <Link to="/login" className="hover:text-primary">Log In</Link>
            <Link to="/signup" className="hover:text-primary">Sign Up</Link>
            <button
              type="button"
              onClick={openSupport}
              className="hover:text-primary"
            >
              Contact Support
            </button>
          </div>
        </div>
      </footer>

      <Dialog open={supportOpen} onOpenChange={setSupportOpen}>
        <DialogContent className="rounded-2xl sm:max-w-lg">
          <DialogHeader>
            <span className="grid h-11 w-11 place-items-center rounded-xl bg-blue-50 text-primary">
              <Headphones className="h-5 w-5" />
            </span>
            <DialogTitle>TenantOS Support</DialogTitle>
            <DialogDescription>
              Have questions or need help setting up your organization? Contact our support team.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-3 rounded-xl border bg-slate-50 p-4 sm:grid-cols-2">
            <div className="flex gap-2">
              <Mail className="mt-0.5 h-4 w-4 text-primary" />
              <div>
                <p className="text-xs text-muted-foreground">Support Email</p>
                <p className="font-medium">{supportEmail}</p>
                <button
                  type="button"
                  onClick={copySupportEmail}
                  className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-primary"
                >
                  <Copy className="h-3 w-3" /> Copy email
                </button>
              </div>
            </div>
            <div className="flex gap-2">
              <Clock className="mt-0.5 h-4 w-4 text-primary" />
              <div>
                <p className="text-xs text-muted-foreground">Support Hours</p>
                <p className="font-medium">Mon – Sat</p>
                <p className="text-xs text-muted-foreground">9:00 AM – 7:00 PM IST</p>
              </div>
            </div>
          </div>
          <form onSubmit={sendSupportMessage} className="space-y-3">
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
                rows={3}
                placeholder="Describe how we can help you..."
                value={message}
                onChange={(event) => setMessage(event.target.value)}
              />
            </div>
            <div className="flex gap-2 pt-1">
              <Button
                type="button"
                variant="outline"
                className="flex-1"
                onClick={() => setSupportOpen(false)}
              >
                Close
              </Button>
              <Button type="submit" className="flex-1">
                <Send /> Send Message
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
