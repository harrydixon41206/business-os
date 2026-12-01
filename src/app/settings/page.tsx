import type { Metadata } from "next";
import { AgentMark } from "@/components/agent-mark";
import { Badge, Card, CardHeader, PageHeader } from "@/components/ui";
import { AGENTS } from "@/lib/agents";
import { BUSINESS } from "@/lib/sample-data";

export const metadata: Metadata = { title: "Settings" };

const INTEGRATIONS = [
  { name: "Anthropic API", purpose: "Powers the five advisers", milestone: "Milestone 3" },
  { name: "Supabase", purpose: "Database, sign-in and file storage", milestone: "Milestone 2" },
  { name: "Accounting software", purpose: "Financial data for Hermes", milestone: "Later" },
  { name: "Stripe", purpose: "Subscription revenue for the Career Platform", milestone: "Later" },
];

export default function SettingsPage() {
  return (
    <>
      <PageHeader title="Settings" description="Business information, advisers, permissions and integrations." />

      <div className="space-y-6">
        <Card>
          <CardHeader title="Business information" description="Shared with every adviser as context" />
          <dl className="grid gap-x-8 gap-y-4 px-5 pb-5 sm:grid-cols-2">
            {[
              ["Business", BUSINESS.name],
              ["Stage", BUSINESS.stage],
              ["Description", BUSINESS.oneLiner],
              ["Goal", BUSINESS.target],
            ].map(([label, value]) => (
              <div key={label}>
                <dt className="text-xs text-subtle-foreground">{label}</dt>
                <dd className="mt-0.5 text-[15px]">{value}</dd>
              </div>
            ))}
          </dl>
        </Card>

        <Card>
          <CardHeader title="Advisers" description="Identity and focus. Prompts and models become configurable later." />
          <ul className="divide-y divide-border">
            {AGENTS.map((a) => (
              <li key={a.id} className="flex flex-wrap items-start gap-4 px-5 py-4">
                <AgentMark agent={a.id} size="lg" />
                <div className="min-w-0 flex-1">
                  <p className="text-[15px] font-medium tracking-wide">
                    {a.name.toUpperCase()} <span className="font-normal text-muted-foreground">· {a.role}</span>
                  </p>
                  <p className="mt-1 text-[14px] text-muted-foreground">{a.style}</p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {a.focus.map((f) => (
                      <Badge key={f}>{f}</Badge>
                    ))}
                  </div>
                </div>
                <Badge tone="accent">Claude Opus 5.5</Badge>
              </li>
            ))}
          </ul>
        </Card>

        <Card>
          <CardHeader title="Permissions" />
          <div className="flex flex-wrap items-center justify-between gap-4 px-5 pb-5">
            <div>
              <p className="text-[15px]">Advisers propose, you approve</p>
              <p className="mt-0.5 text-[13px] text-muted-foreground">
                Advisers can suggest tasks and changes but never edit your data directly.
              </p>
            </div>
            <Badge tone="positive">On</Badge>
          </div>
        </Card>

        <Card>
          <CardHeader title="Integrations" />
          <ul className="divide-y divide-border">
            {INTEGRATIONS.map((i) => (
              <li key={i.name} className="flex items-center justify-between gap-4 px-5 py-3.5">
                <div>
                  <p className="text-[15px]">{i.name}</p>
                  <p className="text-[13px] text-muted-foreground">{i.purpose}</p>
                </div>
                <span className="text-xs text-subtle-foreground">{i.milestone}</span>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </>
  );
}
