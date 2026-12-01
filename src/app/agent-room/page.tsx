import type { Metadata } from "next";
import { AgentRoom } from "@/components/agent-room";
import { PageTransition } from "@/components/page-transition";
import { PageHeader, SampleDataNotice } from "@/components/ui";

export const metadata: Metadata = { title: "Agent Room" };

export default function AgentRoomPage() {
  return (
    <PageTransition>
      <PageHeader
        title="Agent Room"
        description="Talk to one adviser, or ask all five and see where they agree, where they don't, and why."
      />
      <AgentRoom />
      <SampleDataNotice />
    </PageTransition>
  );
}
