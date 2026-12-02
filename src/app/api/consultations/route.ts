/**
 * POST /api/consultations
 *
 * Creates a consultation and starts it running in the background. Returns
 * straight away; the Agent Room then checks progress every couple of seconds
 * (GET /api/consultations/:id). It keeps running if the page is closed.
 */
import { after } from "next/server";
import { isLive } from "@/lib/advisers/prompts";
import { createConsultation, runConsultation } from "@/lib/advisers/consultation";

const MAX_LENGTH = 20_000;

export async function POST(request: Request) {
  if (!process.env.ANTHROPIC_API_KEY) {
    return Response.json(
      { error: 'ANTHROPIC_API_KEY is missing. Add it to .env.local, then restart "npm run dev".' },
      { status: 500 },
    );
  }

  const body = (await request.json().catch(() => null)) as {
    question?: string;
    brief?: string | null;
    originAgent?: string | null;
  } | null;
  const question = body?.question?.trim() ?? "";
  const brief = body?.brief?.trim() || null;
  const originAgent = body?.originAgent && isLive(body.originAgent) ? body.originAgent : null;
  if (!question || question.length > MAX_LENGTH || (brief?.length ?? 0) > MAX_LENGTH) {
    return Response.json({ error: "Write a question (up to 20,000 characters)." }, { status: 400 });
  }

  const consultation = await createConsultation({ question, brief, originAgent });
  // Runs after the response has been sent.
  after(() => runConsultation(consultation.id));
  return Response.json({ consultation });
}
