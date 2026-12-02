/**
 * Saved conversations with the advisers. Not cached: a chat must always show
 * the latest messages.
 */
import "server-only";
import { connection } from "next/server";
import type { AgentId } from "./agents";
import { db, unwrap } from "./db";

export interface SavedMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  cost_usd: number | null;
}

export interface Conversation {
  id: string;
  messages: SavedMessage[];
  /** Total cost of the adviser's replies in this conversation, in US dollars. */
  costUsd: number;
}

export interface Usage {
  model: string;
  input_tokens: number;
  cache_read_tokens: number;
  cache_write_tokens: number;
  output_tokens: number;
  cost_usd: number;
}

/** The adviser's most recent conversation, or null if there isn't one yet. */
export async function getLatestConversation(agent: AgentId): Promise<Conversation | null> {
  // Always read at request time, never baked into the pre-built page.
  await connection();
  const rows = unwrap(
    await db()
      .from("conversations")
      .select("id, messages(id, role, content, cost_usd, created_at)")
      .eq("agent", agent)
      .order("created_at", { ascending: false })
      .limit(1),
  ) as { id: string; messages: (SavedMessage & { created_at: string })[] }[];

  const row = rows[0];
  if (!row) return null;
  const messages = [...row.messages]
    .sort((a, b) => a.created_at.localeCompare(b.created_at))
    .map(({ id, role, content, cost_usd }) => ({ id, role, content, cost_usd: cost_usd === null ? null : Number(cost_usd) }));
  return { id: row.id, messages, costUsd: messages.reduce((sum, m) => sum + (m.cost_usd ?? 0), 0) };
}

export async function getConversationAgent(id: string): Promise<AgentId | null> {
  const rows = unwrap(await db().from("conversations").select("agent").eq("id", id).limit(1)) as { agent: AgentId }[];
  return rows[0]?.agent ?? null;
}

export async function createConversation(agent: AgentId): Promise<string> {
  const row = unwrap(await db().from("conversations").insert({ agent }).select("id").single()) as { id: string };
  return row.id;
}

export async function getMessages(conversationId: string): Promise<SavedMessage[]> {
  return unwrap(
    await db()
      .from("messages")
      .select("id, role, content, cost_usd")
      .eq("conversation_id", conversationId)
      .order("created_at"),
  ) as SavedMessage[];
}

export async function addMessage(
  conversationId: string,
  role: "user" | "assistant",
  content: string,
  usage?: Usage,
): Promise<string> {
  const row = unwrap(
    await db()
      .from("messages")
      .insert({ conversation_id: conversationId, role, content, ...usage })
      .select("id")
      .single(),
  ) as { id: string };
  return row.id;
}
