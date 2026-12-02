"use client";

import { startTransition, useRef, useState, ViewTransition } from "react";
import { ArrowUp, Check, ChevronDown, Plus, Sparkles } from "lucide-react";
import { AGENTS, agentTint, getAgent, type AgentId } from "@/lib/agents";
import {
  SAMPLE_CHATS,
  SAMPLE_CONSULTATION,
  type ChatMessage,
  type Position,
  type Synthesis,
} from "@/lib/sample-data";
import type { Conversation } from "@/lib/conversations";
import { AgentMark, AgentShape } from "./agent-mark";
import { Badge, Button, Card } from "./ui";
import { cn } from "@/lib/utils";

type Mode = "chat" | "consultation";

interface Consultation {
  id: string;
  question: string;
  /** Set when the consultation was escalated from a one-to-one chat. */
  origin?: { agent: AgentId; brief: string };
  positions: Position[] | null; // null = waiting for the advisers
  synthesis: Synthesis | null;
}

const PROTOTYPE_PREFIX = "(Prototype)";
/** Messages beyond the sample ones were typed in this session. */
const SAMPLE_COUNT = 2;

/** A chat message, with the cost of the reply when it came from a live adviser. */
type ChatEntry = ChatMessage & { costUsd?: number | null };

/** State of a conversation with a live adviser (Athena). */
interface LiveChat {
  conversationId: string | null;
  messages: ChatEntry[];
  costUsd: number;
  pending: boolean;
  error: string | null;
}

/** The handlers a live chat passes to the chat view. */
interface LiveControls {
  onSend: (text: string) => void;
  onNewConversation: () => void;
  pending: boolean;
  error: string | null;
  costUsd: number;
}

function formatUSD(n: number) {
  return `$${n > 0 && n < 0.01 ? n.toFixed(4) : n.toFixed(2)}`;
}

/** The five shapes in a small cluster: the icon for "all five advisers". */
function FiveShapes({ small = false }: { small?: boolean }) {
  // Shape size and spacing in px; two rows (three shapes, then two).
  const s = small ? { shape: 12, step: 8, row: 8 } : { shape: 20, step: 13, row: 12 };
  return (
    <span
      aria-hidden
      className="relative flex shrink-0"
      style={{ width: s.step * 2 + s.shape, height: s.row + s.shape }}
    >
      {AGENTS.map((a, i) => (
        <AgentShape
          key={a.id}
          agent={a.id}
          className="absolute"
          style={{ width: s.shape, height: s.shape, left: (i % 3) * s.step, top: i < 3 ? 0 : s.row }}
        />
      ))}
    </span>
  );
}

/** The pill behind the selected adviser; glides between items on change. */
function SelectionPill({ name, color }: { name: string; color: string }) {
  return (
    <ViewTransition name={name} share="indicator" default="none">
      <span aria-hidden className="absolute inset-0 rounded-[inherit]" style={{ backgroundColor: color }} />
    </ViewTransition>
  );
}

export function AgentRoom({ athena }: { athena: Conversation | null }) {
  const [mode, setModeState] = useState<Mode>("chat");
  const [selected, setSelectedState] = useState<AgentId>("athena");
  // Wrapping changes in startTransition lets React animate them with view transitions.
  const setMode = (m: Mode) => startTransition(() => setModeState(m));
  const setSelected = (id: AgentId) => startTransition(() => setSelectedState(id));
  // Chats live here (not inside the chat view) so they survive switching screens.
  const [chats, setChats] = useState<Record<AgentId, ChatMessage[]>>(SAMPLE_CHATS);
  const [consultations, setConsultations] = useState<Consultation[]>([
    { id: "sample", ...SAMPLE_CONSULTATION },
  ]);
  const [activeConsultation, setActiveConsultationState] = useState("sample");
  const setActiveConsultation = (id: string) => startTransition(() => setActiveConsultationState(id));

  const startConsultation = (c: Omit<Consultation, "id" | "positions" | "synthesis">) => {
    const id = crypto.randomUUID();
    startTransition(() => {
      setConsultations((prev) => [{ ...c, id, positions: null, synthesis: null }, ...prev]);
      setActiveConsultationState(id);
      setModeState("consultation");
    });
  };

  const current = consultations.find((c) => c.id === activeConsultation) ?? consultations[0];

  /* ---- Athena: live, saved conversation ---- */
  const [live, setLive] = useState<LiveChat>({
    conversationId: athena?.id ?? null,
    messages: (athena?.messages ?? []).map((m) => ({
      id: m.id,
      from: m.role === "user" ? "user" : "athena",
      text: m.content,
      costUsd: m.cost_usd,
    })),
    costUsd: athena?.costUsd ?? 0,
    pending: false,
    error: null,
  });
  // A ref, so a message sent straight after a new conversation starts uses its id.
  const conversationRef = useRef(live.conversationId);

  const sendToAthena = async (text: string) => {
    const replyId = crypto.randomUUID();
    const updateReply = (change: (m: ChatEntry) => ChatEntry) =>
      setLive((s) => ({ ...s, messages: s.messages.map((m) => (m.id === replyId ? change(m) : m)) }));

    setLive((s) => ({
      ...s,
      pending: true,
      error: null,
      messages: [...s.messages, { id: crypto.randomUUID(), from: "user", text }, { id: replyId, from: "athena", text: "" }],
    }));

    try {
      const res = await fetch("/api/advisers/athena/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ conversationId: conversationRef.current, message: text }),
      });
      if (!res.ok || !res.body) {
        const body = (await res.json().catch(() => null)) as { error?: string } | null;
        throw new Error(body?.error ?? "Couldn't reach Athena. Is the app still running?");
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
            conversationRef.current = event.id;
            setLive((s) => ({ ...s, conversationId: event.id }));
          } else if (event.type === "text") {
            updateReply((m) => ({ ...m, text: m.text + event.text }));
          } else if (event.type === "done") {
            updateReply((m) => ({ ...m, costUsd: event.costUsd }));
            setLive((s) => ({ ...s, costUsd: s.costUsd + event.costUsd }));
          } else if (event.type === "error") {
            throw new Error(event.message);
          }
        }
      }
    } catch (err) {
      setLive((s) => ({
        ...s,
        error: err instanceof Error ? err.message : "Something went wrong.",
        // Drop the reply bubble if nothing arrived.
        messages: s.messages.filter((m) => m.id !== replyId || m.text),
      }));
    } finally {
      setLive((s) => ({ ...s, pending: false }));
    }
  };

  const newAthenaConversation = () => {
    conversationRef.current = null;
    setLive({ conversationId: null, messages: [], costUsd: 0, pending: false, error: null });
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[260px_1fr]">
      {/* Left: who you're talking to */}
      <nav aria-label="Advisers" className="flex gap-2 overflow-x-auto lg:flex-col lg:overflow-visible">
        <button
          onClick={() => setMode("consultation")}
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
              {consultations.map((c) => {
                const active = c.id === current.id;
                return (
                  <li key={c.id}>
                    <button
                      onClick={() => setActiveConsultation(c.id)}
                      tabIndex={mode === "consultation" ? 0 : -1}
                      className={cn(
                        "relative flex w-full items-start gap-2 rounded-2xl px-3 py-2 text-left text-[13px] leading-snug transition-colors",
                        active ? "font-medium" : "text-muted-foreground hover:bg-surface",
                      )}
                    >
                      {active && mode === "consultation" && (
                        <SelectionPill name="consultation-indicator" color="var(--surface)" />
                      )}
                      {c.origin && <AgentMark agent={c.origin.agent} size="sm" className="relative mt-px size-4" />}
                      <span className="relative line-clamp-2">{c.question}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>

        <div className="hidden h-2 lg:block" />

        {AGENTS.map((a) => {
          const active = mode === "chat" && selected === a.id;
          return (
            <button
              key={a.id}
              onClick={() => {
                setMode("chat");
                setSelected(a.id);
              }}
              aria-current={active ? "true" : undefined}
              className={cn(
                "group relative flex shrink-0 items-center gap-3 rounded-full py-2 pl-2 pr-5 text-left transition-colors",
                !active && "hover:bg-surface",
              )}
            >
              {active && <SelectionPill name="agent-indicator" color={agentTint(a.id, 18)} />}
              <AgentMark
                agent={a.id}
                className="relative transition-transform duration-500 ease-[var(--ease-emphasized)] group-hover:rotate-12"
              />
              <span className="relative">
                <span className="block text-sm font-semibold">{a.name}</span>
                <span className="block text-xs text-muted-foreground">{a.role}</span>
              </span>
            </button>
          );
        })}
      </nav>

      {/* Right: the conversation */}
      {/* Cross-fades whenever the adviser, view or consultation changes. */}
      <ViewTransition key={mode === "chat" ? selected : current.id} enter="swap" exit="swap" default="none">
        <div className="min-w-0">
          {mode === "chat" ? (
            <AgentChat
              agentId={selected}
              messages={selected === "athena" ? live.messages : chats[selected]}
              onMessages={(update) => setChats((prev) => ({ ...prev, [selected]: update(prev[selected]) }))}
              onEscalate={startConsultation}
              live={
                selected === "athena"
                  ? {
                      onSend: sendToAthena,
                      onNewConversation: newAthenaConversation,
                      pending: live.pending,
                      error: live.error,
                      costUsd: live.costUsd,
                    }
                  : undefined
              }
            />
          ) : (
            <ConsultationView consultation={current} />
          )}
        </div>
      </ViewTransition>
    </div>
  );
}

/* ---------- One-to-one chat ---------- */

/**
 * PROTOTYPE stand-in for the AI summary. In the live version a fast model
 * (e.g. Claude Haiku) writes this brief from the whole conversation.
 * The idea is presented neutrally so the other advisers judge it on its merits.
 */
function draftBrief(agentId: AgentId, messages: ChatMessage[]) {
  const agentMsgs = messages.filter((m) => m.from === agentId && !m.text.startsWith(PROTOTYPE_PREFIX));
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

function AgentChat({
  agentId,
  messages,
  onMessages,
  onEscalate,
  live,
}: {
  agentId: AgentId;
  messages: ChatEntry[];
  onMessages: (update: (prev: ChatMessage[]) => ChatMessage[]) => void;
  onEscalate: (c: { question: string; origin: { agent: AgentId; brief: string } }) => void;
  /** Present when this adviser is connected to Claude. */
  live?: LiveControls;
}) {
  const agent = getAgent(agentId);
  const [draft, setDraft] = useState("");
  const [escalation, setEscalation] = useState<{ question: string; brief: string } | null>(null);
  const canEscalate =
    !live?.pending && messages.some((m) => m.from === agentId && m.text && !m.text.startsWith(PROTOTYPE_PREFIX));

  const send = () => {
    const text = draft.trim();
    if (!text || live?.pending) return;
    if (live) {
      live.onSend(text);
      setDraft("");
      return;
    }
    onMessages((m) => [
      ...m,
      { id: crypto.randomUUID(), from: "user", text },
      {
        id: crypto.randomUUID(),
        from: agentId,
        text: `${PROTOTYPE_PREFIX} ${agent.name} isn't connected to the AI yet. Live responses arrive in milestone 3.`,
      },
    ]);
    setDraft("");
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
          {live && (
            <div className="mt-5 flex flex-wrap items-center gap-2">
              <Badge tone="raised">
                <span aria-hidden className="mr-1.5 size-1.5 rounded-full bg-positive" />
                Live
              </Badge>
              {live.costUsd > 0 && (
                <span className="text-xs text-muted-foreground">This conversation: {formatUSD(live.costUsd)}</span>
              )}
              {messages.length > 0 && (
                <button
                  onClick={live.onNewConversation}
                  disabled={live.pending}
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
        {live && messages.length === 0 && (
          <p className="animate-rise-in py-10 text-center text-[15px] text-muted-foreground">
            Ask {agent.name} anything about direction, positioning or priorities.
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
              style={{ "--i": i, animationDelay: i >= SAMPLE_COUNT ? "0ms" : undefined } as React.CSSProperties}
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
              style={{ "--i": i, animationDelay: i >= SAMPLE_COUNT ? "180ms" : undefined } as React.CSSProperties}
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
            The idea is presented neutrally, without naming {agent.name}, so the others judge it on its merits.
            Prototype: this summary is a template. In the live version, AI writes it from the whole conversation.
          </p>

          <div className="mt-5 flex flex-wrap gap-2">
            <Button
              disabled={!escalation.question.trim() || !escalation.brief.trim()}
              onClick={() =>
                onEscalate({
                  question: escalation.question.trim(),
                  origin: { agent: agentId, brief: escalation.brief.trim() },
                })
              }
            >
              Start consultation
            </Button>
            <Button variant="ghost" onClick={() => setEscalation(null)}>
              Cancel
            </Button>
          </div>
        </Card>
      ) : (
        <>
          {live?.error && (
            <p role="alert" className="animate-rise-in mb-3 rounded-[20px] bg-surface px-5 py-3 text-[14px]">
              <span className="font-semibold" style={{ color: "var(--agent-ares)" }}>
                Couldn&apos;t get a reply.
              </span>{" "}
              {live.error}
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
              disabled={!draft.trim() || live?.pending}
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

/* ---------- Collective consultation ---------- */

const STAGES = ["Framing", "Positions", "Cross-examination", "Synthesis", "Decision"];

function ConsultationView({ consultation: c }: { consultation: Consultation }) {
  const [decided, setDecided] = useState(false);
  const [briefOpen, setBriefOpen] = useState(true);
  const completed = decided ? 5 : c.synthesis ? 4 : 1;

  return (
    <div className="space-y-6">
      <div>
        {c.origin ? (
          <p className="flex items-center gap-2 text-sm text-muted-foreground">
            <AgentMark agent={c.origin.agent} size="sm" />
            Raised in your chat with {getAgent(c.origin.agent).name}
          </p>
        ) : (
          <p className="text-sm text-muted-foreground">Question to all five</p>
        )}
        <p className="mt-2 text-3xl font-normal leading-tight tracking-tight md:text-4xl">{c.question}</p>
        <ol className="mt-6 flex flex-wrap gap-2" aria-label="Consultation stages">
          {STAGES.map((s, i) => {
            const done = i < completed;
            return (
              <li
                key={s}
                className={cn(
                  "flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[13px]",
                  done ? "bg-foreground text-background" : "bg-surface text-subtle-foreground",
                )}
              >
                {done && <Check className="size-3.5" strokeWidth={3} />}
                {s}
              </li>
            );
          })}
        </ol>
      </div>

      {/* The brief that was sent, for escalated consultations */}
      {c.origin && (
        <Card className="p-6">
          <button
            onClick={() => setBriefOpen((o) => !o)}
            aria-expanded={briefOpen}
            className="flex w-full items-center justify-between text-left"
          >
            <span className="text-sm font-semibold">Summary sent to the advisers</span>
            <ChevronDown className={cn("size-4 text-muted-foreground transition-transform", briefOpen && "rotate-180")} />
          </button>
          <div className="collapsible" data-open={briefOpen}>
            <div>
              <p className="whitespace-pre-line pt-3 text-[14px] leading-relaxed text-muted-foreground">{c.origin.brief}</p>
            </div>
          </div>
        </Card>
      )}

      {c.positions ? (
        <Positions positions={c.positions} />
      ) : (
        <PendingPositions originAgent={c.origin?.agent} />
      )}

      {c.synthesis && (
        <Card className="animate-stagger p-7" style={{ "--i": 5 } as React.CSSProperties}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm font-semibold">Synthesis</p>
            <Badge tone="raised">{c.synthesis.confidence} confidence</Badge>
          </div>
          <p className="mt-3 text-2xl font-normal leading-snug tracking-tight">{c.synthesis.recommendation}</p>

          <div className="mt-7 grid gap-3 md:grid-cols-3">
            <SynthesisList title="Where they agree" items={c.synthesis.agreements} />
            <SynthesisList title="Unresolved disagreement" items={c.synthesis.disagreements} />
            <SynthesisList title="Verify before deciding" items={c.synthesis.verify} />
          </div>

          <div className="mt-7 flex flex-wrap items-center gap-3">
            {decided ? (
              <p className="animate-scale-in flex items-center gap-2 text-sm font-medium text-positive">
                <Check className="animate-pop size-4" /> Decision recorded in Knowledge (prototype)
              </p>
            ) : (
              <>
                <Button onClick={() => setDecided(true)}>Accept and record decision</Button>
                <Button variant="tonal">Ask a follow-up</Button>
              </>
            )}
          </div>
        </Card>
      )}
    </div>
  );
}

function Positions({ positions }: { positions: Position[] }) {
  return (
    <section>
      <p className="mb-4 text-[13px] text-muted-foreground">
        Each adviser answered without seeing the others. Challenges come from the cross-examination round.
      </p>
      <div className="grid gap-3 md:grid-cols-2">
        {positions.map((p, i) => {
          const a = getAgent(p.agent);
          return (
            <article
              key={p.agent}
              className="animate-stagger flex flex-col rounded-[28px] p-6"
              style={{ backgroundColor: agentTint(p.agent, 12), "--i": i } as React.CSSProperties}
            >
              <div className="flex items-center justify-between gap-3">
                <span className="flex items-center gap-3">
                  <AgentMark agent={p.agent} />
                  <span>
                    <span className="block text-sm font-semibold">{a.name}</span>
                    <span className="block text-xs text-muted-foreground">{a.role}</span>
                  </span>
                </span>
                <Badge tone="raised">{p.confidence}</Badge>
              </div>
              <p className="mt-5 text-xl font-medium leading-snug tracking-tight">{p.stance}</p>
              <p className="mt-2 text-[14px] leading-relaxed text-muted-foreground">{p.reasoning}</p>
              {p.challenge && (
                <div className="mt-5 flex gap-3 rounded-[20px] bg-surface-raised p-4">
                  <AgentMark agent="ares" size="sm" />
                  <div>
                    <p className="text-xs font-semibold">Ares challenges</p>
                    <p className="mt-0.5 text-[13px] leading-relaxed">{p.challenge}</p>
                  </div>
                </div>
              )}
            </article>
          );
        })}
      </div>
    </section>
  );
}

/** What a new consultation looks like before the advisers respond. */
function PendingPositions({ originAgent }: { originAgent?: AgentId }) {
  return (
    <section>
      <p className="mb-4 flex items-center gap-2 text-[13px] text-muted-foreground">
        <Sparkles className="size-4" />
        Prototype: the advisers aren&apos;t connected yet. Their independent positions will appear here (milestone 5).
      </p>
      <div className="grid gap-3 md:grid-cols-2">
        {AGENTS.map((a, i) => (
          <article
            key={a.id}
            className="animate-stagger rounded-[28px] p-6"
            style={{ backgroundColor: agentTint(a.id, 8), "--i": i } as React.CSSProperties}
          >
            <div className="flex items-center gap-3">
              <AgentMark agent={a.id} className="animate-pulse" />
              <span>
                <span className="block text-sm font-semibold">{a.name}</span>
                <span className="block text-xs text-muted-foreground">
                  {a.id === originAgent ? "Raised the idea · will defend it in cross-examination" : "Waiting to respond"}
                </span>
              </span>
            </div>
            <div className="mt-6 space-y-2" aria-hidden>
              <div className="h-3 w-4/5 rounded-full bg-surface-raised" />
              <div className="h-3 w-3/5 rounded-full bg-surface-raised" />
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

function SynthesisList({ title, items }: { title: string; items: string[] }) {
  return (
    <div className="rounded-[20px] bg-surface-raised p-5">
      <p className="text-xs font-semibold text-muted-foreground">{title}</p>
      <ul className="mt-2 space-y-1.5">
        {items.map((item) => (
          <li key={item} className="text-[14px] leading-snug">
            {item}
          </li>
        ))}
      </ul>
    </div>
  );
}
