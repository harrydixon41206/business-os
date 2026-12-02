/** GET /api/consultations/:id: the consultation's current state, for progress updates. */
import { getConsultation } from "@/lib/advisers/consultation";

export async function GET(_request: Request, ctx: RouteContext<"/api/consultations/[id]">) {
  const { id } = await ctx.params;
  const consultation = await getConsultation(id);
  if (!consultation) return Response.json({ error: "Consultation not found." }, { status: 404 });
  return Response.json({ consultation }, { headers: { "Cache-Control": "no-store" } });
}
