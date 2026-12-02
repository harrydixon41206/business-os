import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { AgentMark, AgentShape } from "@/components/agent-mark";
import { Greeting } from "@/components/greeting";
import { PageTransition } from "@/components/page-transition";
import { PriorityList } from "@/components/priority-list";
import { Card, CardHeader, Progress, SampleDataNotice } from "@/components/ui";
import { AGENTS, agentTint } from "@/lib/agents";
import { formatDay, getObjectives, getProfile, getTasks, getUndecidedConsultationCount } from "@/lib/data";
import { ACTIVITY } from "@/lib/sample-data";

/** Decorative composition of the five shapes, Pixel-wallpaper style. */
function HeroShapes() {
  const placements = [
    { agent: "athena", className: "left-[8%] top-[6%] size-28", delay: "0s" },
    { agent: "apollo", className: "left-[52%] top-0 size-20", delay: "-2s" },
    { agent: "hermes", className: "left-[38%] top-[44%] size-32", delay: "-4s" },
    { agent: "hephaestus", className: "left-[0%] top-[58%] size-16", delay: "-6s" },
    { agent: "ares", className: "left-[74%] top-[38%] size-14", delay: "-3s" },
  ] as const;

  return (
    <div aria-hidden className="relative hidden h-56 w-72 shrink-0 lg:block">
      {placements.map((p) => (
        <AgentShape
          key={p.agent}
          agent={p.agent}
          className={`animate-drift absolute ${p.className}`}
          style={{ animationDelay: p.delay }}
        />
      ))}
    </div>
  );
}

export default async function DashboardPage() {
  const [profile, objectives, tasks, undecided] = await Promise.all([
    getProfile(),
    getObjectives(),
    getTasks(),
    getUndecidedConsultationCount(),
  ]);
  const openTasks = tasks.filter((t) => t.status !== "done").length;
  const priorities = tasks.filter((t) => t.priority);
  const latestByAgent = Object.fromEntries(
    AGENTS.map((a) => [a.id, ACTIVITY.find((x) => x.agent === a.id)]),
  );

  return (
    <PageTransition>
      {/* Greeting */}
      <section className="mb-12 flex items-center justify-between gap-8">
        <div>
          <Greeting name={profile.owner_name} />
          <div className="mt-6 flex flex-wrap gap-2">
            <Link
              href="/projects"
              className="rounded-full bg-surface px-4 py-2 text-sm transition-colors hover:bg-surface-strong"
            >
              {openTasks} open task{openTasks === 1 ? "" : "s"}
            </Link>
            <Link
              href="/agent-room"
              className="rounded-full bg-surface px-4 py-2 text-sm transition-colors hover:bg-surface-strong"
            >
              {undecided > 0
                ? `${undecided} consultation${undecided === 1 ? "" : "s"} awaiting your decision`
                : "Consult your advisers"}
            </Link>
          </div>
        </div>
        <HeroShapes />
      </section>

      {/* The five advisers */}
      <section aria-label="Advisers" className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {AGENTS.map((a, i) => {
          const latest = latestByAgent[a.id];
          return (
            <Link
              key={a.id}
              href="/agent-room"
              className="animate-stagger group flex flex-col rounded-[28px] p-5 transition-[transform,box-shadow] duration-300 ease-[var(--ease-emphasized)] hover:-translate-y-1 hover:shadow-[0_12px_32px_-16px_rgba(0,0,0,0.25)]"
              style={{ backgroundColor: agentTint(a.id), "--i": i } as React.CSSProperties}
            >
              <AgentMark agent={a.id} size="lg" className="transition-transform duration-500 group-hover:rotate-12" />
              <p className="mt-5 text-base font-semibold">{a.name}</p>
              <p className="text-[13px] text-muted-foreground">{a.role}</p>
              {latest && (
                <p className="mt-4 text-[13px] leading-snug">
                  {latest.action[0].toUpperCase() + latest.action.slice(1)} {latest.subject}
                  <span className="block pt-1 text-subtle-foreground">{latest.when}</span>
                </p>
              )}
            </Link>
          );
        })}
      </section>

      <div className="animate-stagger mt-6 grid gap-6 lg:grid-cols-2" style={{ "--i": 5 } as React.CSSProperties}>
        <Card>
          <CardHeader
            title="Today"
            description={`${priorities.length} priorit${priorities.length === 1 ? "y" : "ies"}`}
          />
          <PriorityList tasks={priorities} />
        </Card>

        <Card>
          <CardHeader
            title="Objectives"
            action={
              <Link href="/projects" aria-label="View projects" className="rounded-full p-2 text-muted-foreground hover:bg-surface-strong hover:text-foreground">
                <ArrowRight className="size-4" />
              </Link>
            }
          />
          <ul className="space-y-2 px-3 pb-3">
            {objectives.map((o) => (
              <li key={o.id} className="rounded-[20px] bg-surface-raised px-4 py-4">
                <div className="flex items-baseline justify-between gap-4">
                  <p className="text-[15px] font-medium">{o.title}</p>
                  <span className="text-sm tabular-nums text-muted-foreground">{o.progress}%</span>
                </div>
                <p className="mb-3 mt-0.5 text-[13px] text-muted-foreground">
                  {o.measure}
                  {o.due && ` · by ${formatDay(o.due)}`}
                </p>
                <Progress value={o.progress} />
              </li>
            ))}
          </ul>
        </Card>
      </div>

      <SampleDataNotice>The latest activity on each adviser card is still sample data.</SampleDataNotice>
    </PageTransition>
  );
}
