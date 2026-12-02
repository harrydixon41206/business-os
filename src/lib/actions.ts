"use server";

/**
 * Server Actions: changes made from the app. They run on the server (where
 * the secret key lives), then clear the cached data they affect so the page
 * shows the change straight away.
 */
import { updateTag } from "next/cache";
import { TAGS, type TaskStatus } from "./data";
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
