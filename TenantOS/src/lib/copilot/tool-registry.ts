import type { Role } from "@/lib/tenant-store";
import { routeWithGeminiServer } from "./gemini-server";

export interface CopilotContext {
  role: Role;
  userId?: string | undefined;
  userEmail?: string | undefined;
  organizationId?: string | null | undefined;
}

export interface CopilotResult {
  success: boolean;
  message: string;
  data?: unknown;
}

export interface CopilotTool {
  id: string;
  module: string;
  description: string;
  examples: string[];
  allowedRoles: Role[];
  keywords: string[];
  execute: (input: string, ctx: CopilotContext) => Promise<CopilotResult>;
}

export class ToolRegistry {
  private tools: CopilotTool[] = [];

  register(tool: CopilotTool): void {
    const existingIndex = this.tools.findIndex((t) => t.id === tool.id);
    if (existingIndex >= 0) {
      this.tools[existingIndex] = tool;
    } else {
      this.tools.push(tool);
    }
  }

  getAuthorizedTools(role: Role): CopilotTool[] {
    return this.tools.filter((t) => t.allowedRoles.includes(role));
  }

  private async selectToolWithGemini(
    input: string,
    authorized: CopilotTool[]
  ): Promise<{ toolId: string | null; argument: string; reply?: string } | null> {
    const toolCatalog = authorized.map((t) => ({
      id: t.id,
      module: t.module,
      description: t.description,
      examples: t.examples,
    }));

    try {
      return await routeWithGeminiServer({
        data: { input, tools: toolCatalog },
      });
    } catch {
      return null;
    }
  }

  async dispatch(input: string, ctx: CopilotContext): Promise<CopilotResult> {
    const normalized = input.trim().toLowerCase();
    if (!normalized) {
      return { success: false, message: "Please enter a command or question." };
    }

    const authorized = this.getAuthorizedTools(ctx.role);

    let bestTool: CopilotTool | null = null;
    let bestScore = 0;

    for (const tool of authorized) {
      let score = 0;
      for (const kw of tool.keywords) {
        if (normalized.includes(kw.toLowerCase())) {
          score += kw.split(" ").length * 2;
        }
      }
      if (score > bestScore) {
        bestScore = score;
        bestTool = tool;
      }
    }

    const isWriteIntent =
      normalized.includes("create") ||
      normalized.includes("send") ||
      normalized.includes("announce") ||
      normalized.includes("annoucement") ||
      normalized.includes("notify");

    if (bestTool && bestScore >= 4 && !isWriteIntent) {
      try {
        return await bestTool.execute(input, ctx);
      } catch (err) {
        return {
          success: false,
          message:
            err instanceof Error ? err.message : "Failed to execute copilot action.",
        };
      }
    }

    const geminiPick = await this.selectToolWithGemini(input, authorized);
    if (geminiPick) {
      if (geminiPick.toolId) {
        const matched = authorized.find((t) => t.id === geminiPick.toolId);
        if (matched) {
          try {
            return await matched.execute(geminiPick.argument || input, ctx);
          } catch (err) {
            return {
              success: false,
              message:
                err instanceof Error
                  ? err.message
                  : "Failed to execute copilot action.",
            };
          }
        }
      }
      if (geminiPick.reply && (!bestTool || bestScore === 0)) {
        return { success: true, message: geminiPick.reply };
      }
    }

    if (!bestTool || bestScore === 0) {
      return {
        success: false,
        message: `I couldn't match that to an authorized action for ${ctx.role}. Try asking: ${authorized
          .slice(0, 3)
          .map((t) => `"${t.examples[0]}"`)
          .join(", ")}.`,
      };
    }

    try {
      return await bestTool.execute(input, ctx);
    } catch (err) {
      return {
        success: false,
        message:
          err instanceof Error ? err.message : "Failed to execute copilot action.",
      };
    }
  }
}

export const copilotRegistry = new ToolRegistry();
