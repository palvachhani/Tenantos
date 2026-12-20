import type { PointerEvent as ReactPointerEvent, ReactNode } from "react";
import { Activity, ArrowUpRight, ShieldCheck, Users } from "lucide-react";
import { Link } from "@tanstack/react-router";
import "@/styles/auth.css";
import "@/styles/interactive-effects.css";
import { AuthLogo } from "@/components/tenant/AuthLogo";

const activityBars = [38, 58, 46, 78, 64, 92, 54, 72];

function updateCursorGlow(event: ReactPointerEvent<HTMLElement>) {
  if (
    event.pointerType === "touch" ||
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  ) {
    return;
  }

  event.currentTarget.style.setProperty("--auth-pointer-x", `${event.clientX}px`);
  event.currentTarget.style.setProperty("--auth-pointer-y", `${event.clientY}px`);
}

export function AuthPageShell({
  children,
  contentClassName = "",
}: {
  children: ReactNode;
  contentClassName?: string;
}) {
  return (
    <main className="auth-page min-h-screen overflow-hidden" onPointerMove={updateCursorGlow}>
      <div className="auth-shell relative mx-auto grid min-h-screen w-full max-w-[1600px] grid-cols-1 px-4 sm:px-6 lg:grid-cols-[minmax(0,1.05fr)_minmax(440px,0.95fr)] lg:px-8">
        <aside className="relative flex flex-col px-2 pb-3 pt-6 sm:px-6 lg:sticky lg:top-0 lg:h-screen lg:px-10 lg:py-8">
          <Link to="/" aria-label="TenantOS home" className="w-fit">
            <AuthLogo className="h-14 w-auto max-w-[300px]" />
          </Link>

          <div className="mx-auto w-full max-w-xl py-10 lg:my-auto lg:py-8">
            <span className="inline-flex items-center gap-2 rounded-full border border-amber-300/20 bg-amber-300/10 px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-amber-200">
              <span className="h-1.5 w-1.5 rounded-full bg-amber-300" />
              Built for modern HR teams
            </span>

            <h2 className="mt-5 max-w-xl text-3xl font-semibold leading-[1.08] tracking-tight text-white sm:text-4xl lg:text-[3.25rem]">
              One platform.
              <br />
              Every organization.
              <br />
              <span className="text-amber-300">Completely isolated.</span>
            </h2>
            <p className="mt-4 max-w-lg text-sm leading-6 text-white/65 sm:text-base">
              Bring people, payroll, attendance and operations together in a secure workspace built
              around your organization.
            </p>

            <div className="auth-dashboard mt-7 rounded-2xl p-4 sm:p-5">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold text-white/90">Workspace overview</p>
                  <p className="mt-1 text-[10px] text-white/45">Live organization insights</p>
                </div>
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-400/10 px-2 py-1 text-[10px] font-medium text-emerald-300">
                  <Activity className="h-3 w-3" />
                  Live
                </span>
              </div>

              <dl className="mt-4 grid grid-cols-3 gap-2">
                <div className="rounded-xl border border-white/[0.07] bg-black/15 p-2.5">
                  <dt className="text-[9px] text-white/45">Team members</dt>
                  <dd className="mt-1 text-base font-semibold text-white">248</dd>
                  <dd className="text-[9px] text-emerald-300">+12 this month</dd>
                </div>
                <div className="rounded-xl border border-white/[0.07] bg-black/15 p-2.5">
                  <dt className="text-[9px] text-white/45">Approvals</dt>
                  <dd className="mt-1 text-base font-semibold text-white">94%</dd>
                  <dd className="text-[9px] text-amber-200">On track</dd>
                </div>
                <div className="rounded-xl border border-white/[0.07] bg-black/15 p-2.5">
                  <dt className="text-[9px] text-white/45">Data security</dt>
                  <dd className="mt-1 flex items-center gap-1 text-base font-semibold text-white">
                    <ShieldCheck className="h-3.5 w-3.5 text-emerald-300" />
                    100%
                  </dd>
                  <dd className="text-[9px] text-white/45">Tenant isolated</dd>
                </div>
              </dl>

              <div className="mt-4 rounded-xl border border-white/[0.07] bg-black/15 p-3">
                <div className="mb-3 flex items-center justify-between">
                  <p className="text-[10px] font-medium text-white/75">Workforce activity</p>
                  <span className="inline-flex items-center gap-1 text-[9px] text-blue-200">
                    View analytics <ArrowUpRight className="h-3 w-3" />
                  </span>
                </div>
                <div
                  aria-label="Illustrative workforce activity chart"
                  className="flex h-16 items-end gap-2"
                >
                  {activityBars.map((height, index) => (
                    <span
                      key={index}
                      className="flex-1 rounded-t-sm bg-gradient-to-t from-blue-600 to-amber-300 opacity-90"
                      style={{ height: `${height}%` }}
                    />
                  ))}
                </div>
                <div className="mt-2 flex justify-between text-[8px] text-white/35">
                  <span>MON</span>
                  <span>TUE</span>
                  <span>WED</span>
                  <span>THU</span>
                  <span>FRI</span>
                  <span>SAT</span>
                  <span>SUN</span>
                </div>
              </div>
            </div>

            <div className="mt-4 hidden grid-cols-3 gap-2 sm:grid">
              {[
                { label: "People", icon: Users },
                { label: "Payroll", icon: Activity },
                { label: "Access", icon: ShieldCheck },
              ].map(({ label, icon: Icon }) => (
                <div
                  key={label}
                  className="flex items-center gap-2 rounded-xl border border-white/[0.08] bg-white/[0.03] px-3 py-2.5 text-xs text-white/60"
                >
                  <Icon className="h-3.5 w-3.5 text-amber-200" />
                  {label}
                </div>
              ))}
            </div>
          </div>

          <p className="hidden text-xs text-white/35 lg:block">
            Secure people operations, built to scale.
          </p>
        </aside>

        <section className="flex items-start justify-center px-4 pb-8 sm:px-8 lg:min-h-screen lg:items-center lg:py-12">
          <div className={`w-full ${contentClassName}`}>{children}</div>
        </section>
      </div>
    </main>
  );
}
