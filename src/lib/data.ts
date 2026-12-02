/**
 * Reading Business OS data from the database.
 *
 * Each function is cached ("use cache") so pages load instantly, and tagged so
 * that any change made through the app clears exactly the data it affects.
 * Changes made directly in the Supabase dashboard appear within a minute or so.
 */
import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import type { AgentId } from "./agents";
import { db, unwrap } from "./db";

export type TaskStatus = "todo" | "in-progress" | "done";
export type ProjectStatus = "Active" | "Planned" | "Complete";

export interface BusinessProfile {
  owner_name: string;
  business_name: string;
  stage: string;
  one_liner: string;
  goal: string;
}

export interface Objective {
  id: string;
  title: string;
  measure: string;
  progress: number;
  due: string | null;
}

export interface Milestone {
  id: string;
  title: string;
  done: boolean;
}

export interface Project {
  id: string;
  name: string;
  description: string;
  status: ProjectStatus;
  due: string | null;
  lead_agent: AgentId | null;
  milestones: Milestone[];
  /** Share of milestones done, 0–100. */
  progress: number;
}

export interface Task {
  id: string;
  title: string;
  status: TaskStatus;
  due: string | null;
  priority: boolean;
  proposed_by: AgentId | null;
  project: { id: string; name: string } | null;
}

export interface Decision {
  id: string;
  decided_on: string;
  decision: string;
  reasoning: string | null;
}

/** Cache tags: one per kind of data. */
export const TAGS = {
  profile: "profile",
  objectives: "objectives",
  projects: "projects",
  tasks: "tasks",
  decisions: "decisions",
  consultations: "consultations",
} as const;

export async function getProfile(): Promise<BusinessProfile> {
  "use cache";
  cacheLife("minutes");
  cacheTag(TAGS.profile);
  return unwrap(
    await db().from("business_profile").select("owner_name, business_name, stage, one_liner, goal").single(),
  ) as BusinessProfile;
}

export async function getObjectives(): Promise<Objective[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag(TAGS.objectives);
  return unwrap(
    await db().from("objectives").select("id, title, measure, progress, due").order("sort"),
  ) as Objective[];
}

export async function getProjects(): Promise<Project[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag(TAGS.projects);
  const rows = unwrap(
    await db()
      .from("projects")
      .select("id, name, description, status, due, lead_agent, milestones(id, title, done, sort)")
      .order("sort"),
  ) as (Omit<Project, "progress" | "milestones"> & { milestones: (Milestone & { sort: number })[] })[];

  return rows.map((p) => {
    const milestones = [...p.milestones].sort((a, b) => a.sort - b.sort).map(({ id, title, done }) => ({ id, title, done }));
    const done = milestones.filter((m) => m.done).length;
    return { ...p, milestones, progress: milestones.length ? Math.round((done / milestones.length) * 100) : 0 };
  });
}

export async function getTasks(): Promise<Task[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag(TAGS.tasks, TAGS.projects);
  return unwrap(
    await db()
      .from("tasks")
      .select("id, title, status, due, priority, proposed_by, project:projects(id, name)")
      .order("due", { ascending: true, nullsFirst: false })
      .order("created_at"),
  ) as unknown as Task[];
}

export async function getDecisions(): Promise<Decision[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag(TAGS.decisions);
  return unwrap(
    await db()
      .from("decisions")
      .select("id, decided_on, decision, reasoning")
      .order("decided_on", { ascending: false })
      .order("created_at", { ascending: false }),
  ) as Decision[];
}

/** Finished consultations the founder hasn't recorded a decision for yet. */
export async function getUndecidedConsultationCount(): Promise<number> {
  "use cache";
  cacheLife("minutes");
  cacheTag(TAGS.consultations);
  const { count, error } = await db()
    .from("consultations")
    .select("id", { count: "exact", head: true })
    .eq("status", "complete")
    .is("decision_id", null);
  if (error) throw new Error(`Database error: ${error.message}`);
  return count ?? 0;
}

/** "2026-12-05" → "5 Dec 2026". */
export function formatDay(iso: string | null) {
  if (!iso) return null;
  return new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}
