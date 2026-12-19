export function AuthLogo({ className }: { className?: string }) {
  const imageClassName = className ?? "h-auto w-full max-w-[360px]";

  return (
    <span className="block">
      <img
        src="/tenantos-auth-logo-dark.svg"
        alt="TenantOS — Multi-Tenant HR Workspace"
        className={imageClassName}
      />
    </span>
  );
}
