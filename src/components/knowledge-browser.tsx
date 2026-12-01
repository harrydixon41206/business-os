"use client";

import { startTransition, useDeferredValue, useMemo, useState, ViewTransition } from "react";
import { BookText, Check, FlaskConical, Gavel, Search, Users } from "lucide-react";
import type { KnowledgeItem, KnowledgeKind } from "@/lib/sample-data";
import { Badge } from "./ui";
import { cn } from "@/lib/utils";

const KINDS: (KnowledgeKind | "All")[] = ["All", "Document", "Research", "Meeting", "Decision"];

const ICONS: Record<KnowledgeKind, typeof BookText> = {
  Document: BookText,
  Research: FlaskConical,
  Meeting: Users,
  Decision: Gavel,
};

export function KnowledgeBrowser({ items }: { items: KnowledgeItem[] }) {
  const [kind, setKind] = useState<(typeof KINDS)[number]>("All");
  const [query, setQuery] = useState("");
  // Deferring the search text lets the results animate rather than jump on every keystroke.
  const deferredQuery = useDeferredValue(query);

  const filtered = useMemo(() => {
    const q = deferredQuery.trim().toLowerCase();
    return items.filter(
      (i) =>
        (kind === "All" || i.kind === kind) &&
        (!q || `${i.title} ${i.excerpt} ${i.tags.join(" ")}`.toLowerCase().includes(q)),
    );
  }, [items, kind, deferredQuery]);

  return (
    <>
      {/* Search bar and filter chips */}
      <label className="flex h-14 items-center gap-3 rounded-full bg-surface px-6 transition-colors duration-200 focus-within:bg-surface-strong">
        <Search className="size-5 text-muted-foreground" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search knowledge"
          className="min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-subtle-foreground"
        />
      </label>
      <div className="mb-8 mt-4 flex flex-wrap gap-2">
        {KINDS.map((k) => {
          const active = kind === k;
          return (
            <button
              key={k}
              onClick={() => startTransition(() => setKind(k))}
              aria-pressed={active}
              className={cn(
                "inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-[13px] font-medium transition-[background-color,color,border-color] duration-200",
                active ? "bg-foreground text-background" : "border border-border text-muted-foreground hover:bg-surface",
              )}
            >
              {active && <Check className="animate-pop size-3.5" strokeWidth={3} />}
              {k}
            </button>
          );
        })}
      </div>

      {filtered.length === 0 ? (
        <ViewTransition enter="card-in" default="none">
          <p className="py-16 text-center text-sm text-muted-foreground">Nothing matches that search.</p>
        </ViewTransition>
      ) : (
        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((item, i) => {
            const Icon = ICONS[item.kind];
            return (
              // Each card keeps its identity, so filtering slides the survivors into place.
              <ViewTransition key={item.id} name={`knowledge-${item.id}`} share="card-move" update="card-move" enter="card-in" exit="card-out" default="none">
                <article
                  className="animate-stagger flex flex-col rounded-[28px] bg-surface p-6 transition-[background-color,transform] duration-300 ease-[var(--ease-emphasized)] hover:-translate-y-0.5 hover:bg-surface-strong"
                  style={{ "--i": i } as React.CSSProperties}
                >
                  <div className="flex items-center gap-3">
                    <span className="inline-flex size-10 items-center justify-center rounded-full bg-surface-raised">
                      <Icon className="size-[18px]" strokeWidth={1.75} />
                    </span>
                    <span className="text-[13px] text-muted-foreground">{item.kind}</span>
                    <span className="ml-auto text-xs text-subtle-foreground">{item.updated}</span>
                  </div>
                  <h2 className="mt-5 text-lg font-semibold leading-snug">{item.title}</h2>
                  <p className="mt-1.5 text-[14px] leading-relaxed text-muted-foreground">{item.excerpt}</p>
                  <div className="mt-auto flex flex-wrap gap-1.5 pt-5">
                    {item.tags.map((t) => (
                      <Badge key={t} tone="raised">
                        {t}
                      </Badge>
                    ))}
                  </div>
                </article>
              </ViewTransition>
            );
          })}
        </div>
      )}
    </>
  );
}
