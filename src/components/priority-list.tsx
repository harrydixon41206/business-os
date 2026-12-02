"use client";

import { startTransition, useOptimistic } from "react";
import { Check } from "lucide-react";
import { setTaskStatus } from "@/lib/actions";
import type { Task } from "@/lib/data";
import { AgentMark } from "./agent-mark";
import { cn } from "@/lib/utils";

/** Today's priorities. Ticking one off saves it to the database. */
export function PriorityList({ tasks }: { tasks: Task[] }) {
  // Show the tick immediately, while the change is saved in the background.
  const [items, setOptimistic] = useOptimistic(tasks, (prev, { id, done }: { id: string; done: boolean }) =>
    prev.map((t) => (t.id === id ? { ...t, status: done ? ("done" as const) : ("todo" as const) } : t)),
  );

  const toggle = (task: Task) => {
    const done = task.status !== "done";
    startTransition(async () => {
      setOptimistic({ id: task.id, done });
      await setTaskStatus(task.id, done ? "done" : "todo");
    });
  };

  if (items.length === 0) {
    return (
      <p className="px-6 pb-6 text-[14px] text-muted-foreground">
        Nothing marked as a priority. Mark tasks as priorities in Supabase for now; editing in the app comes next.
      </p>
    );
  }

  return (
    <ol className="space-y-2 px-3 pb-3">
      {items.map((t) => {
        const done = t.status === "done";
        return (
          <li key={t.id} className="flex items-center gap-4 rounded-[20px] bg-surface-raised px-4 py-4">
            <button
              onClick={() => toggle(t)}
              aria-label={done ? `Mark "${t.title}" as not done` : `Mark "${t.title}" as done`}
              className={cn(
                "flex size-6 shrink-0 items-center justify-center rounded-full border-2 transition-[background-color,border-color,transform] duration-200 ease-[var(--ease-emphasized)] active:scale-90",
                done ? "border-foreground bg-foreground text-background" : "border-subtle-foreground hover:border-foreground",
              )}
            >
              {done && <Check className="animate-pop size-3.5" strokeWidth={3} />}
            </button>
            <div className="min-w-0 flex-1">
              <p
                className={cn(
                  "text-[15px] font-medium transition-colors duration-300",
                  done && "text-subtle-foreground line-through",
                )}
              >
                {t.title}
              </p>
              {t.project && <p className="mt-0.5 text-[13px] text-muted-foreground">{t.project.name}</p>}
            </div>
            {t.proposed_by && <AgentMark agent={t.proposed_by} size="sm" />}
          </li>
        );
      })}
    </ol>
  );
}
