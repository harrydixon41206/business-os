"use client";

import { useState } from "react";
import { Check } from "lucide-react";
import type { Priority } from "@/lib/sample-data";
import { AgentMark } from "./agent-mark";
import { cn } from "@/lib/utils";

/** Today's priorities. Ticking them off only lasts until reload in the prototype. */
export function PriorityList({ initial }: { initial: Priority[] }) {
  const [items, setItems] = useState(initial);

  const toggle = (id: string) =>
    setItems((prev) => prev.map((p) => (p.id === id ? { ...p, done: !p.done } : p)));

  return (
    <ol className="space-y-2 px-3 pb-3">
      {items.map((p) => (
        <li key={p.id} className="flex items-center gap-4 rounded-[20px] bg-surface-raised px-4 py-4">
          <button
            onClick={() => toggle(p.id)}
            aria-label={p.done ? `Mark "${p.title}" as not done` : `Mark "${p.title}" as done`}
            className={cn(
              "flex size-6 shrink-0 items-center justify-center rounded-full border-2 transition-[background-color,border-color,transform] duration-200 ease-[var(--ease-emphasized)] active:scale-90",
              p.done ? "border-foreground bg-foreground text-background" : "border-subtle-foreground hover:border-foreground",
            )}
          >
            {p.done && <Check className="animate-pop size-3.5" strokeWidth={3} />}
          </button>
          <div className="min-w-0 flex-1">
            <p
              className={cn(
                "text-[15px] font-medium transition-colors duration-300",
                p.done && "text-subtle-foreground line-through",
              )}
            >
              {p.title}
            </p>
            <p className="mt-0.5 text-[13px] text-muted-foreground">{p.context}</p>
          </div>
          <AgentMark agent={p.agent} size="sm" />
        </li>
      ))}
    </ol>
  );
}
