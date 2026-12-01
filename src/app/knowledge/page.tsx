import type { Metadata } from "next";
import { Upload } from "lucide-react";
import { KnowledgeBrowser } from "@/components/knowledge-browser";
import { Button, PageHeader, SampleDataNotice } from "@/components/ui";
import { KNOWLEDGE } from "@/lib/sample-data";

export const metadata: Metadata = { title: "Knowledge" };

export default function KnowledgePage() {
  return (
    <>
      <PageHeader
        title="Knowledge"
        description="Documents, research, meeting notes and decisions. The advisers draw on everything here."
        action={
          <Button variant="secondary" disabled title="Arrives in milestone 6">
            <Upload className="size-4" /> Upload
          </Button>
        }
      />
      <KnowledgeBrowser items={KNOWLEDGE} />
      <SampleDataNotice />
    </>
  );
}
