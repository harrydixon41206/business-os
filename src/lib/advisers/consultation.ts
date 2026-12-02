/**
 * Collective consultation: all five advisers on one question.
 *
 * 1. Framing:       the question, any brief, and a summary of the context used.
 * 2. Positions:     all five answer independently, without seeing each other.
 * 3. Cross-exam:    Ares finds the strongest objection to each other position;
 *                   each challenged adviser concedes, defends or revises.
 * 4. Synthesis:     a neutral chair (not one of the five) summarises, keeping
 *                   unresolved disagreements visible.
 * 5. Decision:      the founder decides (see recordDecision in actions.ts).
 *
 * Progress is saved after every step, so the Agent Room can show it as it
 * happens and nothing is lost if the page is closed.
 */
import "server-only";
import { z } from "zod";
import { AGENTS, getAgent, type AgentId } from "../agents";
import type {
  Challenge,
  ConsultationRecord,
  ConsultationStage,
  Position,
  PositionEntry,
  Rebuttal,
  Synthesis,
} from "../consultation-types";
import { isFailed } from "../consultation-types";
import { db, unwrap } from "../db";
import { friendlyError, structuredCall, systemBlocks } from "./claude";
import { businessContext, contextSummary } from "./context";
import { CHAIR, systemPrompt } from "./prompts";

/* ---------- Answer shapes ---------- */

const ConfidenceSchema = z.enum(["low", "medium", "high"]);

const PositionSchema = z.object({
  recommendation: z.string().describe("Your recommendation in one or two sentences."),
  reasoning: z.string().describe("Why, in a short paragraph of plain text."),
  assumptions: z.array(z.string()).describe("The 2–4 key assumptions your recommendation depends on."),
  risks: z.array(z.string()).describe("The 1–3 main risks."),
  confidence: ConfidenceSchema,
});

const ChallengesSchema = z.object({
  challenges: z.array(
    z.object({
      agent: z.enum(["athena", "hephaestus", "hermes", "apollo"]),
      objection: z.string().describe("The single strongest objection to this adviser's position, in 2–4 sentences."),
      severity: z.enum(["fatal", "serious", "minor"]),
    }),
  ),
});

const RebuttalSchema = z.object({
  verdict: z.enum(["concede", "defend", "revise"]),
  reason: z.string().describe("Why, in 2–4 sentences."),
  revised_recommendation: z
    .string()
    .nullable()
    .describe("Your updated recommendation if you concede or revise; null if you defend."),
});

const SynthesisSchema = z.object({
  recommendation: z.string().describe("The consolidated recommendation, in 2–3 sentences."),
  agreements: z.array(z.string()).describe("Points most or all advisers agree on."),
  disagreements: z
    .array(z.string())
    .describe("Disagreements still unresolved after cross-examination, each naming who holds which view."),
  verify: z.array(z.string()).describe("Assumptions the founder should check before deciding."),
  confidence: ConfidenceSchema,
});

/* ---------- Database ---------- */

const COLUMNS =
  "id, question, brief, origin_agent, status, stage, context_summary, positions, challenges, responses, synthesis, error, cost_usd, decision_id, created_at";

function toRecord(row: Record<string, unknown>): ConsultationRecord {
  return { ...(row as unknown as ConsultationRecord), cost_usd: Number(row.cost_usd ?? 0) };
}

export async function getConsultations(): Promise<ConsultationRecord[]> {
  const rows = unwrap(
    await db().from("consultations").select(COLUMNS).order("created_at", { ascending: false }).limit(50),
  ) as Record<string, unknown>[];
  return rows.map(toRecord);
}

export async function getConsultation(id: string): Promise<ConsultationRecord | null> {
  const rows = unwrap(await db().from("consultations").select(COLUMNS).eq("id", id).limit(1)) as Record<
    string,
    unknown
  >[];
  return rows[0] ? toRecord(rows[0]) : null;
}

export async function createConsultation(input: {
  question: string;
  brief: string | null;
  originAgent: AgentId | null;
}): Promise<ConsultationRecord> {
  const row = unwrap(
    await db()
      .from("consultations")
      .insert({
        question: input.question,
        brief: input.brief,
        origin_agent: input.originAgent,
        context_summary: await contextSummary(),
      })
      .select(COLUMNS)
      .single(),
  ) as Record<string, unknown>;
  return toRecord(row);
}

/* ---------- Prompts ---------- */

function questionBlock(c: ConsultationRecord) {
  const parts = [`<question>\n${c.question}\n</question>`];
  if (c.brief) parts.push(`<brief>\nBackground the founder provided for this consultation:\n${c.brief}\n</brief>`);
  return parts.join("\n\n");
}

function positionsBlock(positions: Position[]) {
  return positions
    .map(
      (p) =>
        `<position adviser="${getAgent(p.agent).name}">\nRecommendation: ${p.recommendation}\nReasoning: ${p.reasoning}\nAssumptions: ${p.assumptions.join("; ")}\nRisks: ${p.risks.join("; ")}\nConfidence: ${p.confidence}\n</position>`,
    )
    .join("\n\n");
}

const POSITION_PROMPT = (c: ConsultationRecord) => `The founder has asked all five advisers to consider the question below. This is the independent-positions stage: you are answering without seeing the other advisers' views, so give your own honest view from your specialism rather than trying to cover everything.

${questionBlock(c)}

Give your position: a recommendation, your reasoning, the key assumptions it depends on, the main risks, and your confidence.`;

const CHALLENGE_PROMPT = (c: ConsultationRecord, positions: Position[], targets: AgentId[]) => `This is the cross-examination stage of a consultation. The advisers wrote these positions independently. Your own is included for reference.

${questionBlock(c)}

${positionsBlock(positions)}

For each of these advisers: ${targets.map((t) => getAgent(t).name).join(", ")}, find the single strongest objection to their position: the point that, if you're right, most undermines it. Be specific to their argument rather than repeating your own position. If a position is genuinely sound, say so and mark the objection minor. Give exactly one challenge per adviser listed.`;

const REBUTTAL_PROMPT = (
  c: ConsultationRecord,
  agent: AgentId,
  positions: Position[],
  challenge: Challenge,
) => `This is the cross-examination stage of a consultation. The advisers wrote these positions independently, and Ares has now challenged yours.

${questionBlock(c)}

${positionsBlock(positions)}

<ares_objection severity="${challenge.severity}">
${challenge.objection}
</ares_objection>
${
  c.origin_agent === agent
    ? `\nThis idea came from your own one-to-one conversation with the founder. Defend it where it deserves defending, and concede where it doesn't.\n`
    : ""
}
Decide honestly whether to concede, defend or revise your position. Don't defend just to stay consistent, and don't concede just to agree.`;

const SYNTHESIS_PROMPT = (
  c: ConsultationRecord,
  positions: Position[],
  challenges: Challenge[],
  rebuttals: Rebuttal[],
) => `Write the synthesis for this consultation.

${questionBlock(c)}

Stage 2, independent positions:

${positionsBlock(positions)}

Stage 3, cross-examination (Ares's objections and the responses):

${
  challenges
    .map((ch) => {
      const r = rebuttals.find((x) => x.agent === ch.agent);
      const name = getAgent(ch.agent).name;
      return `<exchange adviser="${name}">\nAres's objection (${ch.severity}): ${ch.objection}\n${
        r
          ? `${name} ${r.verdict === "concede" ? "conceded" : r.verdict === "defend" ? "defended" : "revised"}: ${r.reason}${r.revised_recommendation ? `\nUpdated recommendation: ${r.revised_recommendation}` : ""}`
          : `${name} did not respond.`
      }\n</exchange>`;
    })
    .join("\n\n") || "No cross-examination took place."
}`;

/* ---------- Running a consultation ---------- */

/**
 * Start the first request, wait until its reply begins (so the shared
 * business context is in the cache), then start the rest in parallel.
 * Without this, all five would pay to write the same cache entry.
 */
async function staggered<T>(tasks: ((onStart: () => void) => Promise<T>)[]) {
  if (tasks.length === 0) return [];
  let release!: () => void;
  const firstStarted = new Promise<void>((resolve) => (release = resolve));
  const first = tasks[0](release);
  // If the first fails before its reply begins, don't leave the others waiting.
  first.finally(release).catch(() => {});
  await firstStarted;
  return Promise.allSettled([first, ...tasks.slice(1).map((task) => task(() => {}))]);
}

export async function runConsultation(id: string) {
  const c = await getConsultation(id);
  if (!c) return;

  let costUsd = 0;
  const positions: PositionEntry[] = [];
  const challenges: Challenge[] = [];
  const rebuttals: Rebuttal[] = [];

  // Saves run one at a time, each writing the latest state, so a slow save can't overwrite a newer one.
  let saving = Promise.resolve();
  const save = (fields: { stage?: ConsultationStage; status?: string; error?: string | null; synthesis?: Synthesis }) => {
    saving = saving.then(async () => {
      const order = (a: { agent: AgentId }, b: { agent: AgentId }) =>
        AGENTS.findIndex((x) => x.id === a.agent) - AGENTS.findIndex((x) => x.id === b.agent);
      unwrap(
        await db()
          .from("consultations")
          .update({
            ...fields,
            positions: [...positions].sort(order),
            challenges: [...challenges].sort(order),
            responses: [...rebuttals].sort(order),
            cost_usd: costUsd,
            updated_at: new Date().toISOString(),
          })
          .eq("id", id)
          .select("id"),
      );
    });
    return saving;
  };

  try {
    const context = await businessContext();
    const identities = Object.fromEntries(
      await Promise.all(AGENTS.map(async (a) => [a.id, await systemPrompt(a.id)] as const)),
    ) as Record<AgentId, string>;
    const ask = <T>(agent: AgentId | "chair", prompt: string, schema: z.ZodType<T>, onStart?: () => void) =>
      structuredCall({
        system: systemBlocks(context, agent === "chair" ? CHAIR : identities[agent]),
        prompt,
        schema,
        onStart,
      }).then((r) => {
        costUsd += r.costUsd;
        return r.data;
      });

    /* Stage 2: independent positions */
    await staggered(
      AGENTS.map((a) => async (onStart: () => void) => {
        try {
          const p = await ask(a.id, POSITION_PROMPT(c), PositionSchema, onStart);
          positions.push({ agent: a.id, ...p });
        } catch (err) {
          positions.push({ agent: a.id, error: friendlyError(err) });
        }
        await save({});
      }),
    );
    const good = positions.filter((p): p is Position => !isFailed(p));
    if (good.length < 2) throw new Error(positions.find(isFailed)?.error ?? "Too few advisers answered.");

    /* Stage 3a: Ares challenges each other position */
    await save({ stage: "cross-examination" });
    const aresAnswered = good.some((p) => p.agent === "ares");
    const targets = good.map((p) => p.agent).filter((a) => a !== "ares");
    if (aresAnswered && targets.length > 0) {
      const { challenges: found } = await ask("ares", CHALLENGE_PROMPT(c, good, targets), ChallengesSchema);
      // Keep one challenge per adviser who actually took part.
      for (const ch of found) {
        if (targets.includes(ch.agent) && !challenges.some((x) => x.agent === ch.agent)) challenges.push(ch);
      }
      await save({});

      /* Stage 3b: each challenged adviser concedes, defends or revises */
      await Promise.allSettled(
        challenges.map(async (ch) => {
          const r = await ask(ch.agent, REBUTTAL_PROMPT(c, ch.agent, good, ch), RebuttalSchema);
          rebuttals.push({ agent: ch.agent, ...r });
          await save({});
        }),
      );
    }

    /* Stage 4: the neutral chair's synthesis */
    await save({ stage: "synthesis" });
    const synthesis = await ask("chair", SYNTHESIS_PROMPT(c, good, challenges, rebuttals), SynthesisSchema);
    await save({ stage: "done", status: "complete", synthesis });
  } catch (err) {
    await save({ status: "failed", error: friendlyError(err) });
  }
}
