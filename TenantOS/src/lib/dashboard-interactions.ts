import type { PointerEvent as ReactPointerEvent } from "react";

const rippleTimeouts = new WeakMap<HTMLElement, number>();

export function updateDashboardPointer(event: ReactPointerEvent<HTMLElement>) {
  if (
    event.pointerType === "touch" ||
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  ) {
    return;
  }

  const bounds = event.currentTarget.getBoundingClientRect();
  event.currentTarget.style.setProperty(
    "--dashboard-pointer-x",
    `${event.clientX - bounds.left}px`,
  );
  event.currentTarget.style.setProperty("--dashboard-pointer-y", `${event.clientY - bounds.top}px`);
  event.currentTarget.dataset.dashboardPointerActive = "true";

  if (!(event.target instanceof Element)) return;

  const surface = event.target.closest<HTMLElement>(
    '.app-sidebar-nav-item, .emp-menu-item, aside nav a, aside nav button, [class~="bg-card"], article, [class~="rounded-xl"][class~="border"], [class~="rounded-2xl"][class~="border"], [class~="rounded-3xl"][class~="border"]',
  );
  if (!surface) return;

  const surfaceBounds = surface.getBoundingClientRect();
  surface.style.setProperty("--dashboard-card-x", `${event.clientX - surfaceBounds.left}px`);
  surface.style.setProperty("--dashboard-card-y", `${event.clientY - surfaceBounds.top}px`);

  if (!surface.dataset.dashboardPointerSurface) {
    surface.dataset.dashboardPointerSurface = "true";
    if (window.getComputedStyle(surface).position === "static") {
      surface.dataset.dashboardPointerPositioned = "true";
    }
  }
}

export function clearDashboardPointer(event: ReactPointerEvent<HTMLElement>) {
  delete event.currentTarget.dataset.dashboardPointerActive;
}

export function triggerDashboardRipple(event: ReactPointerEvent<HTMLElement>) {
  if (
    !event.isPrimary ||
    event.button !== 0 ||
    window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
    !(event.target instanceof Element)
  ) {
    return;
  }

  const target = event.target.closest<HTMLElement>("button, a, [role='button']");
  if (
    !target ||
    target.classList.contains("interactive-ripple-button") ||
    target.getAttribute("aria-disabled") === "true" ||
    (target instanceof HTMLButtonElement && target.disabled)
  ) {
    return;
  }

  const bounds = target.getBoundingClientRect();
  target.classList.add("interactive-ripple-button");
  target.style.setProperty("--ripple-x", `${event.clientX - bounds.left}px`);
  target.style.setProperty("--ripple-y", `${event.clientY - bounds.top}px`);
  target.dataset.rippleActive = "false";
  void target.offsetWidth;
  target.dataset.rippleActive = "true";

  const previousTimeout = rippleTimeouts.get(target);
  if (previousTimeout) window.clearTimeout(previousTimeout);
  rippleTimeouts.set(
    target,
    window.setTimeout(() => {
      if (!target.isConnected) return;
      delete target.dataset.rippleActive;
      rippleTimeouts.delete(target);
    }, 560),
  );
}
