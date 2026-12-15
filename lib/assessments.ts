import { db, AssessmentRow } from "./supabase";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function loadAssessment(id: string): Promise<AssessmentRow | null> {
  if (!UUID.test(id)) return null;
  const { data } = await db().from("assessments").select("*").eq("id", id).single();
  return (data as AssessmentRow) ?? null;
}
