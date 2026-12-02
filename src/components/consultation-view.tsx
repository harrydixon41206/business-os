"use client";

/**
 * Collective consultations: asking a new question, and following one through
 * its five stages (framing, positions, cross-examination, synthesis, decision).
 */
import { useState, useTransition } from "react";
import { Check, ChevronDown } from "lucide-react";
import { recordDecision } from "@/lib/actions";
import { AGENTS, agentTint, getAgent } from "@/lib/agents";
import {
  isFailed,
  type Challenge,
  type ConsultationRecord,
  type Position,
  type Rebuttal,
} from "@/lib/consultation-types";
import { cn } from "@/lib/utils";
import { AgentMark, FiveShapes } from "./agent-mark";
import { Badge, Button, Card } from "./ui";

export function formatUSD(n: number) {
  return `$${n > 0 && n < 0.01 ? n.toFixed(4) : n.toFixed(2)}`;
}

const capitalise = (s: string) => s[0].toUpperCase() + s.slice(1);

/* ---------- Asking a new question ---------- */

export function NewConsultation({
  onStart,
}: {
  onStart: (question: string, brief: string) => Promise<string | null>;
}) {
  const [question, setQuestion] = useState("");
  const [brief, setBrief] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const start = async () => {
    setBusy(true);
    setError(null);
    const problem = await onStart(question.trim(), brief.trim());
    if (problem) {
      setError(problem);
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <FiveShapes />
        <div>
          <p className="text-3xl font-normal tracking-tight">Ask all five advisers</p>
          <p className="mt-1 text-[15px] text-muted-foreground">
            Each answers on their own first, then Ares cross-examines, and a neutral chair sums up. You decide.
          </p>
        </div>
      </div>

      <Card className="p-6">
        <label className="block text-xs font-semibold text-muted-foreground" htmlFor="new-question">
          Question
        </label>
        <textarea
          id="new-question"
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          rows={3}
          placeholder="e.g. Should the Career Platform launch with a free tier?"
          className="mt-1.5 w-full resize-y rounded-[16px] bg-surface-raised px-4 py-3 text-[15px] leading-relaxed outline-none placeholder:text-subtle-foreground focus:ring-2 focus:ring-border"
        />

        <label className="mt-4 block text-xs font-semibold text-muted-foreground" htmlFor="new-brief">
          Background (optional)
        </label>
        <textarea
          id="new-brief"
          value={brief}
          onChange={(e) => setBrief(e.target.value)}
          rows={4}
          placeholder="Anything the advisers should know that isn't in your project file."
          className="mt-1.5 w-full resize-y rounded-[16px] bg-surface-raised px-4 py-3 text-[14px] leading-relaxed outline-none placeholder:text-subtle-foreground focus:ring-2 focus:ring-border"
        />

        {error && (
          <p role="alert" className="mt-4 text-[14px]">
            <span className="font-semibold" style={{ color: "var(--agent-ares)" }}>
              Couldn&apos;t start.
            </span>{" "}
            {error}
          </p>
        )}

        <div className="mt-5 flex flex-wrap items-center gap-4">
          <Button disabled={!question.trim() || busy} onClick={start}>
            {busy ? "Starting…" : "Start consultation"}
          </Button>
          <p className="text-xs text-subtle-foreground">
            Takes two or three minutes and costs roughly 30–50¢. It keeps running if you leave this page.
          </p>
        </div>
      </Card>
    </div>
  );
}

/* ---------- Following a consultation ---------- */

const STAGES = ["Framing", "Positions", "Cross-examination", "Synthesis", "Decision"];

function stagesDone(c: ConsultationRecord) {
  if (c.decision_id) return 5;
  if (c.synthesis) return 4;
  if (c.stage === "synthesis") return 3;
  if (c.stage === "cross-examination") return 2;
  return 1;
}

function statusLine(c: ConsultationRecord) {
  if (c.status !== "running") return null;
  if (c.stage === "positions") return `${c.positions.length} of 5 advisers have given their position`;
  if (c.stage === "cross-examination") {
    return c.challenges.length === 0
      ? "Ares is cross-examining the positions"
      : `The advisers are responding to Ares (${c.responses.length} of ${c.challenges.length})`;
  }
  return "The chair is writing the synthesis";
}

export function ConsultationView({
  consultation: c,
  onDecided,
}: {
  consultation: ConsultationRecord;
  onDecided: (decisionId: string) => void;
}) {
  const [briefOpen, setBriefOpen] = useState(false);
  const done = stagesDone(c);
  const running = c.status === "running";
  const status = statusLine(c);

  return (
    <div className="space-y-6">
      <div>
        {c.origin_agent ? (
          <p className="flex items-center gap-2 text-sm text-muted-foreground">
            <AgentMark agent={c.origin_agent} size="sm" />
            Raised in your chat with {getAgent(c.origin_agent).name}
          </p>
        ) : (
          <p className="text-sm text-muted-foreground">Question to all five</p>
        )}
        <p className="mt-2 whitespace-pre-wrap text-3xl font-normal leading-tight tracking-tight md:text-4xl">
          {c.question}
        </p>
        <ol className="mt-6 flex flex-wrap gap-2" aria-label="Consultation stages">
          {STAGES.map((s, i) => {
            const complete = i < done;
            const active = running && i === done;
            return (
              <li
                key={s}
                aria-current={active ? "step" : undefined}
                className={cn(
                  "flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[13px] transition-colors duration-300",
                  complete ? "bg-foreground text-background" : "bg-surface text-subtle-foreground",
                  active && "animate-pulse text-foreground",
                )}
              >
                {complete && <Check className="size-3.5" strokeWidth={3} />}
                {s}
              </li>
            );
          })}
        </ol>
        {status && (
          <p className="mt-4 flex items-center gap-2 text-[13px] text-muted-foreground" aria-live="polite">
            <span className="size-1.5 animate-pulse rounded-full bg-current" aria-hidden />
            {status}
          </p>
        )}
      </div>

      {/* Stage 1: framing */}
      <Card className="p-6">
        <p className="text-sm font-semibold">What the advisers were given</p>
        <p className="mt-1 text-[14px] text-muted-foreground">{c.context_summary ?? "Your project file and live data."}</p>
        {c.brief && (
          <>
            <button
              onClick={() => setBriefOpen((o) => !o)}
              aria-expanded={briefOpen}
              className="mt-4 flex w-full items-center justify-between text-left text-sm font-medium"
            >
              {c.origin_agent ? "Summary sent to the advisers" : "Background you provided"}
              <ChevronDown className={cn("size-4 text-muted-foreground transition-transform", briefOpen && "rotate-180")} />
            </button>
            <div className="collapsible" data-open={briefOpen}>
              <div>
                <p className="whitespace-pre-line pt-3 text-[14px] leading-relaxed text-muted-foreground">{c.brief}</p>
              </div>
            </div>
          </>
        )}
      </Card>

      {c.status === "failed" && (
        <Card className="p-6" role="alert">
          <p className="text-sm font-semibold" style={{ color: "var(--agent-ares)" }}>
            The consultation stopped
          </p>
          <p className="mt-1 text-[14px] text-muted-foreground">{c.error}</p>
        </Card>
      )}

      {/* Stages 2 and 3: positions, with Ares's challenges and the responses */}
      <section>
        <p className="mb-4 text-[13px] text-muted-foreground">
          Each adviser answered without seeing the others. Ares then challenged each position, and the adviser
          conceded, defended or revised.
        </p>
        <div className="grid gap-3 md:grid-cols-2">
          {AGENTS.map((a, i) => {
            const entry = c.positions.find((p) => p.agent === a.id);
            if (!entry) {
              return running ? <PendingPosition key={a.id} agent={a.id} index={i} origin={c.origin_agent} /> : null;
            }
            if (isFailed(entry)) {
              return (
                <article key={a.id} className="rounded-[28px] bg-surface p-6">
                  <AdviserHeading agent={a.id} />
                  <p className="mt-4 text-[14px] text-muted-foreground">Couldn&apos;t answer: {entry.error}</p>
                </article>
              );
            }
            return (
              <PositionCard
                key={a.id}
                position={entry}
                index={i}
                challenge={c.challenges.find((x) => x.agent === a.id)}
                rebuttal={c.responses.find((x) => x.agent === a.id)}
              />
            );
          })}
        </div>
      </section>

      {/* Stage 4: synthesis */}
      {c.synthesis ? (
        <Card className="animate-rise-in p-7">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm font-semibold">Synthesis by the neutral chair</p>
            <Badge tone="raised">{capitalise(c.synthesis.confidence)} confidence</Badge>
          </div>
          <p className="mt-3 text-2xl font-normal leading-snug tracking-tight">{c.synthesis.recommendation}</p>

          <div className="mt-7 grid gap-3 md:grid-cols-3">
            <SynthesisList title="Where they agree" items={c.synthesis.agreements} />
            <SynthesisList title="Unresolved disagreement" items={c.synthesis.disagreements} />
            <SynthesisList title="Check before deciding" items={c.synthesis.verify} />
          </div>

          {/* Stage 5: the founder's decision */}
          <DecisionBox consultation={c} onDecided={onDecided} />
        </Card>
      ) : (
        running &&
        c.stage === "synthesis" && (
          <Card className="p-7" aria-hidden>
            <p className="text-sm font-semibold text-muted-foreground">Synthesis by the neutral chair</p>
            <div className="mt-4 space-y-2">
              <div className="h-4 w-4/5 animate-pulse rounded-full bg-surface-strong" />
              <div className="h-4 w-3/5 animate-pulse rounded-full bg-surface-strong" />
            </div>
          </Card>
        )
      )}

      {c.cost_usd > 0 && (
        <p className="text-xs text-subtle-foreground">
          {running ? "Cost so far" : "This consultation cost"} {formatUSD(c.cost_usd)}
        </p>
      )}
    </div>
  );
}

function AdviserHeading({ agent }: { agent: Position["agent"] }) {
  const a = getAgent(agent);
  return (
    <span className="flex items-center gap-3">
      <AgentMark agent={agent} />
      <span>
        <span className="block text-sm font-semibold">{a.name}</span>
        <span className="block text-xs text-muted-foreground">{a.role}</span>
      </span>
    </span>
  );
}

const VERDICT_LABEL = { concede: "Conceded", defend: "Defended", revise: "Revised" } as const;

function PositionCard({
  position: p,
  index,
  challenge,
  rebuttal,
}: {
  position: Position;
  index: number;
  challenge?: Challenge;
  rebuttal?: Rebuttal;
}) {
  return (
    <article
      className="animate-stagger flex flex-col rounded-[28px] p-6"
      style={{ backgroundColor: agentTint(p.agent, 12), "--i": index } as React.CSSProperties}
    >
      <div className="flex items-center justify-between gap-3">
        <AdviserHeading agent={p.agent} />
        <Badge tone="raised">{capitalise(p.confidence)}</Badge>
      </div>
      <p className="mt-5 text-xl font-medium leading-snug tracking-tight">{p.recommendation}</p>
      <p className="mt-2 text-[14px] leading-relaxed text-muted-foreground">{p.reasoning}</p>

      <div className="mt-4 grid gap-3 text-[13px] sm:grid-cols-2">
        <MiniList title="Assumes" items={p.assumptions} />
        <MiniList title="Risks" items={p.risks} />
      </div>

      {challenge && (
        <div className="animate-rise-in mt-5 rounded-[20px] bg-surface-raised p-4">
          <div className="flex gap-3">
            <AgentMark agent="ares" size="sm" />
            <div>
              <p className="text-xs font-semibold">Ares challenges · {challenge.severity}</p>
              <p className="mt-0.5 text-[13px] leading-relaxed">{challenge.objection}</p>
            </div>
          </div>
          {rebuttal && (
            <div className="animate-rise-in mt-3 border-t border-border pt-3">
              <p className="text-xs font-semibold">
                {VERDICT_LABEL[rebuttal.verdict]} · {getAgent(p.agent).name}
              </p>
              <p className="mt-0.5 text-[13px] leading-relaxed text-muted-foreground">{rebuttal.reason}</p>
              {rebuttal.revised_recommendation && (
                <p className="mt-2 text-[13px] leading-relaxed">
                  <span className="font-semibold">Now recommends:</span> {rebuttal.revised_recommendation}
                </p>
              )}
            </div>
          )}
        </div>
      )}
    </article>
  );
}

function MiniList({ title, items }: { title: string; items: string[] }) {
  if (items.length === 0) return null;
  return (
    <div>
      <p className="font-semibold text-muted-foreground">{title}</p>
      <ul className="mt-1 space-y-1">
        {items.map((item) => (
          <li key={item} className="leading-snug">
            {item}
          </li>
        ))}
      </ul>
    </div>
  );
}

function PendingPosition({ agent, index, origin }: { agent: Position["agent"]; index: number; origin: string | null }) {
  return (
    <article
      className="animate-stagger rounded-[28px] p-6"
      style={{ backgroundColor: agentTint(agent, 8), "--i": index } as React.CSSProperties}
    >
      <div className="flex items-center gap-3">
        <AgentMark agent={agent} className="animate-pulse" />
        <span>
          <span className="block text-sm font-semibold">{getAgent(agent).name}</span>
          <span className="block text-xs text-muted-foreground">
            {agent === origin ? "Raised the idea · will defend it in cross-examination" : "Thinking independently…"}
          </span>
        </span>
      </div>
      <div className="mt-6 space-y-2" aria-hidden>
        <div className="h-3 w-4/5 rounded-full bg-surface-raised" />
        <div className="h-3 w-3/5 rounded-full bg-surface-raised" />
      </div>
    </article>
  );
}

function SynthesisList({ title, items }: { title: string; items: string[] }) {
  return (
    <div className="rounded-[20px] bg-surface-raised p-5">
      <p className="text-xs font-semibold text-muted-foreground">{title}</p>
      {items.length === 0 ? (
        <p className="mt-2 text-[14px] text-subtle-foreground">None</p>
      ) : (
        <ul className="mt-2 space-y-1.5">
          {items.map((item) => (
            <li key={item} className="text-[14px] leading-snug">
              {item}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function DecisionBox({
  consultation: c,
  onDecided,
}: {
  consultation: ConsultationRecord;
  onDecided: (decisionId: string) => void;
}) {
  const [text, setText] = useState(c.synthesis?.recommendation ?? "");
  const [error, setError] = useState<string | null>(null);
  const [saving, startSaving] = useTransition();

  if (c.decision_id) {
    return (
      <p className="animate-scale-in mt-7 flex items-center gap-2 text-sm font-medium text-positive">
        <Check className="animate-pop size-4" /> Decision recorded in your decision log (see Knowledge)
      </p>
    );
  }

  const save = () =>
    startSaving(async () => {
      try {
        onDecided(await recordDecision(c.id, text));
      } catch (err) {
        setError(err instanceof Error ? err.message : "Couldn't save the decision.");
      }
    });

  return (
    <div className="mt-7 border-t border-border pt-6">
      <label htmlFor={`decision-${c.id}`} className="text-sm font-semibold">
        Your decision
      </label>
      <p className="mt-0.5 text-[13px] text-muted-foreground">
        Start from the chair&apos;s recommendation or write your own. It&apos;s saved to the decision log, which every
        adviser reads.
      </p>
      <textarea
        id={`decision-${c.id}`}
        value={text}
        onChange={(e) => setText(e.target.value)}
        rows={3}
        className="mt-3 w-full resize-y rounded-[16px] bg-surface-raised px-4 py-3 text-[15px] leading-relaxed outline-none focus:ring-2 focus:ring-border"
      />
      {error && (
        <p role="alert" className="mt-2 text-[13px]" style={{ color: "var(--agent-ares)" }}>
          {error}
        </p>
      )}
      <div className="mt-3">
        <Button disabled={!text.trim() || saving} onClick={save}>
          {saving ? "Saving…" : "Record decision"}
        </Button>
      </div>
    </div>
  );
}
