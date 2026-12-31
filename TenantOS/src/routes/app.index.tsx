import { buildAnnouncementAudienceValue } from "@/lib/announcement-audience";
import { supabase } from "@/lib/supabase";
import type { Role } from "@/lib/tenant-store";

interface CopilotTool {
  id: string;
  module: string;
  description: string;
  examples: string[];
  allowedRoles: Role[];
  keywords: string[];
  execute: (input: string, ctx: { role: Role; organizationId?: string | null }) => Promise<Record<string, unknown>>;
}

const registeredCopilotTools = new Map<string, CopilotTool>();

export const copilotRegistry = {
  register(tool: CopilotTool): void {
    registeredCopilotTools.set(tool.id, tool);
  },
  get(id: string): CopilotTool | undefined {
    return registeredCopilotTools.get(id);
  },
  getAll(): CopilotTool[] {
    return [...registeredCopilotTools.values()];
  },
};

interface ModuleConfig {
  table: string;
  roles: Role[];
  labelField: string;
  keywords: string[];
}

const MODULES: Record<string, ModuleConfig> = {
  announcements: {
    table: "notifications",
    roles: ["Super Admin", "Organization Admin", "Employee"],
    labelField: "title",
    keywords: ["announcement", "announcements", "annoucement", "announce", "notification", "notifications", "notify"],
  },
  tasks: {
    table: "employee_tasks",
    roles: ["Super Admin", "Organization Admin", "Employee"],
    labelField: "title",
    keywords: ["task", "tasks"],
  },
  projects: {
    table: "projects",
    roles: ["Super Admin", "Organization Admin", "Employee"],
    labelField: "name",
    keywords: ["project", "projects"],
  },
  leaves: {
    table: "leave_requests",
    roles: ["Super Admin", "Organization Admin", "Employee"],
    labelField: "status",
    keywords: ["leave", "leaves"],
  },
  employees: {
    table: "employees",
    roles: ["Super Admin", "Organization Admin", "Employee"],
    labelField: "email",
    keywords: ["employee", "employees"],
  },
  payroll: {
    table: "payroll_runs",
    roles: ["Super Admin", "Organization Admin"],
    labelField: "status",
    keywords: ["payroll"],
  },
  organizations: {
    table: "organizations",
    roles: ["Super Admin"],
    labelField: "name",
    keywords: ["organization", "organizations", "tenant", "tenants"],
  },
  support: {
    table: "support_tickets",
    roles: ["Super Admin"],
    labelField: "subject",
    keywords: ["support", "ticket", "tickets"],
  },
  audit_logs: {
    table: "audit_logs",
    roles: ["Super Admin"],
    labelField: "action",
    keywords: ["audit", "logs"],
  },
};

export function registerTenantOSCopilotTools(): void {

  copilotRegistry.register({
    id: "generic_module_crud",
    module: "Platform",
    description:
      "Generic handler for listing or creating records across any TenantOS module (tasks, projects, leaves, employees, announcements, payroll, organizations, support, audit_logs).",
    examples: [
      "Show tasks",
      "List organizations",
      "Send announcement: Scheduled maintenance tonight",
    ],
    allowedRoles: ["Super Admin", "Organization Admin", "Employee"],
    keywords: Object.values(MODULES).flatMap((m) => m.keywords),
    execute: async (input: string, ctx: { role: Role; organizationId?: string | null }) => {
      const lower = input.toLowerCase();
      const entry = Object.entries(MODULES).find(([, cfg]) =>
        cfg.keywords.some((kw) => lower.includes(kw))
      );

      if (!entry) {
        return {
          success: false,
          message: `Supported modules: ${Object.keys(MODULES).join(", ")}.`,
        };
      }

      const [moduleName, cfg] = entry;
      if (!cfg.roles.includes(ctx.role)) {
        return {
          success: false,
          message: `You don't have permission to access ${moduleName} as ${ctx.role}.`,
        };
      }

      const isCreate =
        lower.includes("create") ||
        lower.includes("add") ||
        lower.includes("send") ||
        lower.includes("new");

      if (isCreate) {
        if (moduleName === "announcements") {
          const targetMatch = input.match(/\bto\s+(.+?)\s+(?:that|:)\s+/i);
          const targetLabel = targetMatch?.[1]?.trim();
          const cleanMsg =
            input
              .replace(/^(send|create|add)\s+(an?\s+)?(announcement|annoucement|notification)\s*(to\s+[^:]+?\s+that\s+|:\s*|\s+)?/i, "")
              .trim() || input;
          const formattedMsg = cleanMsg.charAt(0).toUpperCase() + cleanMsg.slice(1);
          const finalMsg = targetLabel ? `[${targetLabel}] ${formattedMsg}` : formattedMsg;
          let audienceValue =
            ctx.role === "Super Admin"
              ? "Organizations"
              : ctx.organizationId
                ? buildAnnouncementAudienceValue("all", ctx.organizationId)
                : "All Employees";

          if (ctx.role !== "Super Admin" && ctx.organizationId && targetLabel) {
            const cleanTarget = targetLabel
              .replace(/\b(employees|department|dept|team)\b/gi, "")
              .trim()
              .toLowerCase();
            if (targetLabel.toLowerCase().includes("project")) {
              const { data: projs } = await supabase.from("projects").select("id, name");
              const matchedProj = (projs ?? []).find((p) =>
                cleanTarget.includes(String(p.name || "").toLowerCase()) ||
                String(p.name || "").toLowerCase().includes(cleanTarget)
              );
              if (matchedProj?.id) {
                audienceValue = buildAnnouncementAudienceValue("project", ctx.organizationId, matchedProj.id);
              }
            } else if (cleanTarget) {
              audienceValue = buildAnnouncementAudienceValue("department", ctx.organizationId, cleanTarget);
            }
          }

          const { error } = await supabase.from(cfg.table).insert({
            title:
              ctx.role === "Super Admin"
                ? "Platform Announcement"
                : targetLabel
                  ? `Team Announcement — ${targetLabel}`
                  : "Team Announcement",
            message: finalMsg,
            audience: audienceValue,
            ...(ctx.organizationId ? { organization_id: ctx.organizationId } : {}),
          });
          if (error) throw error;
          return { success: true, message: `Announcement sent: "${finalMsg}"` };
        }

        const value =
          input
            .replace(/^(create|add|new)\s+\w+[:\s]*/i, "")
            .trim() || `New ${moduleName} item`;
        const { error } = await supabase.from(cfg.table).insert({
          [cfg.labelField]: value,
          ...(ctx.organizationId ? { organization_id: ctx.organizationId } : {}),
        });
        if (error) throw error;
        return { success: true, message: `Created ${moduleName} record: "${value}"` };
      }

      const { data, error } = await supabase
        .from(cfg.table)
        .select("*")
        .limit(10);

      if (error) throw error;
      if (!data?.length) {
        return { success: true, message: `No ${moduleName} records found.` };
      }

      const summary = data
        .map((row: Record<string, unknown>) => `• ${row[cfg.labelField] ?? row["id"] ?? "Record"}`)
        .join("\n");

      return {
        success: true,
        message: `${moduleName} (${data.length}):\n${summary}`,
        data,
      };
    },
  });
}
