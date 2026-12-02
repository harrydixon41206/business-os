/**
 * The shape of a collective consultation. Shared by the server (which runs
 * it) and the Agent Room (which shows it), so it holds types only.
 */
import type { AgentId } from "./agents";

export type Confidence = "low" | "medium" | "high";

/** Stage 2: an adviser's independent position, written without seeing the others. */
export interface Position {
  agent: AgentId;
  recommendation: string;
  reasoning: string;
  assumptions: string[];
  risks: string[];
  confidence: Confidence;
}

/** An adviser whose position couldn't be produced. */
export interface FailedPosition {
  agent: AgentId;
  error: string;
}

export type PositionEntry = Position | FailedPosition;

export function isFailed(p: PositionEntry): p is FailedPosition {
  return "error" in p;
}

/** Stage 3a: Ares's strongest objection to another adviser's position. */
export interface Challenge {
  agent: AgentId;
  objection: string;
  severity: "fatal" | "serious" | "minor";
}

/** Stage 3b: how the challenged adviser responded. */
export interface Rebuttal {
  agent: AgentId;
  verdict: "concede" | "defend" | "revise";
  reason: string;
  revised_recommendation: string | null;
}

/** Stage 4: the neutral chair's synthesis. */
export interface Synthesis {
  recommendation: string;
  agreements: string[];
  disagreements: string[];
  verify: string[];
  confidence: Confidence;
}

export type ConsultationStage = "positions" | "cross-examination" | "synthesis" | "done";

export interface ConsultationRecord {
  id: string;
  question: string;
  brief: string | null;
  origin_agent: AgentId | null;
  status: "running" | "complete" | "failed";
  stage: ConsultationStage;
  context_summary: string | null;
  positions: PositionEntry[];
  challenges: Challenge[];
  responses: Rebuttal[];
  synthesis: Synthesis | null;
  error: string | null;
  cost_usd: number;
  decision_id: string | null;
  created_at: string;
}
