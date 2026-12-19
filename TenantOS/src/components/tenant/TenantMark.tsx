export function TenantMark({ className = "" }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={`tenant-mark inline-flex shrink-0 items-center justify-center rounded-xl border border-primary/40 bg-sidebar-accent p-1.5 shadow-sm ${className}`}
    >
      <img
        src="/tenantos-dashboard-mark.svg"
        alt=""
        className="h-full w-full object-contain"
      />
    </span>
  );
}
