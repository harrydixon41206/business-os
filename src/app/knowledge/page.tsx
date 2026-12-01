import type { Metadata } from "next";
import { Upload } from "lucide-react";
import { KnowledgeBrowser } from "@/components/knowledge-browser";
import { PageTransition } from "@/components/page-transition";
import { Button, PageHeader, SampleDataNotice } from "@/components/ui";
import { KNOWLEDGE } from "@/lib/sample-data";

export const metadata: Metadata = { title: "Knowledge" };

export default function KnowledgePage() {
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
      <KnowledgeBrowser items={KNOWLEDGE} />
      <SampleDataNotice />
    </PageTransition>
  );
}
