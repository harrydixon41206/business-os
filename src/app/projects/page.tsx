import type { Metadata } from "next";
import { Check, Circle, CircleDot } from "lucide-react";
import { AgentLabel, AgentMark } from "@/components/agent-mark";
import { Badge, Card, CardHeader, PageHeader, Progress, SampleDataNotice } from "@/components/ui";
import { PROJECTS, TASKS, type TaskStatus } from "@/lib/sample-data";

export const metadata: Metadata = { title: "Projects" };

const COLUMNS: { status: TaskStatus; label: string }[] = [
  { status: "todo", label: "To do" },
  { status: "in-progress", label: "In progress" },
  { status: "done", label: "Done" },
];

export default function ProjectsPage() {
  return (
    <>
      <PageHeader
        title="Projects"
        description="Work in progress, milestones, and tasks. Tasks proposed by an adviser carry its mark."
      />

      <div className="grid gap-4 md:grid-cols-2">
        {PROJECTS.map((p) => (
          <Card key={p.id} className="flex flex-col px-5 py-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="font-serif text-xl tracking-tight">{p.name}</h2>
                <p className="mt-1 text-[14px] text-muted-foreground">{p.description}</p>
              </div>
              <Badge tone={p.status === "Active" ? "accent" : "neutral"}>{p.status}</Badge>
            </div>

            <ul className="mt-5 space-y-2">
              {p.milestones.map((m) => (
                <li key={m.title} className="flex items-center gap-2.5 text-[13px]">
                  {m.done ? (
                    <Check className="size-3.5 text-positive" strokeWidth={2.5} />
                  ) : (
                    <Circle className="size-3.5 text-subtle-foreground" />
                  )}
                  <span className={m.done ? "text-muted-foreground" : ""}>{m.title}</span>
                </li>
              ))}
            </ul>

            <div className="mt-auto pt-6">
              <div className="mb-2 flex items-center justify-between text-[13px] text-muted-foreground">
                <AgentLabel agent={p.lead} />
                <span>Due {p.due}</span>
              </div>
              <Progress value={p.progress} />
            </div>
          </Card>
        ))}
      </div>

      <h2 className="mb-4 mt-12 font-serif text-2xl tracking-tight">Tasks</h2>
      <div className="grid gap-4 md:grid-cols-3">
        {COLUMNS.map((col) => {
          const tasks = TASKS.filter((t) => t.status === col.status);
          return (
            <Card key={col.status}>
              <CardHeader title={col.label} description={`${tasks.length} tasks`} />
              <ul className="space-y-2 px-3 pb-3">
                {tasks.map((t) => (
                  <li key={t.id} className="rounded-lg border border-border bg-background px-3 py-3">
                    <div className="flex items-start gap-2.5">
                      {t.status === "done" ? (
                        <Check className="mt-0.5 size-3.5 shrink-0 text-positive" strokeWidth={2.5} />
                      ) : t.status === "in-progress" ? (
                        <CircleDot className="mt-0.5 size-3.5 shrink-0 text-accent" />
                      ) : (
                        <Circle className="mt-0.5 size-3.5 shrink-0 text-subtle-foreground" />
                      )}
                      <div className="min-w-0 flex-1">
                        <p className="text-[13px] leading-snug">{t.title}</p>
                        <p className="mt-1 text-xs text-subtle-foreground">
                          {t.project} · {t.due}
                        </p>
                      </div>
                      {t.proposedBy && <AgentMark agent={t.proposedBy} size="sm" />}
                    </div>
                  </li>
                ))}
              </ul>
            </Card>
          );
        })}
      </div>

      <SampleDataNotice />
    </>
  );
}
