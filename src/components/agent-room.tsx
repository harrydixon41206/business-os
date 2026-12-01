"use client";

import { useState } from "react";
import { ArrowUp, Check, Users } from "lucide-react";
import { AGENTS, getAgent, type AgentId } from "@/lib/agents";
import { SAMPLE_CHATS, SAMPLE_CONSULTATION, type ChatMessage } from "@/lib/sample-data";
import { AgentMark } from "./agent-mark";
import { Badge, Button, Card } from "./ui";
import { cn } from "@/lib/utils";

type Mode = "chat" | "consultation";

export function AgentRoom() {
  const [mode, setMode] = useState<Mode>("chat");
  const [selected, setSelected] = useState<AgentId>("athena");

  return (
    <div className="grid gap-6 lg:grid-cols-[260px_1fr]">
      {/* Left: who you're talking to */}
      <div className="space-y-1">
        <button
          onClick={() => setMode("consultation")}
          className={cn(
            "mb-3 flex w-full items-center gap-3 rounded-xl border px-3 py-3 text-left transition-colors",
            mode === "consultation"
              ? "border-border-strong bg-surface"
              : "border-border hover:bg-surface-muted",
          )}
        >
          <span className="inline-flex size-8 items-center justify-center rounded-full bg-foreground text-background">
            <Users className="size-4" />
          </span>
          <span>
            <span className="block text-sm font-medium">Consult all five</span>
            <span className="block text-xs text-muted-foreground">Positions, debate, synthesis</span>
          </span>
        </button>

        <p className="px-3 pb-1 pt-2 text-xs font-medium uppercase tracking-[0.14em] text-subtle-foreground">
          Advisers
        </p>
        {AGENTS.map((a) => {
          const active = mode === "chat" && selected === a.id;
          return (
            <button
              key={a.id}
              onClick={() => {
                setMode("chat");
                setSelected(a.id);
              }}
              className={cn(
                "flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left transition-colors",
                active ? "bg-surface-muted" : "hover:bg-surface-muted/60",
              )}
            >
              <AgentMark agent={a.id} />
              <span>
                <span className="block text-sm font-medium tracking-wide">{a.name.toUpperCase()}</span>
                <span className="block text-xs text-muted-foreground">{a.role}</span>
              </span>
            </button>
          );
        })}
      </div>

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
    <Card className="flex min-h-[560px] flex-col">
      <div className="flex items-center gap-4 border-b border-border px-6 py-5">
        <AgentMark agent={agentId} size="lg" />
        <div className="min-w-0">
          <p className="font-serif text-xl tracking-tight">{agent.name}</p>
          <p className="text-[13px] text-muted-foreground">
            {agent.role} · {agent.summary}
          </p>
        </div>
      </div>

      <div className="flex-1 space-y-6 px-6 py-6">
        {messages.map((m) =>
          m.from === "user" ? (
            <div key={m.id} className="flex justify-end">
              <p className="max-w-[80%] rounded-2xl rounded-br-md bg-surface-muted px-4 py-2.5 text-[15px]">
                {m.text}
              </p>
            </div>
          ) : (
            <div key={m.id} className="flex gap-3">
              <AgentMark agent={m.from} size="sm" className="mt-1" />
              <p className="max-w-[85%] text-[15px] leading-relaxed">{m.text}</p>
            </div>
          ),
        )}
      </div>

      <form
        className="border-t border-border p-4"
        onSubmit={(e) => {
          e.preventDefault();
          send();
        }}
      >
        <div className="flex items-end gap-2 rounded-xl border border-border bg-background px-3 py-2 focus-within:border-border-strong">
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
            placeholder={`Ask ${agent.name}…`}
            className="max-h-40 min-h-9 flex-1 resize-none bg-transparent py-1.5 text-[15px] outline-none placeholder:text-subtle-foreground"
          />
          <Button type="submit" className="size-9 px-0" aria-label="Send" disabled={!draft.trim()}>
            <ArrowUp className="size-4" />
          </Button>
        </div>
      </form>
    </Card>
  );
}

/* ---------- Collective consultation ---------- */

const STAGES = ["Framing", "Independent positions", "Cross-examination", "Synthesis", "Decision"];

function Consultation() {
  const c = SAMPLE_CONSULTATION;
  const [decided, setDecided] = useState(false);
  const currentStage = decided ? 5 : 4;

  return (
    <div className="space-y-6">
      <Card className="px-6 py-5">
        <p className="text-xs font-medium uppercase tracking-[0.14em] text-subtle-foreground">Question</p>
        <p className="mt-2 font-serif text-2xl tracking-tight">{c.question}</p>

        <ol className="mt-5 flex flex-wrap gap-x-5 gap-y-2">
          {STAGES.map((s, i) => (
            <li key={s} className="flex items-center gap-2 text-[13px]">
              <span
                className={cn(
                  "inline-flex size-5 items-center justify-center rounded-full text-[11px]",
                  i < currentStage ? "bg-foreground text-background" : "border border-border-strong text-subtle-foreground",
                )}
              >
                {i < currentStage ? <Check className="size-3" strokeWidth={3} /> : i + 1}
              </span>
              <span className={i < currentStage ? "text-foreground" : "text-subtle-foreground"}>{s}</span>
            </li>
          ))}
        </ol>
      </Card>

      {/* Positions */}
      <section>
        <h2 className="mb-3 text-sm font-medium">Independent positions</h2>
        <p className="-mt-2 mb-4 text-[13px] text-muted-foreground">
          Each adviser answered without seeing the others. Challenges come from the cross-examination round.
        </p>
        <div className="grid gap-4 md:grid-cols-2">
          {c.positions.map((p) => {
            const a = getAgent(p.agent);
            return (
              <Card key={p.agent} className="flex flex-col px-5 py-5">
                <div className="flex items-center justify-between gap-3">
                  <span className="flex items-center gap-2.5">
                    <AgentMark agent={p.agent} size="sm" />
                    <span className="text-[13px] font-medium tracking-wide">{a.name.toUpperCase()}</span>
                  </span>
                  <Badge>{p.confidence} confidence</Badge>
                </div>
                <p className="mt-4 font-serif text-lg leading-snug tracking-tight">{p.stance}</p>
                <p className="mt-2 text-[14px] leading-relaxed text-muted-foreground">{p.reasoning}</p>
                {p.challenge && (
                  <div className="mt-4 border-l-2 pl-3" style={{ borderColor: "var(--agent-ares)" }}>
                    <p className="text-xs font-medium" style={{ color: "var(--agent-ares)" }}>
                      Ares challenges
                    </p>
                    <p className="mt-0.5 text-[13px] leading-relaxed">{p.challenge}</p>
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      </section>

      {/* Synthesis */}
      <Card className="px-6 py-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-sm font-medium">Synthesis</h2>
          <Badge tone="accent">{c.synthesis.confidence} confidence</Badge>
        </div>
        <p className="mt-3 font-serif text-xl leading-snug tracking-tight">{c.synthesis.recommendation}</p>

        <div className="mt-6 grid gap-6 md:grid-cols-3">
          <SynthesisList title="Where they agree" items={c.synthesis.agreements} />
          <SynthesisList title="Unresolved disagreement" items={c.synthesis.disagreements} />
          <SynthesisList title="Verify before deciding" items={c.synthesis.verify} />
        </div>

        <div className="mt-8 flex flex-wrap items-center gap-3 border-t border-border pt-5">
          {decided ? (
            <p className="flex items-center gap-2 text-sm text-positive">
              <Check className="size-4" /> Decision recorded in Knowledge (prototype)
            </p>
          ) : (
            <>
              <Button onClick={() => setDecided(true)}>Accept and record decision</Button>
              <Button variant="secondary">Ask a follow-up</Button>
            </>
          )}
        </div>
      </Card>
    </div>
  );
}

function SynthesisList({ title, items }: { title: string; items: string[] }) {
  return (
    <div>
      <p className="text-xs font-medium uppercase tracking-[0.12em] text-subtle-foreground">{title}</p>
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
