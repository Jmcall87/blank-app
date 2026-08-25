import { db } from "./db";
import { decryptSecret } from "./crypto";

export interface AISettings {
  provider: string;
  apiKey: string;
  endpointUrl?: string | null;
  model?: string | null;
}

export function getSettingsFor(userId: string): AISettings | null {
  const row = db.prepare("SELECT * FROM ai_provider_settings WHERE user_id = ?").get(userId) as any;
  if (!row) return null;
  try {
    return {
      provider: row.provider,
      apiKey: decryptSecret(row.encrypted_api_key),
      endpointUrl: row.endpoint_url,
      model: row.model,
    };
  } catch {
    return null;
  }
}

export interface ChatMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

export async function getAICompletion(
  settings: AISettings,
  messages: ChatMessage[],
  opts: { maxTokens?: number; temperature?: number } = {}
): Promise<string> {
  const maxTokens = opts.maxTokens ?? 500;
  const temperature = opts.temperature ?? 0.7;
  switch (settings.provider) {
    case "anthropic":
      return callAnthropic(settings, messages, maxTokens, temperature);
    case "google":
      return callGoogle(settings, messages, maxTokens, temperature);
    case "openai":
    case "custom":
      return callOpenAICompatible(settings, messages, maxTokens, temperature);
    default:
      throw new Error(`Unknown provider: ${settings.provider}`);
  }
}

async function withTimeout(res: Promise<Response>, ms = 45000): Promise<Response> {
  return Promise.race([res, new Promise<never>((_, rej) => setTimeout(() => rej(new Error("AI request timed out")), ms))]);
}

async function callAnthropic(s: AISettings, messages: ChatMessage[], maxTokens: number, temperature: number): Promise<string> {
  const system = messages.filter((m) => m.role === "system").map((m) => m.content).join("\n");
  const chat = messages.filter((m) => m.role !== "system");
  const res = await withTimeout(
    fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-api-key": s.apiKey,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model: s.model || "claude-sonnet-4-20250514",
        max_tokens: maxTokens,
        temperature,
        system: system || undefined,
        messages: chat.map((m) => ({ role: m.role === "assistant" ? "assistant" : "user", content: m.content })),
      }),
    })
  );
  if (!res.ok) throw new Error(`Anthropic error ${res.status}`);
  const data = await res.json();
  const text = data?.content?.[0]?.text;
  if (typeof text !== "string") throw new Error("Empty Anthropic response");
  return text.trim();
}

async function callOpenAICompatible(s: AISettings, messages: ChatMessage[], maxTokens: number, temperature: number): Promise<string> {
  const base = s.endpointUrl?.replace(/\/+$/, "") || "https://api.openai.com/v1";
  const res = await withTimeout(
    fetch(`${base}/chat/completions`, {
      method: "POST",
      headers: { "content-type": "application/json", authorization: `Bearer ${s.apiKey}` },
      body: JSON.stringify({
        model: s.model || "gpt-4o-mini",
        max_tokens: maxTokens,
        temperature,
        messages,
      }),
    })
  );
  if (!res.ok) throw new Error(`Provider error ${res.status}`);
  const data = await res.json();
  const text = data?.choices?.[0]?.message?.content;
  if (typeof text !== "string") throw new Error("Empty response");
  return text.trim();
}

async function callGoogle(s: AISettings, messages: ChatMessage[], maxTokens: number, temperature: number): Promise<string> {
  const model = s.model || "gemini-2.0-flash";
  const system = messages.filter((m) => m.role === "system").map((m) => m.content).join("\n");
  const contents = messages
    .filter((m) => m.role !== "system")
    .map((m) => ({ role: m.role === "assistant" ? "model" : "user", parts: [{ text: m.content }] }));
  const res = await withTimeout(
    fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(s.apiKey)}`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        contents,
        systemInstruction: system ? { parts: [{ text: system }] } : undefined,
        generationConfig: { maxOutputTokens: maxTokens, temperature },
      }),
    })
  );
  if (!res.ok) throw new Error(`Google error ${res.status}`);
  const data = await res.json();
  const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (typeof text !== "string") throw new Error("Empty Google response");
  return text.trim();
}
