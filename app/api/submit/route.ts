import { NextResponse } from "next/server";
import { db, paidEnabled } from "@/lib/supabase";
import { score, validate } from "@/lib/scoring";
import { sendResultEmails } from "@/lib/email";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export async function POST(req: Request) {
  let body: any;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  // Honeypot filled in: a bot, so store nothing.
  if (body.website) return NextResponse.json({ error: "Invalid request" }, { status: 400 });

  const name = String(body.name ?? "").trim().slice(0, 120);
  const email = String(body.email ?? "").trim().toLowerCase().slice(0, 200);
  const company = String(body.company ?? "").trim().slice(0, 160);
  if (!name || !company || !EMAIL.test(email)) {
    return NextResponse.json({ error: "Please enter your name, a valid email and your company." }, { status: 400 });
  }

  const answers = body.answers ?? {};
  const invalid = validate(answers);
  if (invalid) return NextResponse.json({ error: "Please answer every question." }, { status: 400 });

  // Scored on the server so results cannot be tampered with in the browser.
  const result = score(answers);

  const { data, error } = await db()
    .from("assessments")
    .insert({
      name,
      email,
      company,
      answers,
      score: result.score,
      band: result.band.label,
      deadline_risk: result.deadlineRisk,
      source: body.source ? String(body.source).slice(0, 40) : null,
      consent_marketing: Boolean(body.marketing),
    })
    .select("id")
    .single();

  if (error || !data) {
    console.error("Supabase insert failed", error);
    return NextResponse.json({ error: "We couldn’t save your results. Please try again." }, { status: 500 });
  }
  // Email the results link to the lead and alert Fifth System. A failed email never blocks the results page.
  try {
    await sendResultEmails({
      id: data.id,
      name,
      email,
      company,
      score: result.score,
      band: result.band.label,
      deadlineRisk: result.deadlineRisk,
      gaps: result.gaps,
      source: body.source ? String(body.source).slice(0, 40) : null,
      marketing: Boolean(body.marketing),
      areas: result.areas,
      fullReport: !paidEnabled(),
    });
  } catch (err) {
    console.error("Result emails failed", err);
  }

  return NextResponse.json({ id: data.id });
}
