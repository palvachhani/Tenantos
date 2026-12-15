import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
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
  LogIn,
  Mail,
  Menu,
  Moon,
  Send,
  ShieldCheck,
  Sparkles,
  Sun,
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
import { Textarea } from "@/components/ui/textarea";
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
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [email, setEmail] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    const savedTheme = window.localStorage.getItem("tenantos-theme");
    const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
    const initialTheme =
      savedTheme === "dark" || savedTheme === "light"
        ? savedTheme
        : prefersDark
          ? "dark"
          : "light";
    setTheme(initialTheme);
    document.documentElement.classList.toggle("dark", initialTheme === "dark");
  }, []);

  const toggleTheme = () => {
    const nextTheme = theme === "dark" ? "light" : "dark";
    setTheme(nextTheme);
    document.documentElement.classList.toggle("dark", nextTheme === "dark");
    window.localStorage.setItem("tenantos-theme", nextTheme);
  };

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
    <div className="min-h-screen scroll-smooth bg-sky-50 text-foreground dark:bg-slate-950">
      <header className="sticky top-0 z-30 border-b bg-white/90 backdrop-blur dark:border-slate-800 dark:bg-slate-950/90">
        <div className="mx-auto flex h-[76px] max-w-7xl items-center justify-between gap-5 px-5 sm:px-8">
          <a href="#welcome" aria-label="TenantOS home" className="shrink-0">
            <span className="block shrink-0">
              <img
                src="/tenantos-auth-logo.svg"
                alt="TenantOS — Multi-Tenant, Secure, Scalable"
                className="h-12 w-auto dark:hidden"
              />
              <img
                src="/tenantos-auth-logo-dark.svg"
                alt=""
                aria-hidden="true"
                className="hidden h-12 w-auto dark:block"
              />
            </span>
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
            <Button
              type="button"
              variant="outline"
              size="icon"
              aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
              title={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
              className="rounded-xl bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              onClick={toggleTheme}
            >
              {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </Button>
            <Button asChild variant="outline" className="rounded-xl bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100">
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

          <div className="flex items-center gap-2 md:hidden">
            <Button
              type="button"
              variant="outline"
              size="icon"
              aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
              className="rounded-xl bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              onClick={toggleTheme}
            >
              {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </Button>
            <Button
              type="button"
              variant="outline"
              size="icon"
              aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
              className="rounded-xl dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              onClick={() => setMobileMenuOpen((open) => !open)}
            >
              {mobileMenuOpen ? <X /> : <Menu />}
            </Button>
          </div>
        </div>
        {mobileMenuOpen && (
          <div className="border-t bg-white px-5 py-4 dark:border-slate-800 dark:bg-slate-900 md:hidden">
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
                <Button asChild variant="outline" className="dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100">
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
          className="grid scroll-mt-24 gap-6 rounded-3xl border bg-white/70 p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900/70 lg:grid-cols-[1.08fr_0.92fr] lg:p-5"
        >
          <div className="relative flex min-h-[530px] flex-col justify-between overflow-hidden rounded-2xl bg-gradient-to-br from-[#eef2ff] via-[#f8fafc] to-[#dbeafe] p-7 dark:from-slate-800 dark:via-slate-900 dark:to-indigo-950 sm:p-9">
            <div className="absolute -right-20 -top-20 h-64 w-64 rounded-full bg-indigo-300/25 blur-2xl" />
            <div className="absolute -bottom-24 -left-16 h-52 w-52 rounded-full bg-sky-300/25 blur-2xl" />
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
              <Button asChild size="lg" variant="outline" className="h-12 rounded-xl border-primary/20 bg-white px-6 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700">
                <a href="#further-information">
                  Explore Features
                  <ArrowUpRight className="h-4 w-4" />
                </a>
              </Button>
            </div>
          </div>

          <div className="relative flex min-h-[530px] flex-col overflow-hidden rounded-2xl bg-[#17233d] p-5 text-white sm:p-7">
            <div className="absolute -right-16 -top-20 h-52 w-52 rounded-full bg-indigo-500/25 blur-3xl" />
            <div className="absolute -bottom-20 -left-20 h-48 w-48 rounded-full bg-sky-400/15 blur-3xl" />
            <div className="relative flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-indigo-200">Live workspace</p>
                <h2 className="mt-1 text-xl font-semibold">Organization overview</h2>
              </div>
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-white/10 ring-1 ring-white/10">
                <Layers className="h-5 w-5 text-indigo-200" />
              </span>
            </div>

            <div className="relative mt-6 grid grid-cols-2 gap-3">
              <div className="rounded-2xl border border-white/10 bg-white/[0.07] p-4 backdrop-blur">
                <Users className="h-5 w-5 text-sky-300" />
                <strong className="mt-4 block text-2xl">248</strong>
                <span className="mt-1 block text-xs text-slate-300">Active employees</span>
              </div>
              <div className="rounded-2xl border border-white/10 bg-white/[0.07] p-4 backdrop-blur">
                <Check className="h-5 w-5 text-emerald-300" />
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
                <span className="rounded-full bg-emerald-400/15 px-2.5 py-1 text-xs font-medium text-emerald-300">
                  +12.5%
                </span>
              </div>
              <div className="mt-6 flex h-32 items-end justify-between gap-2" aria-hidden="true">
                {[42, 58, 48, 72, 64, 86, 78].map((height, index) => (
                  <div key={index} className="flex h-full flex-1 items-end">
                    <div
                      className="w-full rounded-t-md bg-gradient-to-t from-indigo-500 to-sky-300"
                      style={{ height: `${height}%`, opacity: 0.55 + index * 0.06 }}
                    />
                  </div>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={openSupport}
              className="relative mt-3 flex items-center justify-between rounded-xl border border-white/10 bg-white/[0.06] px-4 py-3 text-left transition hover:bg-white/10"
            >
              <span>
                <span className="block text-sm font-medium">Need workspace support?</span>
                <span className="mt-0.5 block text-xs text-slate-400">Our team is ready to help</span>
              </span>
              <span className="grid h-9 w-9 place-items-center rounded-lg bg-indigo-500/20 text-indigo-200">
                <Headphones className="h-4 w-4" />
              </span>
            </button>
          </div>
        </section>

        <section
          id="about-us"
          className="scroll-mt-24 rounded-3xl border bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-10"
        >
          <div className="grid gap-8 lg:grid-cols-2 lg:items-center">
            <div>
              <span className="inline-flex items-center gap-2 rounded-full bg-blue-50 px-3 py-1.5 text-sm font-medium text-primary dark:bg-blue-950 dark:text-blue-200">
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
                <article key={item.title} className="rounded-2xl border bg-slate-50/70 p-5 dark:border-slate-700 dark:bg-slate-800">
                  <span className="grid h-10 w-10 place-items-center rounded-xl bg-blue-100 text-primary dark:bg-blue-950 dark:text-blue-200">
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
          <div className="rounded-3xl border bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-10">
            <span className="inline-flex items-center gap-2 rounded-full bg-blue-50 px-3 py-1.5 text-sm font-medium text-primary dark:bg-blue-950 dark:text-blue-200">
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
                <article key={module.title} className="rounded-2xl border bg-slate-50/70 p-5 dark:border-slate-700 dark:bg-slate-800">
                  <span className="grid h-10 w-10 place-items-center rounded-xl bg-blue-100 text-primary dark:bg-blue-950 dark:text-blue-200">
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
            <div className="rounded-3xl border bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-8">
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
                  <div key={step} className="flex gap-4 rounded-xl border p-4 dark:border-slate-700 dark:bg-slate-800/60">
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
            <div className="rounded-3xl border bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-8">
              <h3 className="text-xl font-semibold">Workspace Plans</h3>
              <p className="mt-1 text-sm text-muted-foreground">
                Choose the plan that fits your organization during setup.
              </p>
              <div className="mt-5 space-y-3">
                {ORGANIZATION_PLANS.map((plan) => (
                  <div
                    key={plan.value}
                    className="flex items-center justify-between gap-3 rounded-xl border p-4 dark:border-slate-700 dark:bg-slate-800/60"
                  >
                    <div>
                      <h4 className="font-semibold">{plan.label}</h4>
                      <p className="text-sm text-muted-foreground">{plan.description}</p>
                    </div>
                    <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-medium text-primary dark:bg-blue-950 dark:text-blue-200">
                      Included
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="rounded-3xl border bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-8">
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

      <footer className="border-t bg-white dark:border-slate-800 dark:bg-slate-900">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 px-5 py-6 sm:flex-row sm:items-center sm:justify-between sm:px-8">
          <span className="block self-start">
            <img src="/tenantos-auth-logo.svg" alt="TenantOS" className="h-10 w-auto dark:hidden" />
            <img
              src="/tenantos-auth-logo-dark.svg"
              alt=""
              aria-hidden="true"
              className="hidden h-10 w-auto dark:block"
            />
          </span>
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
        <DialogContent className="rounded-2xl dark:border-slate-700 dark:bg-slate-900 sm:max-w-lg">
          <DialogHeader>
            <span className="grid h-11 w-11 place-items-center rounded-xl bg-blue-50 text-primary dark:bg-blue-950 dark:text-blue-200">
              <Headphones className="h-5 w-5" />
            </span>
            <DialogTitle>TenantOS Support</DialogTitle>
            <DialogDescription>
              Have questions or need help setting up your organization? Contact our support team.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-3 rounded-xl border bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-800 sm:grid-cols-2">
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
