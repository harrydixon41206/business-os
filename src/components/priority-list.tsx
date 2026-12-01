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
    <ol className="divide-y divide-border">
      {items.map((p, i) => (
        <li key={p.id} className="flex items-center gap-4 px-5 py-4">
          <span className="w-4 font-serif text-sm text-subtle-foreground">{i + 1}</span>
          <button
            onClick={() => toggle(p.id)}
            aria-label={p.done ? `Mark "${p.title}" as not done` : `Mark "${p.title}" as done`}
            className={cn(
              "flex size-[18px] shrink-0 items-center justify-center rounded-full border transition-colors",
              p.done ? "border-foreground bg-foreground text-background" : "border-border-strong hover:border-foreground",
            )}
          >
            {p.done && <Check className="size-3" strokeWidth={3} />}
          </button>
          <div className="min-w-0 flex-1">
            <p className={cn("text-[15px] transition-colors", p.done && "text-subtle-foreground line-through")}>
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
