"use client";

import { useState } from "react";
import { ArrowUp, Check } from "lucide-react";
import { AGENTS, agentTint, getAgent, type AgentId } from "@/lib/agents";
import { SAMPLE_CHATS, SAMPLE_CONSULTATION, type ChatMessage } from "@/lib/sample-data";
import { AgentMark, AgentShape } from "./agent-mark";
import { Badge, Button, Card } from "./ui";
import { cn } from "@/lib/utils";

type Mode = "chat" | "consultation";

export function AgentRoom() {
  const [mode, setMode] = useState<Mode>("chat");
  const [selected, setSelected] = useState<AgentId>("athena");

  return (
    <div className="grid gap-6 lg:grid-cols-[260px_1fr]">
      {/* Left: who you're talking to */}
      <nav aria-label="Advisers" className="flex gap-2 overflow-x-auto lg:flex-col lg:overflow-visible">
        <button
          onClick={() => setMode("consultation")}
          className={cn(
            "flex shrink-0 items-center gap-3 rounded-[24px] px-4 py-4 text-left transition-colors lg:mb-4",
            mode === "consultation" ? "bg-foreground text-background" : "bg-surface hover:bg-surface-strong",
          )}
        >
          <span className="relative flex h-8 w-12 shrink-0">
            {AGENTS.map((a, i) => (
              <AgentShape key={a.id} agent={a.id} className="absolute size-5" style={{ left: (i % 3) * 13, top: i < 3 ? 0 : 12 }} />
            ))}
          </span>
          <span>
            <span className="block text-sm font-semibold">Consult all five</span>
            <span className={cn("block text-xs", mode === "consultation" ? "text-background/70" : "text-muted-foreground")}>
              Positions, debate, synthesis
            </span>
          </span>
        </button>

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
                "flex shrink-0 items-center gap-3 rounded-full py-2 pl-2 pr-5 text-left transition-colors",
                !active && "hover:bg-surface",
              )}
              style={active ? { backgroundColor: agentTint(a.id, 18) } : undefined}
            >
              <AgentMark agent={a.id} />
              <span>
                <span className="block text-sm font-semibold">{a.name}</span>
                <span className="block text-xs text-muted-foreground">{a.role}</span>
              </span>
            </button>
          );
        })}
      </nav>

      {/* Right: the conversation */}
      {mode === "chat" ? <AgentChat key={selected} agentId={selected} /> : <Consultation />}
    </div>
  );
}

/* ---------- One-to-one chat ---------- */

function AgentChat({ agentId }: { agentId: AgentId }) {
  const agent = getAgent(agentId);
  const [messages, setMessages] = useState<ChatMessage[]>(SAMPLE_CHATS[agentId]);
  const [draft, setDraft] = useState("");

  const send = () => {
    const text = draft.trim();
    if (!text) return;
    setMessages((m) => [
      ...m,
      { id: crypto.randomUUID(), from: "user", text },
      {
        id: crypto.randomUUID(),
        from: agentId,
        text: `(Prototype) ${agent.name} isn't connected to the AI yet. Live responses arrive in milestone 3.`,
      },
    ]);
    setDraft("");
  };

  return (
    <div className="flex min-h-[600px] flex-col">
      {/* Header: a large tinted panel with the agent's shape */}
      <div
        className="relative overflow-hidden rounded-[32px] px-7 py-7"
        style={{ backgroundColor: agentTint(agentId, 16) }}
      >
        <AgentShape agent={agentId} className="absolute -right-8 -top-10 size-44 opacity-90" />
        <div className="relative max-w-[75%]">
          <p className="text-sm font-medium text-muted-foreground">{agent.role}</p>
          <p className="mt-1 text-4xl font-normal tracking-tight">{agent.name}</p>
          <p className="mt-3 text-[15px] text-muted-foreground">{agent.summary}</p>
        </div>
      </div>

      <div className="flex-1 space-y-5 px-1 py-8">
        {messages.map((m) =>
          m.from === "user" ? (
            <div key={m.id} className="flex justify-end">
              <p className="max-w-[80%] rounded-[24px] rounded-br-lg bg-surface px-5 py-3 text-[15px]">{m.text}</p>
            </div>
          ) : (
            <div key={m.id} className="flex items-end gap-3">
              <AgentMark agent={m.from} size="sm" className="mb-1" />
              <p
                className="max-w-[85%] rounded-[24px] rounded-bl-lg px-5 py-3 text-[15px] leading-relaxed"
                style={{ backgroundColor: agentTint(m.from, 12) }}
              >
                {m.text}
              </p>
            </div>
          ),
        )}
      </div>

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
          disabled={!draft.trim()}
          className="inline-flex size-10 shrink-0 items-center justify-center rounded-full transition-transform active:scale-90 disabled:opacity-40"
          style={{ backgroundColor: agent.colorVar, color: agent.onColorVar }}
        >
          <ArrowUp className="size-5" />
        </button>
      </form>
    </div>
  );
}

/* ---------- Collective consultation ---------- */

const STAGES = ["Framing", "Positions", "Cross-examination", "Synthesis", "Decision"];

function Consultation() {
  const c = SAMPLE_CONSULTATION;
  const [decided, setDecided] = useState(false);
  const completed = decided ? 5 : 4;

  return (
    <div className="space-y-6">
      <div>
        <p className="text-sm text-muted-foreground">Question to all five</p>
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

      {/* Positions */}
      <section>
        <p className="mb-4 text-[13px] text-muted-foreground">
          Each adviser answered without seeing the others. Challenges come from the cross-examination round.
        </p>
        <div className="grid gap-3 md:grid-cols-2">
          {c.positions.map((p) => {
            const a = getAgent(p.agent);
            return (
              <article
                key={p.agent}
                className="flex flex-col rounded-[28px] p-6"
                style={{ backgroundColor: agentTint(p.agent, 12) }}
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

      {/* Synthesis */}
      <Card className="p-7">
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
            <p className="flex items-center gap-2 text-sm font-medium text-positive">
              <Check className="size-4" /> Decision recorded in Knowledge (prototype)
            </p>
          ) : (
            <>
              <Button onClick={() => setDecided(true)}>Accept and record decision</Button>
              <Button variant="tonal">Ask a follow-up</Button>
            </>
          )}
        </div>
      </Card>
    </div>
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
