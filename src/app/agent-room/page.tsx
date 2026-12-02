import type { Metadata } from "next";
import { Suspense } from "react";
import { AgentRoom } from "@/components/agent-room";
import { PageTransition } from "@/components/page-transition";
import { PageHeader } from "@/components/ui";
import { AGENTS, type AgentId } from "@/lib/agents";
import { getConsultations } from "@/lib/advisers/consultation";
import { getLatestConversation, type Conversation } from "@/lib/conversations";

export const metadata: Metadata = { title: "Agent Room" };

/** Loads each adviser's latest saved conversation and the consultations, then shows the room. */
async function Room() {
  const [conversations, consultations] = await Promise.all([
    Promise.all(AGENTS.map((a) => getLatestConversation(a.id))),
    getConsultations(),
  ]);
  const saved = Object.fromEntries(AGENTS.map((a, i) => [a.id, conversations[i]])) as Record<
    AgentId,
    Conversation | null
  >;
  return <AgentRoom saved={saved} consultations={consultations} />;
}

function RoomSkeleton() {
  return (
    <div className="grid gap-6 lg:grid-cols-[260px_1fr]" aria-busy="true" aria-label="Loading">
      <div className="h-80 rounded-[24px] bg-surface" />
      <div className="h-[600px] rounded-[32px] bg-surface" />
    </div>
  );
}

export default function AgentRoomPage() {
  return (
    <PageTransition>
      <PageHeader
        title="Agent Room"
        description="Talk to one adviser, or ask all five and see where they agree, where they don't, and why."
      />
      <Suspense fallback={<RoomSkeleton />}>
        <Room />
      </Suspense>
    </PageTransition>
  );
}
