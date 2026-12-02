/**
 * SAMPLE DATA for the UI prototype.
 * The parts of the app not yet backed by the database (adviser activity, chats,
 * consultations, documents, metrics) still use this illustrative data. Each
 * piece is removed as the real feature replaces it.
 */
import type { AgentId } from "./agents";

export interface Activity {
  id: string;
  agent: AgentId;
  action: string;
  subject: string;
  when: string;
}

export const ACTIVITY: Activity[] = [
  { id: "a1", agent: "ares", action: "challenged", subject: "the £7.99 price assumption", when: "18 min ago" },
  { id: "a2", agent: "hermes", action: "modelled", subject: "break-even at three price points", when: "1 hr ago" },
  { id: "a3", agent: "apollo", action: "proposed", subject: "a TikTok-first acquisition test", when: "Yesterday" },
  { id: "a4", agent: "hephaestus", action: "drafted", subject: "a weekly operating checklist", when: "Yesterday" },
  { id: "a5", agent: "athena", action: "summarised", subject: "competitor positioning", when: "Mon" },
];

export type KnowledgeKind = "Document" | "Research" | "Meeting" | "Decision";

export interface KnowledgeItem {
  id: string;
  title: string;
  kind: KnowledgeKind;
  excerpt: string;
  updated: string;
  tags: string[];
}

export const KNOWLEDGE: KnowledgeItem[] = [
  { id: "k1", title: "Project context", kind: "Document", excerpt: "Vision, decisions and open questions for Business OS and the Career Platform.", updated: "Today", tags: ["foundations"] },
  { id: "k4", title: "Competitor review: CV tools", kind: "Research", excerpt: "Most tools stop at a one-off CV. Few offer ongoing career guidance.", updated: "Yesterday", tags: ["market"] },
  { id: "k5", title: "Pricing consultation notes", kind: "Meeting", excerpt: "All five advisers on launch pricing; ARES dissent recorded.", updated: "Yesterday", tags: ["pricing"] },
  { id: "k6", title: "UK labour market data sources", kind: "Research", excerpt: "Candidate sources for evidence-based recommendations; licences to verify.", updated: "Mon", tags: ["evidence"] },
];

export const METRICS = [
  { label: "Waitlist sign-ups", value: "86", change: "+21 this week", trend: "up" as const },
  { label: "Landing page conversion", value: "4.2%", change: "+0.6 pts", trend: "up" as const },
  { label: "Monthly costs", value: "£48", change: "Hosting and tools", trend: "flat" as const },
  { label: "Monthly operating profit", value: "£0", change: "Target £2,000", trend: "flat" as const },
];

export const WEEKLY_SIGNUPS = [
  { week: "13 Oct", value: 4 },
  { week: "20 Oct", value: 7 },
  { week: "27 Oct", value: 6 },
  { week: "3 Nov", value: 11 },
  { week: "10 Nov", value: 9 },
  { week: "17 Nov", value: 15 },
  { week: "24 Nov", value: 13 },
  { week: "1 Dec", value: 21 },
];

export const OPPORTUNITIES = [
  { title: "Graduate scheme season", detail: "Applications peak September–November. Time the launch so the product is ready.", agent: "apollo" as AgentId },
  { title: "Annual plans to reduce churn", detail: "Students subscribe while job-hunting. An annual option could smooth revenue.", agent: "hermes" as AgentId },
  { title: "University careers partnerships", detail: "A later B2B route. Park it until B2C traction is proven.", agent: "athena" as AgentId },
];
