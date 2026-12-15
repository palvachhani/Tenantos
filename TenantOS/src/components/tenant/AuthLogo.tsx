export function AuthLogo() {
  return (
    <span className="block">
      <img
        src="/tenantos-auth-logo.svg"
        alt="TenantOS — Multi-Tenant, Secure, Scalable"
        className="h-auto w-full max-w-[360px] dark:hidden"
      />
      <img
        src="/tenantos-auth-logo-dark.svg"
        alt=""
        aria-hidden="true"
        className="hidden h-auto w-full max-w-[360px] dark:block"
      />
    </span>
  );
}
