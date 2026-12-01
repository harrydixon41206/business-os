"use client";

import { useMemo, useState } from "react";
import { BookText, FlaskConical, Gavel, Search, Users } from "lucide-react";
import type { KnowledgeItem, KnowledgeKind } from "@/lib/sample-data";
import { Badge, Card } from "./ui";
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

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter(
      (i) =>
        (kind === "All" || i.kind === kind) &&
        (!q || `${i.title} ${i.excerpt} ${i.tags.join(" ")}`.toLowerCase().includes(q)),
    );
  }, [items, kind, query]);

  return (
    <>
      <div className="mb-6 flex flex-wrap items-center gap-3">
        <label className="flex h-9 min-w-0 flex-1 items-center gap-2 rounded-lg border border-border bg-surface px-3 focus-within:border-border-strong sm:max-w-sm">
          <Search className="size-4 text-subtle-foreground" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search knowledge"
            className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-subtle-foreground"
          />
        </label>
        <div className="flex flex-wrap gap-1">
          {KINDS.map((k) => (
            <button
              key={k}
              onClick={() => setKind(k)}
              className={cn(
                "rounded-md px-2.5 py-1.5 text-[13px] transition-colors",
                kind === k ? "bg-surface-muted font-medium text-foreground" : "text-muted-foreground hover:text-foreground",
              )}
            >
              {k}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <p className="py-16 text-center text-sm text-muted-foreground">Nothing matches that search.</p>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((item) => {
            const Icon = ICONS[item.kind];
            return (
              <Card key={item.id} className="flex flex-col px-5 py-5 transition-colors hover:border-border-strong">
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <Icon className="size-3.5" strokeWidth={1.75} />
                  {item.kind}
                  <span className="ml-auto text-subtle-foreground">{item.updated}</span>
                </div>
                <h2 className="mt-3 font-serif text-lg leading-snug tracking-tight">{item.title}</h2>
                <p className="mt-1.5 text-[14px] leading-relaxed text-muted-foreground">{item.excerpt}</p>
                <div className="mt-auto flex flex-wrap gap-1.5 pt-4">
                  {item.tags.map((t) => (
                    <Badge key={t}>{t}</Badge>
                  ))}
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </>
  );
}
