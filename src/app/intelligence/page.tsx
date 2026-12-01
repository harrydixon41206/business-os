import type { Metadata } from "next";
import { AgentMark } from "@/components/agent-mark";
import { SignupsChart } from "@/components/signups-chart";
import { Card, CardHeader, PageHeader, Progress, SampleDataNotice } from "@/components/ui";
import { getAgent } from "@/lib/agents";
import { METRICS, OPPORTUNITIES, WEEKLY_SIGNUPS } from "@/lib/sample-data";
import { cn, formatGBP } from "@/lib/utils";

export const metadata: Metadata = { title: "Intelligence" };

const PROFIT_TARGET = 2000;
const CURRENT_PROFIT = 0;

export default function IntelligencePage() {
  return (
    <>
      <PageHeader
        title="Intelligence"
        description="Performance, metrics and opportunities. Pre-launch, so the focus is demand signals."
      />

      {/* Headline metrics */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {METRICS.map((m) => (
          <Card key={m.label} className="px-5 py-5">
            <p className="text-[13px] text-muted-foreground">{m.label}</p>
            <p className="mt-2 font-serif text-3xl tracking-tight tabular-nums">{m.value}</p>
            <p className={cn("mt-1 text-xs", m.trend === "up" ? "text-positive" : "text-subtle-foreground")}>
              {m.trend === "up" && "↑ "}
              {m.change}
            </p>
          </Card>
        ))}
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader title="Waitlist sign-ups per week" description="Last 8 weeks" />
          <div className="px-5 pb-5">
            <SignupsChart data={WEEKLY_SIGNUPS} />
          </div>
        </Card>

        <Card>
          <CardHeader title="Progress to target" description="Monthly operating profit" />
          <div className="px-5 pb-5">
            <p className="font-serif text-3xl tracking-tight tabular-nums">
              {formatGBP(CURRENT_PROFIT)}
              <span className="text-lg text-subtle-foreground"> / {formatGBP(PROFIT_TARGET)}</span>
            </p>
            <Progress value={(CURRENT_PROFIT / PROFIT_TARGET) * 100} className="mt-4" />
            <p className="mt-4 text-[13px] leading-relaxed text-muted-foreground">
              Hermes estimates about <span className="text-foreground">383 subscribers</span> at £7.99/month
              are needed, assuming £300 fixed monthly costs.
            </p>
          </div>
        </Card>
      </div>

      <h2 className="mb-4 mt-12 font-serif text-2xl tracking-tight">Opportunities</h2>
      <div className="grid gap-4 md:grid-cols-3">
        {OPPORTUNITIES.map((o) => (
          <Card key={o.title} className="px-5 py-5">
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <AgentMark agent={o.agent} size="sm" />
              Raised by {getAgent(o.agent).name}
            </div>
            <h3 className="mt-3 text-[15px] font-medium">{o.title}</h3>
            <p className="mt-1 text-[14px] leading-relaxed text-muted-foreground">{o.detail}</p>
          </Card>
        ))}
      </div>

      <SampleDataNotice />
    </>
  );
}
