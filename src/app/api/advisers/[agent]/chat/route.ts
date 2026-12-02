/**
 * POST /api/advisers/:agent/chat
 *
 * Saves the founder's message, sends the conversation to Claude with the
 * adviser's identity and the business context, streams the reply back as it
 * is written, then saves the reply with its token usage and cost.
 *
 * The response is newline-delimited JSON events:
 *   {"type":"conversation","id":"…"}     the conversation the messages belong to
 *   {"type":"text","text":"…"}           a piece of the reply
 *   {"type":"done","costUsd":0.012}      reply finished and saved
 *   {"type":"error","message":"…"}       something went wrong
 */
import Anthropic from "@anthropic-ai/sdk";
import { AGENTS, getAgent, type AgentId } from "@/lib/agents";
import { liveData, projectBrief } from "@/lib/advisers/context";
import { isLive, systemPrompt } from "@/lib/advisers/prompts";
import {
  addMessage,
  createConversation,
  getConversationAgent,
  getMessages,
  type Usage,
} from "@/lib/conversations";

const MODEL = "claude-opus-5-5";
const MAX_MESSAGE_LENGTH = 20_000;

/** US dollars per million tokens. Fallback models are priced in case a reply is rerouted. */
const PRICES: Record<string, { input: number; output: number; cacheRead: number }> = {
  "claude-opus-5-5": { input: 4, output: 20, cacheRead: 0.2 },
  "claude-opus-5": { input: 5, output: 25, cacheRead: 0.5 },
  "claude-opus-4-8": { input: 5, output: 25, cacheRead: 0.5 },
};

function costOf(model: string, u: Anthropic.Beta.BetaUsage) {
  const p = PRICES[model] ?? PRICES[MODEL];
  const cacheWrite = u.cache_creation_input_tokens ?? 0;
  const cacheRead = u.cache_read_input_tokens ?? 0;
  return (
    (u.input_tokens * p.input + cacheWrite * p.input * 1.25 + cacheRead * p.cacheRead + u.output_tokens * p.output) /
    1_000_000
  );
}

function friendlyError(err: unknown) {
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

export async function POST(request: Request, ctx: RouteContext<"/api/advisers/[agent]/chat">) {
  const { agent: agentParam } = await ctx.params;
  const agent = AGENTS.find((a) => a.id === agentParam)?.id as AgentId | undefined;
  if (!agent || !isLive(agent)) {
    return Response.json({ error: "This adviser isn't connected yet." }, { status: 404 });
  }
  if (!process.env.ANTHROPIC_API_KEY) {
    return Response.json(
      { error: 'ANTHROPIC_API_KEY is missing. Add it to .env.local, then restart "npm run dev".' },
      { status: 500 },
    );
  }

  const body = (await request.json().catch(() => null)) as { conversationId?: string | null; message?: string } | null;
  const message = body?.message?.trim() ?? "";
  if (!message || message.length > MAX_MESSAGE_LENGTH) {
    return Response.json({ error: "Write a message (up to 20,000 characters)." }, { status: 400 });
  }

  // Continue the given conversation, or start a new one.
  let conversationId = body?.conversationId ?? null;
  if (conversationId && (await getConversationAgent(conversationId)) !== agent) {
    return Response.json({ error: "Conversation not found." }, { status: 404 });
  }
  conversationId ??= await createConversation(agent);
  await addMessage(conversationId, "user", message);

  const [history, identity, brief, live] = await Promise.all([
    getMessages(conversationId),
    systemPrompt(agent),
    projectBrief(),
    liveData(),
  ]);

  const client = new Anthropic();
  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    async start(controller) {
      const send = (event: object) => controller.enqueue(encoder.encode(`${JSON.stringify(event)}\n`));
      send({ type: "conversation", id: conversationId });

      try {
        const reply = client.beta.messages.stream(
          {
            model: MODEL,
            max_tokens: 16_000,
            // Effort defaults to "medium" on this model; set explicitly so it's visible.
            output_config: { effort: "medium" },
            // If a safety check declines the request, Anthropic reruns it on a suitable fallback model.
            betas: ["server-side-fallback-2026-07-01"],
            fallbacks: "default",
            // Cache the conversation so far, so the next message costs less.
            cache_control: { type: "ephemeral" },
            system: [
              // Foundation file, shared rules and project brief: large and stable, so cached.
              { type: "text", text: `${identity}\n\n${brief}`, cache_control: { type: "ephemeral" } },
              // Live data changes often, so it comes after the cached part.
              { type: "text", text: live },
            ],
            // Text only: earlier reasoning isn't sent back, which keeps requests simple and valid.
            messages: history.map((m) => ({ role: m.role, content: m.content })),
          },
          { signal: request.signal },
        );

        for await (const event of reply) {
          if (event.type === "content_block_delta" && event.delta.type === "text_delta") {
            send({ type: "text", text: event.delta.text });
          }
        }

        const final = await reply.finalMessage();
        if (final.stop_reason === "refusal") {
          send({ type: "error", message: `${getAgent(agent).name} couldn't answer that one. Try rephrasing the question.` });
          return;
        }

        let text = final.content
          .filter((b): b is Anthropic.Beta.BetaTextBlock => b.type === "text")
          .map((b) => b.text)
          .join("");
        if (final.stop_reason === "max_tokens") {
          const note = "\n\n(The reply hit its length limit and was cut short.)";
          text += note;
          send({ type: "text", text: note });
        }

        const usage: Usage = {
          model: final.model,
          input_tokens: final.usage.input_tokens,
          cache_read_tokens: final.usage.cache_read_input_tokens ?? 0,
          cache_write_tokens: final.usage.cache_creation_input_tokens ?? 0,
          output_tokens: final.usage.output_tokens,
          cost_usd: costOf(final.model, final.usage),
        };
        await addMessage(conversationId, "assistant", text, usage);
        send({ type: "done", costUsd: usage.cost_usd });
      } catch (err) {
        if (!request.signal.aborted) send({ type: "error", message: friendlyError(err) });
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: { "Content-Type": "application/x-ndjson; charset=utf-8", "Cache-Control": "no-store" },
  });
}
