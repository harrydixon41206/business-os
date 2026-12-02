import type { Metadata } from "next";
import { Suspense } from "react";
import { AgentRoom } from "@/components/agent-room";
import { PageTransition } from "@/components/page-transition";
import { PageHeader, SampleDataNotice } from "@/components/ui";
import { getLatestConversation } from "@/lib/conversations";

export const metadata: Metadata = { title: "Agent Room" };

/** Loads Athena's latest saved conversation, then shows the room. */
async function Room() {
  const athena = await getLatestConversation("athena");
  return <AgentRoom athena={athena} />;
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
      <SampleDataNotice>
        Athena is live. The other advisers and the consultations are sample data until they are connected.
      </SampleDataNotice>
    </PageTransition>
  );
}
