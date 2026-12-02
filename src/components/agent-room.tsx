"use client";

import { startTransition, useEffect, useRef, useState, ViewTransition } from "react";
import { ArrowUp, Plus } from "lucide-react";
import { AGENTS, agentTint, getAgent, type AgentId } from "@/lib/agents";
import type { ConsultationRecord } from "@/lib/consultation-types";
import type { Conversation } from "@/lib/conversations";
import { AgentMark, AgentShape, FiveShapes } from "./agent-mark";
import { ConsultationView, formatUSD, NewConsultation } from "./consultation-view";
import { Button, Card } from "./ui";
import { cn } from "@/lib/utils";

type Mode = "chat" | "consultation";

/** A chat message, with the cost of the reply when it came from an adviser. */
interface ChatEntry {
  id: string;
  from: "user" | AgentId;
  text: string;
  costUsd?: number | null;
}

/** One adviser's current conversation. */
interface Chat {
  conversationId: string | null;
  messages: ChatEntry[];
  /** How many messages were loaded from the database (they animate in as a group). */
  loadedCount: number;
  costUsd: number;
  pending: boolean;
  error: string | null;
}

const EMPTY_CHAT: Chat = { conversationId: null, messages: [], loadedCount: 0, costUsd: 0, pending: false, error: null };

function fromSaved(agent: AgentId, saved: Conversation | null): Chat {
  const messages = (saved?.messages ?? []).map((m) => ({
    id: m.id,
    from: m.role === "user" ? ("user" as const) : agent,
    text: m.content,
    costUsd: m.cost_usd,
  }));
  return { ...EMPTY_CHAT, conversationId: saved?.id ?? null, messages, loadedCount: messages.length, costUsd: saved?.costUsd ?? 0 };
}

/** The pill behind the selected adviser; glides between items on change. */
function SelectionPill({ name, color }: { name: string; color: string }) {
  return (
    <ViewTransition name={name} share="indicator" default="none">
      <span aria-hidden className="absolute inset-0 rounded-[inherit]" style={{ backgroundColor: color }} />
    </ViewTransition>
  );
}

/** "new" = the form for asking a new question. */
type ActiveConsultation = string | "new";

export function AgentRoom({
  saved,
  consultations: initialConsultations,
}: {
  saved: Record<AgentId, Conversation | null>;
  consultations: ConsultationRecord[];
}) {
  const [mode, setModeState] = useState<Mode>("chat");
  const [selected, setSelectedState] = useState<AgentId>("athena");
  // Wrapping changes in startTransition lets React animate them with view transitions.
  const setMode = (m: Mode) => startTransition(() => setModeState(m));
  const setSelected = (id: AgentId) => startTransition(() => setSelectedState(id));

  /* ---- Collective consultations ---- */
  const [consultations, setConsultations] = useState(initialConsultations);
  const [active, setActiveState] = useState<ActiveConsultation>("new");
  const setActive = (id: ActiveConsultation) => startTransition(() => setActiveState(id));
  const current = consultations.find((c) => c.id === active);

  const replaceConsultation = (next: ConsultationRecord) =>
    setConsultations((prev) => prev.map((c) => (c.id === next.id ? next : c)));

  /** Starts a consultation; returns an error message, or null if it started. */
  const startConsultation = async (input: {
    question: string;
    brief: string | null;
    originAgent: AgentId | null;
  }): Promise<string | null> => {
    try {
      const res = await fetch("/api/consultations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      });
      const body = (await res.json().catch(() => null)) as { consultation?: ConsultationRecord; error?: string } | null;
      if (!res.ok || !body?.consultation) return body?.error ?? "Couldn't start the consultation.";
      const created = body.consultation;
      startTransition(() => {
        setConsultations((prev) => [created, ...prev]);
        setActiveState(created.id);
        setModeState("consultation");
      });
      return null;
    } catch {
      return "Couldn't reach the app. Is it still running?";
    }
  };

  // While any consultation is running, check its progress every couple of seconds.
  const runningIds = consultations
    .filter((c) => c.status === "running")
    .map((c) => c.id)
    .join(",");
  useEffect(() => {
    if (!runningIds) return;
    const timer = setInterval(async () => {
      for (const id of runningIds.split(",")) {
        const res = await fetch(`/api/consultations/${id}`).catch(() => null);
        if (!res?.ok) continue;
        const { consultation } = (await res.json()) as { consultation: ConsultationRecord };
        setConsultations((prev) => prev.map((c) => (c.id === id ? consultation : c)));
      }
    }, 2500);
    return () => clearInterval(timer);
  }, [runningIds]);

  /* ---- One saved conversation per adviser ---- */
  // Chats live here (not inside the chat view) so they survive switching between advisers.
  const [chats, setChats] = useState(
    () => Object.fromEntries(AGENTS.map((a) => [a.id, fromSaved(a.id, saved[a.id])])) as Record<AgentId, Chat>,
  );
  // Refs, so a message sent straight after a new conversation starts uses its id.
  const conversationIds = useRef(
    Object.fromEntries(AGENTS.map((a) => [a.id, saved[a.id]?.id ?? null])) as Record<AgentId, string | null>,
  );
  const updateChat = (agent: AgentId, change: (c: Chat) => Chat) =>
    setChats((prev) => ({ ...prev, [agent]: change(prev[agent]) }));

  const send = async (agent: AgentId, text: string) => {
    const name = getAgent(agent).name;
    const replyId = crypto.randomUUID();
    const updateReply = (change: (m: ChatEntry) => ChatEntry) =>
      updateChat(agent, (c) => ({ ...c, messages: c.messages.map((m) => (m.id === replyId ? change(m) : m)) }));

    updateChat(agent, (c) => ({
      ...c,
      pending: true,
      error: null,
      messages: [...c.messages, { id: crypto.randomUUID(), from: "user", text }, { id: replyId, from: agent, text: "" }],
    }));

    try {
      const res = await fetch(`/api/advisers/${agent}/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ conversationId: conversationIds.current[agent], message: text }),
      });
      if (!res.ok || !res.body) {
        const body = (await res.json().catch(() => null)) as { error?: string } | null;
        throw new Error(body?.error ?? `Couldn't reach ${name}. Is the app still running?`);
      }

      // The reply arrives as one JSON event per line.
      const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
      let buffer = "";
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += value;
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";
        for (const line of lines) {
          if (!line) continue;
          const event = JSON.parse(line);
          if (event.type === "conversation") {
            conversationIds.current[agent] = event.id;
            updateChat(agent, (c) => ({ ...c, conversationId: event.id }));
          } else if (event.type === "text") {
            updateReply((m) => ({ ...m, text: m.text + event.text }));
          } else if (event.type === "done") {
            updateReply((m) => ({ ...m, costUsd: event.costUsd }));
            updateChat(agent, (c) => ({ ...c, costUsd: c.costUsd + event.costUsd }));
          } else if (event.type === "error") {
            throw new Error(event.message);
          }
        }
      }
    } catch (err) {
      updateChat(agent, (c) => ({
        ...c,
        error: err instanceof Error ? err.message : "Something went wrong.",
        // Drop the reply bubble if nothing arrived.
        messages: c.messages.filter((m) => m.id !== replyId || m.text),
      }));
    } finally {
      updateChat(agent, (c) => ({ ...c, pending: false }));
    }
  };

  const newConversation = (agent: AgentId) => {
    conversationIds.current[agent] = null;
    updateChat(agent, () => EMPTY_CHAT);
  };

  const openNewConsultation = () => {
    startTransition(() => {
      setModeState("consultation");
      setActiveState("new");
    });
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[260px_1fr]">
      {/* Left: who you're talking to */}
      <nav aria-label="Advisers" className="flex gap-2 overflow-x-auto lg:flex-col lg:overflow-visible">
        <button
          onClick={openNewConsultation}
          className={cn(
            "flex shrink-0 items-center gap-3 rounded-[24px] px-4 py-4 text-left transition-[background-color,color] duration-300 ease-[var(--ease-emphasized)]",
            mode === "consultation" ? "bg-foreground text-background" : "bg-surface hover:bg-surface-strong",
          )}
        >
          <FiveShapes />
          <span>
            <span className="block text-sm font-semibold">Consult all five</span>
            <span className={cn("block text-xs", mode === "consultation" ? "text-background/70" : "text-muted-foreground")}>
              {consultations.length} consultation{consultations.length === 1 ? "" : "s"}
            </span>
          </span>
        </button>

        {/* Consultation history, shown while in consultation mode */}
        <div className="collapsible hidden lg:grid" data-open={mode === "consultation"}>
          <div>
            <ul className="space-y-1 px-1 pb-2 pt-1">
              <li>
                <button
                  onClick={() => setActive("new")}
                  tabIndex={mode === "consultation" ? 0 : -1}
                  className={cn(
                    "relative flex w-full items-center gap-2 rounded-2xl px-3 py-2 text-left text-[13px] transition-colors",
                    active === "new" ? "font-medium" : "text-muted-foreground hover:bg-surface",
                  )}
                >
                  {active === "new" && mode === "consultation" && (
                    <SelectionPill name="consultation-indicator" color="var(--surface)" />
                  )}
                  <Plus className="relative size-4" /> <span className="relative">New consultation</span>
                </button>
              </li>
              {consultations.map((c) => {
                const isActive = c.id === active;
                return (
                  <li key={c.id}>
                    <button
                      onClick={() => setActive(c.id)}
                      tabIndex={mode === "consultation" ? 0 : -1}
                      className={cn(
                        "relative flex w-full items-start gap-2 rounded-2xl px-3 py-2 text-left text-[13px] leading-snug transition-colors",
                        isActive ? "font-medium" : "text-muted-foreground hover:bg-surface",
                      )}
                    >
                      {isActive && mode === "consultation" && (
                        <SelectionPill name="consultation-indicator" color="var(--surface)" />
                      )}
                      {c.origin_agent && <AgentMark agent={c.origin_agent} size="sm" className="relative mt-px size-4" />}
                      <span className="relative line-clamp-2 flex-1">{c.question}</span>
                      {c.status === "running" && (
                        <span aria-label="Running" className="relative mt-1.5 size-1.5 shrink-0 animate-pulse rounded-full bg-current" />
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>

        <div className="hidden h-2 lg:block" />

        {AGENTS.map((a) => {
          const isActive = mode === "chat" && selected === a.id;
          return (
            <button
              key={a.id}
              onClick={() => {
                setMode("chat");
                setSelected(a.id);
              }}
              aria-current={isActive ? "true" : undefined}
              className={cn(
                "group relative flex shrink-0 items-center gap-3 rounded-full py-2 pl-2 pr-5 text-left transition-colors",
                !isActive && "hover:bg-surface",
              )}
            >
              {isActive && <SelectionPill name="agent-indicator" color={agentTint(a.id, 18)} />}
              <AgentMark
                agent={a.id}
                className="relative transition-transform duration-500 ease-[var(--ease-emphasized)] group-hover:rotate-12"
              />
              <span className="relative">
                <span className="block text-sm font-semibold">{a.name}</span>
                <span className="block text-xs text-muted-foreground">
                  {chats[a.id].pending ? "Replying…" : a.role}
                </span>
              </span>
            </button>
          );
        })}
      </nav>

      {/* Right: the conversation or consultation */}
      {/* Cross-fades whenever the adviser, view or consultation changes. */}
      <ViewTransition key={mode === "chat" ? selected : active} enter="swap" exit="swap" default="none">
        <div className="min-w-0">
          {mode === "chat" ? (
            <AgentChat
              agentId={selected}
              chat={chats[selected]}
              onSend={(text) => send(selected, text)}
              onNewConversation={() => newConversation(selected)}
              onEscalate={(question, brief) => startConsultation({ question, brief, originAgent: selected })}
            />
          ) : current ? (
            <ConsultationView
              consultation={current}
              onDecided={(decisionId) => replaceConsultation({ ...current, decision_id: decisionId })}
            />
          ) : (
            <NewConsultation onStart={(question, brief) => startConsultation({ question, brief: brief || null, originAgent: null })} />
          )}
        </div>
      </ViewTransition>
    </div>
  );
}

/* ---------- One-to-one chat ---------- */

/**
 * A first draft of the brief for "Ask all five about this". The founder
 * reviews and edits it before it's sent. The idea is presented neutrally,
 * without naming the adviser who raised it, so the others judge it on its merits.
 */
function draftBrief(agentId: AgentId, messages: ChatEntry[]) {
  const agentMsgs = messages.filter((m) => m.from === agentId && m.text);
  const userMsgs = messages.filter((m) => m.from === "user");
  const idea = agentMsgs.at(-1)?.text ?? "";
  const context = userMsgs.at(-1)?.text ?? "";
  return {
    question: context || "Should we adopt this idea?",
    brief: [
      context && `The question: ${context}`,
      idea && `An idea under consideration: ${idea}`,
      "Assess this idea independently. Where do you agree, where would you push back, and what would you recommend overall?",
    ]
      .filter(Boolean)
      .join("\n\n"),
  };
}

/** "Vision and direction", "Strategic planning" → "vision and direction or strategic planning". */
function topics(focus: string[]) {
  const items = focus.map((f) => f[0].toLowerCase() + f.slice(1));
  return items.length > 1 ? `${items.slice(0, -1).join(", ")} or ${items.at(-1)}` : items[0];
}

function AgentChat({
  agentId,
  chat,
  onSend,
  onNewConversation,
  onEscalate,
}: {
  agentId: AgentId;
  chat: Chat;
  onSend: (text: string) => void;
  onNewConversation: () => void;
  /** Starts a consultation; resolves to an error message, or null if it started. */
  onEscalate: (question: string, brief: string) => Promise<string | null>;
}) {
  const agent = getAgent(agentId);
  const { messages, pending, error, costUsd, loadedCount } = chat;
  const [draft, setDraft] = useState("");
  const [escalation, setEscalation] = useState<{ question: string; brief: string } | null>(null);
  const [escalating, setEscalating] = useState(false);
  const [escalationError, setEscalationError] = useState<string | null>(null);
  const canEscalate = !pending && messages.some((m) => m.from === agentId && m.text);

  const send = () => {
    const text = draft.trim();
    if (!text || pending) return;
    onSend(text);
    setDraft("");
  };

  const escalate = async () => {
    if (!escalation) return;
    setEscalating(true);
    setEscalationError(null);
    const problem = await onEscalate(escalation.question.trim(), escalation.brief.trim());
    if (problem) {
      setEscalationError(problem);
      setEscalating(false);
    }
  };

  return (
    <div className="flex min-h-[600px] flex-col">
      {/* Header: a large tinted panel with the agent's shape */}
      <div className="relative overflow-hidden rounded-[32px] px-7 py-7" style={{ backgroundColor: agentTint(agentId, 16) }}>
        <AgentShape agent={agentId} className="animate-shape-in absolute -right-8 -top-10 size-44 opacity-90" />
        <div className="relative max-w-[75%]">
          <p className="text-sm font-medium text-muted-foreground">{agent.role}</p>
          <p className="mt-1 text-4xl font-normal tracking-tight">{agent.name}</p>
          <p className="mt-3 text-[15px] text-muted-foreground">{agent.summary}</p>
          {(costUsd > 0 || messages.length > 0) && (
            <div className="mt-5 flex flex-wrap items-center gap-2">
              {costUsd > 0 && (
                <span className="text-xs text-muted-foreground">This conversation: {formatUSD(costUsd)}</span>
              )}
              {messages.length > 0 && (
                <button
                  onClick={onNewConversation}
                  disabled={pending}
                  className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium text-muted-foreground transition-colors hover:bg-surface-raised hover:text-foreground disabled:opacity-40"
                >
                  <Plus className="size-3.5" /> New conversation
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      <div className="flex-1 space-y-5 px-1 py-8">
        {messages.length === 0 && (
          <p className="animate-rise-in py-10 text-center text-[15px] text-muted-foreground">
            Ask {agent.name} about {topics(agent.focus)}.
            <span className="mt-1 block text-[13px] text-subtle-foreground">
              {agent.name} reads your project file and the live projects, tasks and decisions.
            </span>
          </p>
        )}
        {messages.map((m, i) =>
          m.from === "user" ? (
            <div
              key={m.id}
              className="animate-message flex justify-end"
              style={{ "--i": i, animationDelay: i >= loadedCount ? "0ms" : undefined } as React.CSSProperties}
            >
              <p className="max-w-[80%] whitespace-pre-wrap rounded-[24px] rounded-br-lg bg-surface px-5 py-3 text-[15px]">
                {m.text}
              </p>
            </div>
          ) : (
            <div
              key={m.id}
              className="animate-message flex items-end gap-3"
              // A reply that arrives straight after your message lands a beat later.
              style={{ "--i": i, animationDelay: i >= loadedCount ? "180ms" : undefined } as React.CSSProperties}
            >
              <AgentMark agent={m.from} size="sm" className="mb-1" />
              <div className="max-w-[85%]">
                <p
                  className="whitespace-pre-wrap rounded-[24px] rounded-bl-lg px-5 py-3 text-[15px] leading-relaxed"
                  style={{ backgroundColor: agentTint(m.from, 12) }}
                >
                  {m.text || (
                    <span className="inline-flex items-center gap-2 text-muted-foreground">
                      <span className="flex gap-1" aria-hidden>
                        {[0, 1, 2].map((d) => (
                          <span
                            key={d}
                            className="size-1.5 animate-pulse rounded-full bg-current"
                            style={{ animationDelay: `${d * 160}ms` }}
                          />
                        ))}
                      </span>
                      Thinking
                    </span>
                  )}
                </p>
                {m.costUsd != null && (
                  <p className="mt-1 px-2 text-[11px] text-subtle-foreground">Cost {formatUSD(m.costUsd)}</p>
                )}
              </div>
            </div>
          ),
        )}
      </div>

      {escalation ? (
        /* Review the brief before it goes to all five */
        <Card className="animate-scale-in p-6">
          <div className="flex items-center gap-3">
            <FiveShapes />
            <div>
              <p className="text-base font-semibold">Ask all five advisers</p>
              <p className="text-[13px] text-muted-foreground">
                Check the summary of your chat with {agent.name}, then start a consultation.
              </p>
            </div>
          </div>

          <label className="mt-5 block text-xs font-semibold text-muted-foreground" htmlFor="esc-question">
            Question
          </label>
          <input
            id="esc-question"
            value={escalation.question}
            onChange={(e) => setEscalation({ ...escalation, question: e.target.value })}
            className="mt-1.5 h-12 w-full rounded-[16px] bg-surface-raised px-4 text-[15px] outline-none focus:ring-2 focus:ring-border"
          />

          <label className="mt-4 block text-xs font-semibold text-muted-foreground" htmlFor="esc-brief">
            Summary for the advisers
          </label>
          <textarea
            id="esc-brief"
            value={escalation.brief}
            onChange={(e) => setEscalation({ ...escalation, brief: e.target.value })}
            rows={7}
            className="mt-1.5 w-full resize-y rounded-[16px] bg-surface-raised px-4 py-3 text-[14px] leading-relaxed outline-none focus:ring-2 focus:ring-border"
          />
          <p className="mt-2 text-xs text-subtle-foreground">
            The idea is presented neutrally, without naming {agent.name}, so the others judge it on its merits.{" "}
            {agent.name} will defend it during cross-examination. This summary is a simple first draft: edit it so it
            says what you mean.
          </p>

          {escalationError && (
            <p role="alert" className="mt-3 text-[13px]" style={{ color: "var(--agent-ares)" }}>
              {escalationError}
            </p>
          )}

          <div className="mt-5 flex flex-wrap gap-2">
            <Button
              disabled={!escalation.question.trim() || !escalation.brief.trim() || escalating}
              onClick={escalate}
            >
              {escalating ? "Starting…" : "Start consultation"}
            </Button>
            <Button variant="ghost" onClick={() => setEscalation(null)} disabled={escalating}>
              Cancel
            </Button>
          </div>
        </Card>
      ) : (
        <>
          {error && (
            <p role="alert" className="animate-rise-in mb-3 rounded-[20px] bg-surface px-5 py-3 text-[14px]">
              <span className="font-semibold" style={{ color: "var(--agent-ares)" }}>
                Couldn&apos;t get a reply.
              </span>{" "}
              {error}
            </p>
          )}
          {canEscalate && (
            <div className="animate-rise-in mb-3 flex justify-end">
              <button
                onClick={() => setEscalation(draftBrief(agentId, messages))}
                className="inline-flex items-center gap-2 rounded-full bg-surface py-2 pl-3 pr-4 text-[13px] font-medium transition-colors hover:bg-surface-strong"
              >
                <FiveShapes small />
                Ask all five about this
              </button>
            </div>
          )}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              send();
            }}
            className="flex items-end gap-2 rounded-[28px] bg-surface py-2 pl-5 pr-2"
          >
            <textarea
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  send();
                }
              }}
              rows={1}
              aria-label={`Message ${agent.name}`}
              placeholder={`Ask ${agent.name}…`}
              className="max-h-40 min-h-10 flex-1 resize-none bg-transparent py-2.5 text-[15px] outline-none placeholder:text-subtle-foreground"
            />
            <button
              type="submit"
              aria-label="Send"
              disabled={!draft.trim() || pending}
              className="inline-flex size-10 shrink-0 items-center justify-center rounded-full transition-transform active:scale-90 disabled:opacity-40"
              style={{ backgroundColor: agent.colorVar, color: agent.onColorVar }}
            >
              <ArrowUp className="size-5" />
            </button>
          </form>
        </>
      )}
    </div>
  );
}
