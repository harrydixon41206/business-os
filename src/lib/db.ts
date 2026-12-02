/**
 * The connection to the Supabase database.
 *
 * `server-only` makes the build fail if this file is ever imported by code
 * that runs in the browser, so the secret key can never leak to a page.
 */
import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

function required(name: string) {
  const value = process.env[name];
  if (!value) {
    throw new Error(`${name} is missing. Add it to .env.local in the project folder, then restart "npm run dev".`);
  }
  return value;
}

let client: SupabaseClient | undefined;

export function db() {
  client ??= createClient(required("SUPABASE_URL"), required("SUPABASE_SECRET_KEY"), {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return client;
}

/** Throw a readable error if a query failed, otherwise return its rows. */
export function unwrap<T>(result: { data: T | null; error: { message: string } | null }): T {
  if (result.error) throw new Error(`Database error: ${result.error.message}`);
  return result.data as T;
}
