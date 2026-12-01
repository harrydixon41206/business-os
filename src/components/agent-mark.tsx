import { getAgent, type AgentId } from "@/lib/agents";
import { cn } from "@/lib/utils";

const SIZES = {
  sm: "size-6 text-[9px]",
  md: "size-8 text-[11px]",
  lg: "size-11 text-sm",
} as const;

/** An agent's monogram: a ring and Greek letters in the agent's identity colour. */
export function AgentMark({
  agent,
  size = "md",
  className,
}: {
  agent: AgentId;
  size?: keyof typeof SIZES;
  className?: string;
}) {
  const a = getAgent(agent);
  return (
    <span
      aria-hidden
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-full font-serif font-medium tracking-wide",
        SIZES[size],
        className,
      )}
      style={{
        color: a.colorVar,
        backgroundColor: `color-mix(in oklab, ${a.colorVar} 10%, transparent)`,
        boxShadow: `inset 0 0 0 1px color-mix(in oklab, ${a.colorVar} 35%, transparent)`,
      }}
    >
      {a.monogram}
    </span>
  );
}

/** Monogram plus name, for inline attribution. */
export function AgentLabel({ agent, showRole = false }: { agent: AgentId; showRole?: boolean }) {
  const a = getAgent(agent);
  return (
    <span className="inline-flex items-center gap-2">
      <AgentMark agent={agent} size="sm" />
      <span className="text-[13px] font-medium text-foreground">{a.name}</span>
      {showRole && <span className="text-[13px] text-muted-foreground">{a.role}</span>}
    </span>
  );
}
