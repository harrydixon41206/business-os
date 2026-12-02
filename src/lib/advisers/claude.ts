/**
 * Shared settings and helpers for calling Claude, used by one-to-one chats
 * and collective consultations.
 */
import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import type { z } from "zod";

export const MODEL = "claude-opus-5-5";

/** Settings every adviser request shares. */
export const BASE_PARAMS = {
  model: MODEL,
  max_tokens: 16_000,
  // If a safety check declines the request, Anthropic reruns it on a suitable fallback model.
  betas: ["server-side-fallback-2026-07-01"],
  fallbacks: "default" as const,
};

/** Effort defaults to "medium" on this model; set explicitly so it's visible. */
export const EFFORT = "medium" as const;

let client: Anthropic | undefined;
export function claude() {
  client ??= new Anthropic();
  return client;
}

/**
 * The system prompt in two cached parts. The business context comes first and
 * is identical for every adviser, so in a consultation it is written to the
 * cache once and then read cheaply by the others. The adviser's own identity
 * follows.
 */
export function systemBlocks(context: string, identity: string): Anthropic.Beta.BetaTextBlockParam[] {
  return [
    { type: "text", text: context, cache_control: { type: "ephemeral" } },
    { type: "text", text: identity, cache_control: { type: "ephemeral" } },
  ];
}

/** US dollars per million tokens. Fallback models are priced in case a reply is rerouted. */
const PRICES: Record<string, { input: number; output: number; cacheRead: number }> = {
  "claude-opus-5-5": { input: 4, output: 20, cacheRead: 0.2 },
  "claude-opus-5": { input: 5, output: 25, cacheRead: 0.5 },
  "claude-opus-4-8": { input: 5, output: 25, cacheRead: 0.5 },
};

export function costOf(model: string, u: Anthropic.Beta.BetaUsage) {
  const p = PRICES[model] ?? PRICES[MODEL];
  const cacheWrite = u.cache_creation_input_tokens ?? 0;
  const cacheRead = u.cache_read_input_tokens ?? 0;
  return (
    (u.input_tokens * p.input + cacheWrite * p.input * 1.25 + cacheRead * p.cacheRead + u.output_tokens * p.output) /
    1_000_000
  );
}

/** Turn an API error into something the founder can act on. */
export function friendlyError(err: unknown) {
  if (err instanceof Anthropic.AuthenticationError) {
    return "The Anthropic API key was rejected. Check ANTHROPIC_API_KEY in .env.local, then restart the app.";
  }
  if (err instanceof Anthropic.PermissionDeniedError) {
    return "The Anthropic account doesn't allow this request. Check the account and billing at console.anthropic.com.";
  }
  if (err instanceof Anthropic.RateLimitError) {
    return "Too many requests, or the spending limit has been reached. Wait a minute, or check credit at console.anthropic.com.";
  }
  if (err instanceof Anthropic.BadRequestError && /credit|billing/i.test(err.message)) {
    return "The Anthropic account is out of credit. Add credit at console.anthropic.com → Billing.";
  }
  if (err instanceof Anthropic.APIError) {
    return `The AI service returned an error (${err.status ?? "no status"}). Try again in a moment.`;
  }
  return err instanceof Error ? err.message : "Something went wrong.";
}

/**
 * Ask for an answer in a fixed shape (structured output) and check it.
 * `onStart` fires as soon as the reply begins, which is when the prompt
 * cache has been written and other requests can reuse it.
 */
export async function structuredCall<T>({
  system,
  prompt,
  schema,
  onStart,
}: {
  system: Anthropic.Beta.BetaTextBlockParam[];
  prompt: string;
  schema: z.ZodType<T>;
  onStart?: () => void;
}): Promise<{ data: T; costUsd: number }> {
  const stream = claude().beta.messages.stream({
    ...BASE_PARAMS,
    output_config: { effort: EFFORT, format: betaZodOutputFormat(schema) },
    system,
    messages: [{ role: "user", content: prompt }],
  });

  // Wait for the reply to finish, noting when it begins.
  let started = false;
  for await (const event of stream) {
    if (!started && event) {
      started = true;
      onStart?.();
    }
  }
  const final = await stream.finalMessage();

  if (final.stop_reason === "refusal") throw new Error("Declined to answer this question.");
  if (final.stop_reason === "max_tokens") throw new Error("The answer was too long and was cut off.");

  const text = final.content
    .filter((b): b is Anthropic.Beta.BetaTextBlock => b.type === "text")
    .map((b) => b.text)
    .join("");
  const data = schema.parse(JSON.parse(text));
  return { data, costUsd: costOf(final.model, final.usage) };
}
