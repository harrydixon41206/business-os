import type { Metadata } from "next";
import { AgentMark } from "@/components/agent-mark";
import { PageTransition } from "@/components/page-transition";
import { SignupsChart } from "@/components/signups-chart";
import { Card, CardHeader, PageHeader, Progress, SampleDataNotice, SectionTitle } from "@/components/ui";
import { agentTint, getAgent } from "@/lib/agents";
import { METRICS, OPPORTUNITIES, WEEKLY_SIGNUPS } from "@/lib/sample-data";
import { cn, formatGBP } from "@/lib/utils";

export const metadata: Metadata = { title: "Intelligence" };

const PROFIT_TARGET = 2000;
const CURRENT_PROFIT = 0;

export default function IntelligencePage() {
  return (
    <PageTransition>
      <PageHeader
        title="Intelligence"
        description="Performance, metrics and opportunities. Pre-launch, so the focus is demand."
      />

      {/* Headline metrics */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {METRICS.map((m, i) => (
          <Card key={m.label} className="animate-stagger p-6" style={{ "--i": i } as React.CSSProperties}>
            <p className="text-[13px] text-muted-foreground">{m.label}</p>
            <p className="mt-3 text-4xl font-normal tracking-tight tabular-nums">{m.value}</p>
            <p className={cn("mt-2 text-xs font-medium", m.trend === "up" ? "text-positive" : "text-subtle-foreground")}>
              {m.trend === "up" && "↑ "}
              {m.change}
            </p>
          </Card>
        ))}
      </div>

      <div className="mt-3 grid gap-3 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader title="Waitlist sign-ups per week" description="Last 8 weeks" />
          <div className="px-6 pb-6">
            <SignupsChart data={WEEKLY_SIGNUPS} />
          </div>
        </Card>

        <Card>
          <CardHeader title="Progress to target" description="Monthly operating profit" />
          <div className="px-6 pb-6">
            <p className="text-4xl font-normal tracking-tight tabular-nums">
              {formatGBP(CURRENT_PROFIT)}
              <span className="text-xl text-subtle-foreground"> / {formatGBP(PROFIT_TARGET)}</span>
            </p>
            <Progress value={(CURRENT_PROFIT / PROFIT_TARGET) * 100} className="mt-5" />
            <div className="mt-6 flex gap-3 rounded-[20px] bg-surface-raised p-4">
              <AgentMark agent="hermes" size="sm" />
              <p className="text-[13px] leading-relaxed text-muted-foreground">
                About <span className="font-semibold text-foreground">383 subscribers</span> at £7.99/month are
                needed, assuming £300 fixed monthly costs.
              </p>
            </div>
          </div>
        </Card>
      </div>

      <SectionTitle>Opportunities</SectionTitle>
      <div className="grid gap-3 md:grid-cols-3">
        {OPPORTUNITIES.map((o) => (
          <article key={o.title} className="rounded-[28px] p-6" style={{ backgroundColor: agentTint(o.agent, 12) }}>
            <div className="flex items-center gap-2.5 text-[13px] text-muted-foreground">
              <AgentMark agent={o.agent} size="sm" />
              Raised by {getAgent(o.agent).name}
            </div>
            <h3 className="mt-5 text-lg font-semibold">{o.title}</h3>
            <p className="mt-1.5 text-[14px] leading-relaxed text-muted-foreground">{o.detail}</p>
          </article>
        ))}
      </div>

      <SampleDataNotice />
    </PageTransition>
  );
}
