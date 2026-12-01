/**
 * The five advisers. These definitions are shared by the whole UI, and will
 * later be extended with each agent's system prompt, tools and context rules.
 */

export type AgentId = "athena" | "hephaestus" | "hermes" | "apollo" | "ares";

export interface Agent {
  id: AgentId;
  name: string;
  role: string;
  /** Two-letter Greek monogram (single letters would clash: three names start with Α). */
  monogram: string;
  /** CSS variable holding the agent's identity colour. */
  colorVar: string;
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
    colorVar: "var(--agent-athena)",
    summary: "Long-term direction, positioning and the decisions that compound.",
    focus: ["Vision and direction", "Strategic planning", "Competitive positioning", "Long-term opportunities"],
    style: "Measured and structured. Frames choices as trade-offs over time.",
  },
  {
    id: "hephaestus",
    name: "Hephaestus",
    role: "Operator",
    monogram: "ΗΦ",
    colorVar: "var(--agent-hephaestus)",
    summary: "Systems, processes and execution that let a small business run itself.",
    focus: ["Operations and productivity", "Systems and workflows", "Project execution", "Automation"],
    style: "Practical and concrete. Thinks in steps, owners and bottlenecks.",
  },
  {
    id: "hermes",
    name: "Hermes",
    role: "Financial Analyst",
    monogram: "ΕΡ",
    colorVar: "var(--agent-hermes)",
    summary: "Models, cash flow and whether the numbers genuinely work.",
    focus: ["Financial modelling", "Budgets and cash flow", "Unit economics", "Financial risk"],
    style: "Precise and evidence-led. Shows the working and states assumptions.",
  },
  {
    id: "apollo",
    name: "Apollo",
    role: "Growth Specialist",
    monogram: "ΑΠ",
    colorVar: "var(--agent-apollo)",
    summary: "Finding customers, keeping them, and building a brand worth choosing.",
    focus: ["Marketing and sales", "Acquisition and retention", "Brand", "Commercial opportunities"],
    style: "Energetic but grounded. Looks for channels that compound.",
  },
  {
    id: "ares",
    name: "Ares",
    role: "Challenger",
    monogram: "ΑΡ",
    colorVar: "var(--agent-ares)",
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
