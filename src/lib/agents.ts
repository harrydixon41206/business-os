/**
 * The five advisers. These definitions are shared by the whole UI, and will
 * later be extended with each agent's system prompt, tools and context rules.
 */

export type AgentId = "athena" | "hephaestus" | "hermes" | "apollo" | "ares";

/** Each agent has its own abstract shape, so identity never relies on colour alone. */
export type AgentShapeKind = "clover" | "squircle" | "coin" | "sun" | "triad";

export interface Agent {
  id: AgentId;
  name: string;
  role: string;
  /** Two-letter Greek monogram (single letters would clash: three names start with Α). */
  monogram: string;
  shape: AgentShapeKind;
  /** CSS variable holding the agent's identity colour. */
  colorVar: string;
  /** CSS variable for text/icons placed on a solid fill of the identity colour. */
  onColorVar: string;
  summary: string;
  focus: string[];
  style: string;
}

export const AGENTS: Agent[] = [
  {
    id: "athena",
    name: "Athena",
    role: "Strategist",
    monogram: "ΑΘ",
    shape: "clover",
    colorVar: "var(--agent-athena)",
    onColorVar: "var(--agent-athena-on)",
    summary: "Long-term direction, positioning and the decisions that compound.",
    focus: ["Vision and direction", "Strategic planning", "Competitive positioning", "Long-term opportunities"],
    style: "Measured and structured. Frames choices as trade-offs over time.",
  },
  {
    id: "hephaestus",
    name: "Hephaestus",
    role: "Operator",
    monogram: "ΗΦ",
    shape: "squircle",
    colorVar: "var(--agent-hephaestus)",
    onColorVar: "var(--agent-hephaestus-on)",
    summary: "Systems, processes and execution that let a small business run itself.",
    focus: ["Operations and productivity", "Systems and workflows", "Project execution", "Automation"],
    style: "Practical and concrete. Thinks in steps, owners and bottlenecks.",
  },
  {
    id: "hermes",
    name: "Hermes",
    role: "Financial Analyst",
    monogram: "ΕΡ",
    shape: "coin",
    colorVar: "var(--agent-hermes)",
    onColorVar: "var(--agent-hermes-on)",
    summary: "Models, cash flow and whether the numbers genuinely work.",
    focus: ["Financial modelling", "Budgets and cash flow", "Unit economics", "Financial risk"],
    style: "Precise and evidence-led. Shows the working and states assumptions.",
  },
  {
    id: "apollo",
    name: "Apollo",
    role: "Growth Specialist",
    monogram: "ΑΠ",
    shape: "sun",
    colorVar: "var(--agent-apollo)",
    onColorVar: "var(--agent-apollo-on)",
    summary: "Finding customers, keeping them, and building a brand worth choosing.",
    focus: ["Marketing and sales", "Acquisition and retention", "Brand", "Commercial opportunities"],
    style: "Energetic but grounded. Looks for channels that compound.",
  },
  {
    id: "ares",
    name: "Ares",
    role: "Challenger",
    monogram: "ΑΡ",
    shape: "triad",
    colorVar: "var(--agent-ares)",
    onColorVar: "var(--agent-ares-on)",
    summary: "Stress-tests every recommendation. Hard to convince, by design.",
    focus: ["Critical analysis", "Risks and weaknesses", "Questioning assumptions", "Alternative approaches"],
    style: "Direct and sceptical. Argues the strongest opposing case.",
  },
];

export function getAgent(id: AgentId): Agent {
  const agent = AGENTS.find((a) => a.id === id);
  if (!agent) throw new Error(`Unknown agent: ${id}`);
  return agent;
}

/** A soft tonal background tinted with the agent's colour (Material-style container). */
export function agentTint(id: AgentId, amount = 14) {
  return `color-mix(in oklab, ${getAgent(id).colorVar} ${amount}%, var(--background))`;
}
