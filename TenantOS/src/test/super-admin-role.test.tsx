import { cleanup, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/auth-context", () => ({
  useAuth: () => ({
    user: { id: "super-admin", email: "admin@example.com" },
    loading: false,
  }),
}));

vi.mock("@/lib/super-admin", () => ({
  isSuperAdminEmail: (email?: string | null) =>
    email?.toLowerCase() === "admin@example.com",
  SUPER_ADMIN_EMAILS: ["admin@example.com"],
}));

vi.mock("@/lib/supabase", () => ({
  supabase: {
    from: vi.fn(),
  },
}));

import { TenantProvider, useTenant } from "@/lib/tenant-store";
import { supabase } from "@/lib/supabase";

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe("Super Admin role", () => {
  it("preserves the role without requiring organization membership", async () => {
    function RoleProbe() {
      const { role } = useTenant();
      return <span>{role}</span>;
    }

    render(
      <TenantProvider>
        <RoleProbe />
      </TenantProvider>
    );

    await waitFor(() => {
      expect(screen.getByText("Super Admin")).toBeInTheDocument();
    });
    expect(supabase.from).not.toHaveBeenCalled();
  });
});
