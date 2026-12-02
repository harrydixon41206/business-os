/**
 * The business context an adviser reads before answering.
 *
 * Two parts, kept separate so the API can cache the large stable part:
 * 1. The project brief (PROJECT_CONTEXT.md): changes rarely.
 * 2. Live data from the database (objectives, projects, open tasks,
 *    decisions) and today's date: changes often, so it goes last.
 */
import "server-only";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { getDecisions, getObjectives, getProfile, getProjects, getTasks } from "../data";

export async function projectBrief() {
  // Business OS runs on the laptop, so the file is read straight from the project folder.
  const text = await readFile(path.join(process.cwd(), "PROJECT_CONTEXT.md"), "utf8");
  return `<project_brief>\nThe founder's project document: vision, decisions and open questions.\n\n${text}\n</project_brief>`;
}

export async function liveData() {
  const [profile, objectives, projects, tasks, decisions] = await Promise.all([
    getProfile(),
    getObjectives(),
    getProjects(),
    getTasks(),
    getDecisions(),
  ]);

  const today = new Date().toLocaleDateString("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Europe/London",
  });

  const lines = [
    `<live_data>`,
    `Current data from Business OS. Where it differs from the project brief, this is more up to date.`,
    `Today is ${today}.`,
    ``,
    `Business: ${profile.business_name} (${profile.stage}). ${profile.one_liner} Goal: ${profile.goal}.`,
    ``,
    `Objectives:`,
    ...objectives.map((o) => `- ${o.title}: ${o.measure} (${o.progress}% done${o.due ? `, due ${o.due}` : ""})`),
    ``,
    `Projects:`,
    ...projects.flatMap((p) => [
      `- ${p.name} [${p.status}, ${p.progress}% of milestones done]: ${p.description}`,
      ...p.milestones.map((m) => `  - ${m.done ? "[done]" : "[ ]"} ${m.title}`),
    ]),
    ``,
    `Open tasks:`,
    ...tasks
      .filter((t) => t.status !== "done")
      .map(
        (t) =>
          `- ${t.title} (${t.status === "in-progress" ? "in progress" : "to do"}${t.project ? `, ${t.project.name}` : ""}${t.priority ? ", priority" : ""}${t.due ? `, due ${t.due}` : ""})`,
      ),
    ``,
    `Decision log (newest first):`,
    ...decisions.map((d) => `- ${d.decided_on}: ${d.decision}${d.reasoning ? `. Reason: ${d.reasoning}` : ""}`),
    `</live_data>`,
  ];
  return lines.join("\n");
}

/**
 * Everything the advisers know about the business, as one block. Identical
 * for every adviser, so it can be cached once and shared.
 */
export async function businessContext() {
  const [brief, live] = await Promise.all([projectBrief(), liveData()]);
  return `<business_context>\n${brief}\n\n${live}\n</business_context>`;
}

/** A one-sentence description of the context, shown to the founder. */
export async function contextSummary() {
  const [objectives, projects, tasks, decisions] = await Promise.all([
    getObjectives(),
    getProjects(),
    getTasks(),
    getDecisions(),
  ]);
  const open = tasks.filter((t) => t.status !== "done").length;
  const n = (count: number, word: string) => `${count} ${word}${count === 1 ? "" : "s"}`;
  return `Your project file, plus ${n(objectives.length, "objective")}, ${n(projects.length, "project")}, ${n(open, "open task")} and ${n(decisions.length, "decision")} from Business OS.`;
}
