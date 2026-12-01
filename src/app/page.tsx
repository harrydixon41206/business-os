import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { AgentMark } from "@/components/agent-mark";
import { PriorityList } from "@/components/priority-list";
import { Badge, Card, CardHeader, PageHeader, Progress, SampleDataNotice } from "@/components/ui";
import { getAgent } from "@/lib/agents";
import { ACTIVITY, BUSINESS, OBJECTIVES, PRIORITIES, TASKS } from "@/lib/sample-data";

export default function DashboardPage() {
  const openTasks = TASKS.filter((t) => t.status !== "done");

  return (
    <>
      <PageHeader
        eyebrow={BUSINESS.today}
        title="Good morning."
        description={`${BUSINESS.name} · ${BUSINESS.stage}. Working towards ${BUSINESS.target}.`}
      />

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Priorities */}
        <Card className="lg:col-span-2">
          <CardHeader title="Today's priorities" description="Three things that matter most today" />
          <PriorityList initial={PRIORITIES} />
        </Card>

        {/* Recent agent activity */}
        <Card>
          <CardHeader
            title="Agent activity"
            action={
              <Link href="/agent-room" className="text-[13px] text-muted-foreground hover:text-foreground">
                Open room
              </Link>
            }
          />
          <ul className="space-y-4 px-5 pb-5">
            {ACTIVITY.map((a) => (
              <li key={a.id} className="flex gap-3">
                <AgentMark agent={a.agent} size="sm" className="mt-0.5" />
                <div className="text-[13px] leading-snug">
                  <span className="font-medium">{getAgent(a.agent).name}</span>{" "}
                  <span className="text-muted-foreground">{a.action}</span> {a.subject}
                  <p className="mt-0.5 text-subtle-foreground">{a.when}</p>
                </div>
              </li>
            ))}
          </ul>
        </Card>

        {/* Objectives */}
        <Card className="lg:col-span-2">
          <CardHeader title="Active objectives" />
          <ul className="divide-y divide-border">
            {OBJECTIVES.map((o) => (
              <li key={o.id} className="grid gap-3 px-5 py-4 sm:grid-cols-[1fr_180px] sm:items-center">
                <div>
                  <p className="text-[15px]">{o.title}</p>
                  <p className="mt-0.5 text-[13px] text-muted-foreground">
                    {o.measure} · by {o.due}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <Progress value={o.progress} />
                  <span className="w-9 text-right text-[13px] tabular-nums text-muted-foreground">
                    {o.progress}%
                  </span>
                </div>
              </li>
            ))}
          </ul>
        </Card>

        {/* Outstanding tasks */}
        <Card>
          <CardHeader
            title="Outstanding tasks"
            description={`${openTasks.length} open`}
            action={
              <Link href="/projects" aria-label="All tasks" className="text-muted-foreground hover:text-foreground">
                <ArrowUpRight className="size-4" />
              </Link>
            }
          />
          <ul className="space-y-3 px-5 pb-5">
            {openTasks.map((t) => (
              <li key={t.id} className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-[13px] leading-snug">{t.title}</p>
                  <p className="mt-0.5 text-xs text-subtle-foreground">{t.project}</p>
                </div>
                <Badge tone={t.status === "in-progress" ? "accent" : "neutral"}>{t.due}</Badge>
              </li>
            ))}
          </ul>
        </Card>
      </div>

      <SampleDataNotice />
    </>
  );
}
