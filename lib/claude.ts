import Anthropic from "@anthropic-ai/sdk";

export const hasKey = () => !!process.env.ANTHROPIC_API_KEY;
const hits = new Map<string, number[]>();

/** Light per-visitor limit so a public link can't run up the bill. Per server instance only. */
export function tooMany(req: Request, max = 20) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0] ?? "local";
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < 60_000);
  recent.push(now);
  if (hits.size > 5000) hits.clear();
  hits.set(ip, recent);
  return recent.length > max;
}

export async function askJson<T>(system: string, content: Anthropic.Beta.BetaContentBlockParam[], schema: Record<string, unknown>): Promise<T> {
  const client = new Anthropic({ timeout: 25_000, maxRetries: 1 });
  const res = await client.beta.messages.create({
    model: "claude-opus-5-5",
    max_tokens: 4000,
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    system,
    output_config: { effort: "low", format: { type: "json_schema", schema } },
    messages: [{ role: "user", content }],
  });
  if (res.stop_reason !== "end_turn") throw new Error(`Stopped: ${res.stop_reason}`);
  return JSON.parse(res.content.map((b) => (b.type === "text" ? b.text : "")).join("")) as T;
}
