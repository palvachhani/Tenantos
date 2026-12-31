import { useEffect, useState } from "react";
import { Bot, Send, Sparkles, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/lib/auth-context";
import { registerTenantOSCopilotTools } from "@/lib/copilot/register-tools";
import { copilotRegistry } from "@/lib/copilot/tool-registry";
import { useTenant } from "@/lib/tenant-store";

interface ChatMessage {
  id: string;
  sender: "user" | "copilot";
  text: string;
}

export function CopilotWidget() {
  const { user } = useAuth();
  const { role, activeOrganizationId } = useTenant();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [running, setRunning] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "welcome",
      sender: "copilot",
      text: "Hi! I'm the TenantOS Copilot. Ask me to list or create tasks, projects, check leaves, or manage organizations.",
    },
  ]);

  useEffect(() => {
    registerTenantOSCopilotTools();
  }, []);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || running) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      sender: "user",
      text: trimmed,
    };
    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setRunning(true);
    registerTenantOSCopilotTools();

    const result = await copilotRegistry.dispatch(trimmed, {
      role,
      userId: user?.id,
      userEmail: user?.email ?? undefined,
      organizationId: activeOrganizationId,
    });

    setMessages((prev) => [
      ...prev,
      {
        id: `c-${Date.now()}`,
        sender: "copilot",
        text: result.message,
      },
    ]);
    setRunning(false);
  };

  return (
    <div className="fixed bottom-5 right-5 z-50">
      {open ? (
        <div
          role="dialog"
          aria-modal="false"
          aria-label="TenantOS AI Copilot panel"
          className="flex h-[28rem] w-80 flex-col overflow-hidden rounded-2xl border bg-card shadow-xl sm:w-96"
        >
          <div className="flex items-center justify-between border-b bg-primary px-4 py-3 text-primary-foreground">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4" />
              <span className="text-sm font-semibold">TenantOS Copilot</span>
              <span className="rounded bg-white/20 px-1.5 py-0.5 text-[10px]">
                {role}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close TenantOS AI Copilot panel"
              title="Close Copilot"
              className="rounded p-1 hover:bg-white/20"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div
            role="log"
            aria-live="polite"
            aria-label="TenantOS Copilot conversation history"
            className="flex-1 space-y-3 overflow-y-auto p-4 text-sm"
          >
            {messages.map((m) => (
              <div
                key={m.id}
                className={`whitespace-pre-line rounded-xl px-3 py-2 ${m.sender === "user"
                    ? "ml-8 bg-primary text-primary-foreground"
                    : "mr-6 bg-muted text-foreground"
                  }`}
              >
                {m.text}
              </div>
            ))}
            {running && (
              <div className="mr-6 rounded-xl bg-muted px-3 py-2 text-xs text-muted-foreground">
                Running action…
              </div>
            )}
          </div>

          <form onSubmit={handleSend} className="flex gap-2 border-t p-3">
            <Input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="e.g. Show tasks or Create task: ..."
              aria-label="Ask TenantOS Copilot a question or command"
              className="text-sm"
            />
            <Button
              type="submit"
              size="icon"
              disabled={running}
              aria-label="Send message to TenantOS Copilot"
            >
              <Send className="h-4 w-4" />
            </Button>
          </form>
        </div>
      ) : (
        <Button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Open TenantOS AI Copilot assistant"
          className="h-12 rounded-full px-4 shadow-lg"
        >
          <Bot className="mr-2 h-5 w-5" />
          Copilot
        </Button>
      )}
    </div>
  );
}
