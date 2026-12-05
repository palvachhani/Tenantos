export function Logo({ light = false }: { light?: boolean }) {
  return (
    <div className="flex items-center gap-2">
      <svg viewBox="0 0 32 32" className="h-8 w-8" aria-hidden>
        <rect width="32" height="32" rx="8" className="fill-primary" />
        <path d="M8 10h16v3h-6.5v11h-3V13H8z" className="fill-primary-foreground" />
      </svg>
      <span className={`text-lg font-semibold tracking-tight ${light ? "text-sidebar-foreground" : "text-foreground"}`}>TenantOS</span>
    </div>
  );
}
