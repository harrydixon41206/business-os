"use server";

/**
 * Server Actions: changes made from the app. They run on the server (where
 * the secret key lives), then clear the cached data they affect so the page
 * shows the change straight away.
 */
import { updateTag } from "next/cache";
import { TAGS, type TaskStatus } from "./data";
import { getConsultation } from "./advisers/consultation";
import { db, unwrap } from "./db";

const STATUSES: TaskStatus[] = ["todo", "in-progress", "done"];

export async function setTaskStatus(id: string, status: TaskStatus) {
  if (!STATUSES.includes(status)) throw new Error(`Unknown status: ${status}`);
  unwrap(
    await db()
      .from("tasks")
      .update({ status, completed_at: status === "done" ? new Date().toISOString() : null })
      .eq("id", id)
      .select("id"),
  );
  updateTag(TAGS.tasks);
}

/**
 * Stage 5 of a consultation: the founder's decision, saved to the decision
 * log and linked to the consultation. Returns the decision's id.
 */
export async function recordDecision(consultationId: string, decision: string) {
  const text = decision.trim();
  if (!text) throw new Error("Write the decision first.");

  const consultation = await getConsultation(consultationId);
  if (!consultation) throw new Error("Consultation not found.");
  if (consultation.decision_id) return consultation.decision_id;

  const confidence = consultation.synthesis ? ` The chair's confidence: ${consultation.synthesis.confidence}.` : "";
  const row = unwrap(
    await db()
      .from("decisions")
      .insert({
        decision: text,
        reasoning: `From a consultation of all five advisers on "${consultation.question}".${confidence}`,
      })
      .select("id")
      .single(),
  ) as { id: string };

  unwrap(
    await db().from("consultations").update({ decision_id: row.id }).eq("id", consultationId).select("id"),
  );
  updateTag(TAGS.decisions);
  updateTag(TAGS.consultations);
  return row.id;
}
