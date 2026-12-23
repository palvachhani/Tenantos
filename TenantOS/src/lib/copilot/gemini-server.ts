import { createServerFn } from "@tanstack/react-start";

export interface GeminiRouteRequest {
  input: string;
  tools: Array<{
    id: string;
    module: string;
    description: string;
    examples: string[];
  }>;
}

export interface GeminiRouteResponse {
  toolId: string | null;
  argument: string;
  reply?: string;
}

export const routeWithGeminiServer = createServerFn({ method: "POST" })
  .inputValidator((data: GeminiRouteRequest) => data)
  .handler(async ({ data }): Promise<GeminiRouteResponse | null> => {
    const apiKey = process.env["GEMINI_API_KEY"];
    if (!apiKey || !apiKey.trim()) {
      throw new Error("GEMINI_API_KEY is not configured on the server.");
    }

    const prompt = [
      "You are the TenantOS AI Copilot router.",
      "Given the user's message and the authorized tools JSON below, pick the single best matching toolId, extract any argument/title/id/message if needed, or set toolId to null and provide a helpful short reply.",
      "When the user asks to send an announcement or notification, rewrite the message in a clear, polite, professional B2B tone instead of copying raw casual text, and NEVER invent dates, times, or details that the user did not state.",
      'Respond ONLY with valid JSON: {"toolId": string | null, "argument": string, "reply": string}.',
      `Tools: ${JSON.stringify(data.tools)}`,
      `User message: ${data.input}`,
    ].join("\n");

    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent?key=${encodeURIComponent(apiKey.trim())}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: AbortSignal.timeout(4000),
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { responseMimeType: "application/json" },
        }),
      }
    );

    if (!res.ok) {
      throw new Error(`Gemini API error: ${res.status}`);
    }

    const json = (await res.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    const text = json.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!text) return null;

    return JSON.parse(text) as GeminiRouteResponse;
  });
