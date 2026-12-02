import type { Metadata } from "next";
import { AgentMark } from "@/components/agent-mark";
import { PageTransition } from "@/components/page-transition";
import { Badge, Card, CardHeader, PageHeader } from "@/components/ui";
import { AGENTS, agentTint } from "@/lib/agents";
import { getProfile } from "@/lib/data";

export const metadata: Metadata = { title: "Settings" };

const INTEGRATIONS = [
  { name: "Anthropic API", purpose: "Powers the five advisers", milestone: "Milestone 3" },
  { name: "Supabase", purpose: "Database, sign-in and file storage", milestone: "Milestone 2" },
  { name: "Accounting software", purpose: "Financial data for Hermes", milestone: "Later" },
  { name: "Stripe", purpose: "Subscription revenue for the Career Platform", milestone: "Later" },
];

export default async function SettingsPage() {
  const profile = await getProfile();

  return (
    <PageTransition>
      <PageHeader title="Settings" description="Business information, advisers, permissions and integrations." />

      <div className="space-y-3">
        <Card>
          <CardHeader title="Business information" description="Shared with every adviser as context" />
          <dl className="grid gap-2 px-3 pb-3 sm:grid-cols-2">
            {[
              ["Business", profile.business_name],
              ["Stage", profile.stage],
              ["Description", profile.one_liner],
              ["Goal", profile.goal],
            ].map(([label, value]) => (
              <div key={label} className="rounded-[20px] bg-surface-raised px-4 py-3.5">
                <dt className="text-xs text-subtle-foreground">{label}</dt>
                <dd className="mt-0.5 text-[15px]">{value}</dd>
              </div>
            ))}
          </dl>
        </Card>

        <Card>
          <CardHeader title="Advisers" description="Identity and focus. Prompts and models become configurable later." />
          <ul className="grid gap-2 px-3 pb-3 md:grid-cols-2">
            {AGENTS.map((a) => (
              <li key={a.id} className="flex items-start gap-4 rounded-[24px] p-5" style={{ backgroundColor: agentTint(a.id, 12) }}>
                <AgentMark agent={a.id} size="lg" />
                <div className="min-w-0 flex-1">
                  <p className="text-base font-semibold">
                    {a.name} <span className="font-normal text-muted-foreground">· {a.role}</span>
                  </p>
                  <p className="mt-1 text-[14px] text-muted-foreground">{a.style}</p>
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {a.focus.map((f) => (
                      <Badge key={f} tone="raised">
                        {f}
                      </Badge>
                    ))}
                  </div>
                  <p className="mt-3 text-xs text-subtle-foreground">Model: Claude Opus 5.5</p>
                </div>
              </li>
            ))}
          </ul>
        </Card>

        <Card>
          <CardHeader title="Permissions" />
          <div className="mx-3 mb-3 flex flex-wrap items-center justify-between gap-4 rounded-[20px] bg-surface-raised px-4 py-4">
            <div>
              <p className="text-[15px] font-medium">Advisers propose, you approve</p>
              <p className="mt-0.5 text-[13px] text-muted-foreground">
                Advisers can suggest tasks and changes but never edit your data directly.
              </p>
            </div>
            {/* Visual-only switch for the prototype */}
            <span aria-label="On" className="inline-flex h-8 w-13 items-center rounded-full bg-foreground p-1">
              <span className="ml-auto size-6 rounded-full bg-background" />
            </span>
          </div>
        </Card>

        <Card>
          <CardHeader title="Integrations" />
          <ul className="space-y-2 px-3 pb-3">
            {INTEGRATIONS.map((i) => (
              <li key={i.name} className="flex items-center justify-between gap-4 rounded-[20px] bg-surface-raised px-4 py-3.5">
                <div>
                  <p className="text-[15px] font-medium">{i.name}</p>
                  <p className="text-[13px] text-muted-foreground">{i.purpose}</p>
                </div>
                <Badge>{i.milestone}</Badge>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </PageTransition>
  );
}
