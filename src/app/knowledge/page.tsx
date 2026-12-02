import type { Metadata } from "next";
import { Upload } from "lucide-react";
import { KnowledgeBrowser } from "@/components/knowledge-browser";
import { PageTransition } from "@/components/page-transition";
import { Button, PageHeader, SampleDataNotice } from "@/components/ui";
import { formatDay, getDecisions } from "@/lib/data";
import { KNOWLEDGE, type KnowledgeItem } from "@/lib/sample-data";

export const metadata: Metadata = { title: "Knowledge" };

export default async function KnowledgePage() {
  const decisions: KnowledgeItem[] = (await getDecisions()).map((d) => ({
    id: d.id,
    title: d.decision,
    kind: "Decision",
    excerpt: d.reasoning ?? "",
    updated: formatDay(d.decided_on) ?? "",
    tags: [],
  }));

  return (
    <PageTransition>
      <PageHeader
        title="Knowledge"
        description="Documents, research, meetings and decisions. The advisers draw on everything here."
        action={
          <Button variant="tonal" disabled title="Arrives in milestone 6">
            <Upload className="size-4" /> Upload
          </Button>
        }
      />
      <KnowledgeBrowser items={[...decisions, ...KNOWLEDGE]} />
      <SampleDataNotice>Decisions are real. Documents, research and meetings are sample data until uploads arrive (milestone 6).</SampleDataNotice>
    </PageTransition>
  );
}
