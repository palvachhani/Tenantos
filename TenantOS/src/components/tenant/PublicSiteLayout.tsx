import {
  useState,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { LogIn, Menu, UserPlus, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import "@/styles/interactive-effects.css";
import "@/styles/public-page-transitions.css";
import "@/styles/welcome.css";

const publicPagePaths = ["/", "/about", "/further-information", "/support"] as const;

const publicLinks = [
  { to: "/", label: "Welcome" },
  { to: "/about", label: "About Us" },
  { to: "/further-information", label: "Further Information" },
  { to: "/support", label: "Support" },
] as const;

function updateWelcomePointer(event: ReactPointerEvent<HTMLDivElement>) {
  if (
    event.pointerType === "touch" ||
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  ) {
    return;
  }

  event.currentTarget.style.setProperty("--welcome-pointer-x", `${event.clientX}px`);
  event.currentTarget.style.setProperty("--welcome-pointer-y", `${event.clientY}px`);

  if (event.target instanceof Element) {
    const card = event.target.closest<HTMLElement>("[data-cursor-glow]");
    if (card) {
      const bounds = card.getBoundingClientRect();
      card.style.setProperty("--cursor-x", `${event.clientX - bounds.left}px`);
      card.style.setProperty("--cursor-y", `${event.clientY - bounds.top}px`);
    }
  }
}

export function PublicSiteLayout({
  children,
  interactive = false,
}: {
  children: ReactNode;
  interactive?: boolean;
}) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const navigate = useNavigate();

  const handlePublicLinkClickCapture = (event: ReactMouseEvent<HTMLDivElement>) => {
    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    ) {
      return;
    }

    const target = event.target;
    if (!(target instanceof Element)) return;

    const link = target.closest("a");
    if (!link || link.hasAttribute("download") || (link.target && link.target !== "_self")) {
      return;
    }

    const destinationUrl = new URL(link.href, window.location.href);
    if (destinationUrl.origin !== window.location.origin) return;

    const destination = publicPagePaths.find((path) => path === destinationUrl.pathname);
    if (!destination || destination === window.location.pathname) return;
    if (typeof document.startViewTransition !== "function") return;

    event.preventDefault();
    document.startViewTransition(() => navigate({ to: destination }));
  };

  return (
    <div
      className={`flex min-h-screen flex-col scroll-smooth bg-transparent text-foreground${interactive ? " welcome-page" : ""}`}
      onPointerMove={interactive ? updateWelcomePointer : undefined}
      onClickCapture={handlePublicLinkClickCapture}
    >
      <header className="sticky top-0 z-30 border-b border-border bg-background/90 backdrop-blur">
        <div className="mx-auto flex h-[76px] max-w-7xl items-center justify-between gap-5 px-5 sm:px-8">
          <Link to="/" aria-label="TenantOS home" className="shrink-0">
            <span className="block shrink-0">
              <img
                src="/tenantos-auth-logo.svg"
                alt="TenantOS — Multi-Tenant HR Workspace"
                className="h-12 w-auto dark:hidden"
              />
              <img
                src="/tenantos-auth-logo-dark.svg"
                alt=""
                aria-hidden="true"
                className="hidden h-12 w-auto dark:block"
              />
            </span>
          </Link>

          <nav aria-label="Main navigation" className="hidden items-center gap-8 md:flex">
            {publicLinks.map(({ to, label }) => (
              <Link
                key={to}
                to={to}
                className="text-sm font-medium text-muted-foreground hover:text-primary"
              >
                {label}
              </Link>
            ))}
          </nav>

          <div className="hidden items-center gap-2 md:flex">
            <Button ripple asChild variant="outline" className="rounded-xl bg-background">
              <Link to="/login">
                <LogIn />
                Log In
              </Link>
            </Button>
            <Button ripple asChild className="rounded-xl">
              <Link to="/signup">
                <UserPlus />
                Sign Up
              </Link>
            </Button>
          </div>

          <div className="flex items-center gap-2 md:hidden">
            <Button
              ripple
              type="button"
              variant="outline"
              size="icon"
              aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
              aria-expanded={mobileMenuOpen}
              className="rounded-xl"
              onClick={() => setMobileMenuOpen((open) => !open)}
            >
              {mobileMenuOpen ? <X /> : <Menu />}
            </Button>
          </div>
        </div>
        {mobileMenuOpen && (
          <div className="border-t border-border bg-background px-5 py-4 md:hidden">
            <nav aria-label="Mobile navigation" className="flex flex-col gap-3">
              {publicLinks.map(({ to, label }) => (
                <Link
                  key={to}
                  to={to}
                  onClick={() => setMobileMenuOpen(false)}
                  className="text-sm font-medium"
                >
                  {label}
                </Link>
              ))}
              <div className="grid grid-cols-2 gap-2 pt-2">
                <Button ripple asChild variant="outline">
                  <Link to="/login">Log In</Link>
                </Button>
                <Button ripple asChild>
                  <Link to="/signup">Sign Up</Link>
                </Button>
              </div>
            </nav>
          </div>
        )}
      </header>

      <main className="public-route-content mx-auto w-full max-w-7xl flex-1 space-y-8 px-4 py-6 sm:px-8 sm:py-8">
        {children}
      </main>

      <footer className="border-t border-border bg-background">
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
          <nav aria-label="Footer navigation" className="flex flex-wrap items-center gap-5 text-sm">
            {publicLinks.slice(1).map(({ to, label }) => (
              <Link key={to} to={to} className="text-muted-foreground hover:text-primary">
                {label}
              </Link>
            ))}
            <Link to="/login" className="text-muted-foreground hover:text-primary">
              Log In
            </Link>
            <Link to="/signup" className="text-muted-foreground hover:text-primary">
              Sign Up
            </Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}
