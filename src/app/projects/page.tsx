import type { Metadata } from "next";
import { Check } from "lucide-react";
import { AgentLabel, AgentMark } from "@/components/agent-mark";
import { PageTransition } from "@/components/page-transition";
import { Badge, Card, CardHeader, PageHeader, Progress, SectionTitle } from "@/components/ui";
import { formatDay, getProjects, getTasks, type TaskStatus } from "@/lib/data";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Projects" };

const COLUMNS: { status: TaskStatus; label: string }[] = [
  { status: "todo", label: "To do" },
  { status: "in-progress", label: "In progress" },
  { status: "done", label: "Done" },
];

export default async function ProjectsPage() {
  const [projects, tasks] = await Promise.all([getProjects(), getTasks()]);

  return (
    <PageTransition>
      <PageHeader title="Projects" description="Work in progress. Tasks an adviser proposed carry its shape." />

      <div className="grid gap-3 md:grid-cols-2">
        {projects.map((p, i) => (
          <Card key={p.id} className="animate-stagger flex flex-col p-6" style={{ "--i": i } as React.CSSProperties}>
            <div className="flex items-start justify-between gap-3">
              <h2 className="text-2xl font-normal tracking-tight">{p.name}</h2>
              <Badge tone={p.status === "Active" ? "raised" : "neutral"}>{p.status}</Badge>
            </div>
            <p className="mt-2 text-[14px] text-muted-foreground">{p.description}</p>

            <div className="mt-5 flex flex-wrap gap-2">
              {p.milestones.map((m) => (
                <span
                  key={m.title}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[13px]",
                    m.done ? "bg-surface-raised text-muted-foreground" : "border border-border",
                  )}
                >
                  {m.done && <Check className="size-3.5 text-positive" strokeWidth={2.5} />}
                  {m.title}
                </span>
              ))}
            </div>

            <div className="mt-auto pt-7">
              <div className="mb-3 flex items-center justify-between text-[13px] text-muted-foreground">
                {p.lead_agent ? <AgentLabel agent={p.lead_agent} /> : <span />}
                <span>
                  {p.progress}%{p.due && ` · due ${formatDay(p.due)}`}
                </span>
              </div>
              <Progress value={p.progress} />
            </div>
          </Card>
        ))}
      </div>

      <SectionTitle>Tasks</SectionTitle>
      <div className="grid gap-3 md:grid-cols-3">
        {COLUMNS.map((col) => {
          const columnTasks = tasks.filter((t) => t.status === col.status);
          return (
            <Card key={col.status}>
              <CardHeader title={col.label} description={`${columnTasks.length} task${columnTasks.length === 1 ? "" : "s"}`} />
              <ul className="space-y-2 px-3 pb-3">
                {columnTasks.map((t) => (
                  <li key={t.id} className="flex items-start gap-3 rounded-[20px] bg-surface-raised px-4 py-3.5">
                    <div className="min-w-0 flex-1">
                      <p className={cn("text-sm font-medium leading-snug", t.status === "done" && "text-muted-foreground line-through")}>
                        {t.title}
                      </p>
                      <p className="mt-1 text-xs text-subtle-foreground">
                        {[t.project?.name, formatDay(t.due)].filter(Boolean).join(" · ")}
                      </p>
                    </div>
                    {t.proposed_by && <AgentMark agent={t.proposed_by} size="sm" />}
                  </li>
                ))}
              </ul>
            </Card>
          );
        })}
      </div>

    </PageTransition>
  );
}
