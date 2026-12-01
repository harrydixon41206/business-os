/**
 * SAMPLE DATA for the UI prototype.
 * Everything here is illustrative and will be replaced by real data from the
 * database in milestone 2. It is themed on the Career Platform so the screens
 * feel realistic.
 */
import type { AgentId } from "./agents";

export const BUSINESS = {
  owner: "Harry",
  name: "Career Platform",
  stage: "Pre-launch",
  oneLiner: "AI-powered career development for 18–24-year-olds in the UK.",
  target: "£2,000 monthly operating profit",
  today: "Tuesday 1 December",
};

export interface Priority {
  id: string;
  title: string;
  context: string;
  agent: AgentId;
  done: boolean;
}

export const PRIORITIES: Priority[] = [
  { id: "p1", title: "Decide launch pricing for the B2C plan", context: "Consultation in progress", agent: "hermes", done: false },
  { id: "p2", title: "Draft the waitlist landing page copy", context: "Launch website · due Friday", agent: "apollo", done: false },
  { id: "p3", title: "List the evidence sources for career recommendations", context: "Career discovery · research", agent: "athena", done: true },
];

export interface Objective {
  id: string;
  title: string;
  measure: string;
  progress: number; // 0–100
  due: string;
}

export const OBJECTIVES: Objective[] = [
  { id: "o1", title: "Validate demand before building", measure: "250 waitlist sign-ups", progress: 34, due: "Feb 2027" },
  { id: "o2", title: "Launch the first paid version", measure: "Career discovery, CV tailoring, job ideas", progress: 12, due: "Apr 2027" },
  { id: "o3", title: "Reach a sustainable profit", measure: "£2,000 monthly operating profit", progress: 0, due: "2028" },
];

export type TaskStatus = "todo" | "in-progress" | "done";

export interface Task {
  id: string;
  title: string;
  project: string;
  due: string;
  status: TaskStatus;
  proposedBy?: AgentId;
}

export const TASKS: Task[] = [
  { id: "t1", title: "Register with the ICO", project: "Compliance foundations", due: "5 Dec", status: "todo", proposedBy: "hephaestus" },
  { id: "t2", title: "Write a first privacy notice for 18–24s", project: "Compliance foundations", due: "12 Dec", status: "todo" },
  { id: "t3", title: "Interview five recent graduates about job hunting", project: "Customer discovery", due: "9 Dec", status: "in-progress", proposedBy: "apollo" },
  { id: "t4", title: "Model three pricing scenarios", project: "Pricing", due: "4 Dec", status: "in-progress", proposedBy: "hermes" },
  { id: "t5", title: "Review competitor CV tools", project: "Customer discovery", due: "2 Dec", status: "done", proposedBy: "ares" },
  { id: "t6", title: "Choose a domain name", project: "Launch website", due: "3 Dec", status: "done" },
];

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

export interface Project {
  id: string;
  name: string;
  description: string;
  status: "Active" | "Planned" | "Complete";
  progress: number;
  due: string;
  lead: AgentId;
  milestones: { title: string; done: boolean }[];
}

export const PROJECTS: Project[] = [
  {
    id: "pr1",
    name: "Customer discovery",
    description: "Understand how 18–24-year-olds look for careers and jobs today.",
    status: "Active",
    progress: 55,
    due: "20 Dec",
    lead: "apollo",
    milestones: [
      { title: "Competitor review", done: true },
      { title: "Five interviews", done: false },
      { title: "Insights summary", done: false },
    ],
  },
  {
    id: "pr2",
    name: "Pricing",
    description: "Set a launch price that reaches the profit target with realistic churn.",
    status: "Active",
    progress: 40,
    due: "15 Dec",
    lead: "hermes",
    milestones: [
      { title: "Cost model", done: true },
      { title: "Scenario modelling", done: false },
      { title: "Decision", done: false },
    ],
  },
  {
    id: "pr3",
    name: "Compliance foundations",
    description: "ICO registration, privacy notice and a data protection impact assessment.",
    status: "Active",
    progress: 10,
    due: "Jan 2027",
    lead: "hephaestus",
    milestones: [
      { title: "ICO registration", done: false },
      { title: "Privacy notice", done: false },
      { title: "DPIA", done: false },
    ],
  },
  {
    id: "pr4",
    name: "Launch website",
    description: "A waitlist landing page to test messaging and demand.",
    status: "Planned",
    progress: 5,
    due: "Feb 2027",
    lead: "apollo",
    milestones: [
      { title: "Domain", done: true },
      { title: "Copy", done: false },
      { title: "Build and launch", done: false },
    ],
  },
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
  { id: "k2", title: "Lead with B2C before institutions", kind: "Decision", excerpt: "Establish an individual customer base before approaching schools and universities.", updated: "Today", tags: ["strategy"] },
  { id: "k3", title: "Initial audience: ages 18–24", kind: "Decision", excerpt: "Defer under-18s to avoid children's-privacy complexity at launch.", updated: "Today", tags: ["strategy", "compliance"] },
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

/* ---------- Agent Room ---------- */

export interface ChatMessage {
  id: string;
  from: "user" | AgentId;
  text: string;
}

export const SAMPLE_CHATS: Record<AgentId, ChatMessage[]> = {
  athena: [
    { id: "c1", from: "user", text: "What should our positioning be against free tools like ChatGPT?" },
    { id: "c2", from: "athena", text: "Don't compete on \"AI writes your CV\". That's commoditised. Position on continuity: a service that knows the user's goals, evidence and progress over months. A general chatbot forgets. We remember, and we ground every suggestion in UK labour-market evidence." },
  ],
  hephaestus: [
    { id: "c1", from: "user", text: "What would a low-maintenance weekly routine look like after launch?" },
    { id: "c2", from: "hephaestus", text: "About two hours a week. Monday: review the automated metrics digest (20 min). Wednesday: clear the support inbox. Most queries should be handled by help articles first (45 min). Friday: review one improvement from the backlog (60 min). Everything else should be automated or not done." },
  ],
  hermes: [
    { id: "c1", from: "user", text: "How many subscribers do we need for £2,000 profit?" },
    { id: "c2", from: "hermes", text: "At £7.99/month, fees and AI usage leave about £6.00 per subscriber. With £300 fixed monthly costs: (2,000 + 300) ÷ 6.00 ≈ 383 subscribers. Assumptions to verify: AI cost per user, and that VAT doesn't apply below the registration threshold." },
  ],
  apollo: [
    { id: "c1", from: "user", text: "Where do 18–24-year-olds actually look for career help?" },
    { id: "c2", from: "apollo", text: "Short-form video first (TikTok, YouTube Shorts), then Reddit and university careers pages. I'd test one channel properly rather than spreading thin: a weekly series of 30-second \"what this job is really like\" videos, linking to the waitlist." },
  ],
  ares: [
    { id: "c1", from: "user", text: "Is a monthly subscription the right model?" },
    { id: "c2", from: "ares", text: "I'm not convinced. Job-hunting is episodic: people need you intensely for three months, then not at all. A monthly model may produce high churn and constant acquisition pressure, the opposite of \"low maintenance\". What evidence do we have that users will stay subscribed after they get a job?" },
  ],
};

export interface Position {
  agent: AgentId;
  stance: string;
  reasoning: string;
  confidence: "Low" | "Medium" | "High";
  challenge?: string;
}

export interface Synthesis {
  recommendation: string;
  agreements: string[];
  disagreements: string[];
  verify: string[];
  confidence: "Low" | "Medium" | "High";
}

export const SAMPLE_CONSULTATION: { question: string; positions: Position[]; synthesis: Synthesis } = {
  question: "What should our launch price be for the B2C plan?",
  positions: [
    { agent: "athena", stance: "£9.99/month, with an annual plan", reasoning: "Price signals quality. Positioning as ongoing guidance supports a premium over one-off CV tools.", confidence: "Medium", challenge: "Premium positioning needs proof of value we don't have yet." },
    { agent: "hephaestus", stance: "One plan only at launch", reasoning: "Multiple tiers multiply support, billing edge cases and copy. Keep operations simple.", confidence: "High" },
    { agent: "hermes", stance: "£7.99/month, £59/year", reasoning: "About 383 monthly subscribers reach the target. The annual plan reduces exposure to churn.", confidence: "Medium", challenge: "The churn assumption is untested. Show the model at 20% monthly churn." },
    { agent: "apollo", stance: "Free tier plus £6.99/month", reasoning: "A free career-discovery tier drives sign-ups and word of mouth. Upgrades come from CV tailoring.", confidence: "Medium", challenge: "Free tiers cost AI usage with no revenue. What's the conversion assumption?" },
    { agent: "ares", stance: "Don't fix a price yet", reasoning: "We have no willingness-to-pay data. Run a pre-sale or a priced waitlist first; any number now is a guess.", confidence: "High" },
  ],
  synthesis: {
    recommendation: "Test willingness to pay before committing: offer a founding-member price of £59/year on the waitlist page, with a single monthly plan at £7.99 as the default.",
    agreements: ["One plan at launch", "Include an annual option to counter churn"],
    disagreements: ["Free tier (Apollo) vs no free tier (Hermes, Ares)", "£7.99 vs £9.99 monthly price"],
    verify: ["Monthly churn for job-seekers", "AI cost per active user", "Conversion from waitlist to paid"],
    confidence: "Medium",
  },
};
