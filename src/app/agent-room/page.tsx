import type { Metadata } from "next";
import { AgentRoom } from "@/components/agent-room";
import { PageHeader, SampleDataNotice } from "@/components/ui";

export const metadata: Metadata = { title: "Agent Room" };

export default function AgentRoomPage() {
  return (
    <>
      <PageHeader
        title="Agent Room"
        description="Talk to one adviser, or put a question to all five and see where they agree, where they don't, and why."
      />
      <AgentRoom />
      <SampleDataNotice />
    </>
  );
}
