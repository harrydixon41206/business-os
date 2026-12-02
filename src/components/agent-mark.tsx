import { AGENTS, getAgent, type AgentId, type AgentShapeKind } from "@/lib/agents";
import { cn } from "@/lib/utils";

/**
 * Abstract shapes in the spirit of Material You. Each is drawn as a polar curve
 * r(θ) on a 100×100 canvas, so the shapes are crisp at any size.
 */
function polarPath(radius: (theta: number) => number) {
  const steps = 180;
  let d = "";
  for (let i = 0; i <= steps; i++) {
    const t = (i / steps) * Math.PI * 2;
    const r = radius(t);
    const x = (50 + r * Math.cos(t)).toFixed(2);
    const y = (50 + r * Math.sin(t)).toFixed(2);
    d += `${i === 0 ? "M" : "L"}${x} ${y}`;
  }
  return `${d}Z`;
}

const lobes = (n: number, depth: number, size: number, rotate = 0) =>
  polarPath((t) => size * (1 + depth * Math.cos(n * (t + rotate))));

const SHAPES: Record<AgentShapeKind, string> = {
  clover: lobes(4, 0.2, 40),
  squircle: polarPath((t) => 44 * Math.pow(Math.abs(Math.cos(t)) ** 4 + Math.abs(Math.sin(t)) ** 4, -0.25)),
  coin: polarPath(() => 46),
  sun: lobes(12, 0.06, 45),
  triad: lobes(3, 0.12, 44, Math.PI / 2),
};

export function AgentShape({
  agent,
  className,
  style,
}: {
  agent: AgentId;
  className?: string;
  style?: React.CSSProperties;
}) {
  const a = getAgent(agent);
  return (
    <svg viewBox="0 0 100 100" aria-hidden className={className} style={style}>
      <path d={SHAPES[a.shape]} fill={a.colorVar} />
    </svg>
  );
}

const SIZES = {
  sm: { box: "size-6", text: "" },
  md: { box: "size-9", text: "text-[11px]" },
  lg: { box: "size-14", text: "text-base" },
  xl: { box: "size-20", text: "text-xl" },
} as const;

/** The agent's mark: its shape in its colour, with the Greek monogram at larger sizes. */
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
  const s = SIZES[size];
  return (
    <span aria-hidden className={cn("relative inline-flex shrink-0 items-center justify-center", s.box, className)}>
      <AgentShape agent={agent} className="absolute inset-0 size-full" />
      {size !== "sm" && (
        <span className={cn("relative font-semibold tracking-wide", s.text)} style={{ color: a.onColorVar }}>
          {a.monogram}
        </span>
      )}
    </span>
  );
}

/** Mark plus name, for inline attribution. */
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

/** The five shapes in a small cluster: the icon for "all five advisers". */
export function FiveShapes({ small = false }: { small?: boolean }) {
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
