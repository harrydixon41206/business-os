/**
 * POST /api/advisers/:agent/chat
 *
 * Saves the founder's message, sends the conversation to Claude with the
 * business context and the adviser's foundation file, streams the reply back
 * as it is written, then saves the reply with its token usage and cost.
 *
 * The response is newline-delimited JSON events:
 *   {"type":"conversation","id":"…"}     the conversation the messages belong to
 *   {"type":"text","text":"…"}           a piece of the reply
 *   {"type":"done","costUsd":0.012}      reply finished and saved
 *   {"type":"error","message":"…"}       something went wrong
 */
import type Anthropic from "@anthropic-ai/sdk";
import { getAgent } from "@/lib/agents";
import { BASE_PARAMS, claude, costOf, EFFORT, friendlyError, systemBlocks } from "@/lib/advisers/claude";
import { businessContext } from "@/lib/advisers/context";
import { isLive, systemPrompt } from "@/lib/advisers/prompts";
import {
  addMessage,
  createConversation,
  getConversationAgent,
  getMessages,
  type Usage,
} from "@/lib/conversations";

const MAX_MESSAGE_LENGTH = 20_000;

export async function POST(request: Request, ctx: RouteContext<"/api/advisers/[agent]/chat">) {
  const { agent } = await ctx.params;
  if (!isLive(agent)) {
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

  const [history, context, identity] = await Promise.all([
    getMessages(conversationId),
    businessContext(),
    systemPrompt(agent),
  ]);

  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      const send = (event: object) => controller.enqueue(encoder.encode(`${JSON.stringify(event)}\n`));
      send({ type: "conversation", id: conversationId });

      try {
        const reply = claude().beta.messages.stream(
          {
            ...BASE_PARAMS,
            output_config: { effort: EFFORT },
            // Cache the conversation so far, so the next message costs less.
            cache_control: { type: "ephemeral" },
            system: systemBlocks(context, identity),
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
