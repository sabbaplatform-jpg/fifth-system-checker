import { NextResponse } from "next/server";
import Stripe from "stripe";
import { db, paidEnabled } from "@/lib/supabase";

export async function POST(req: Request) {
  if (!paidEnabled()) return NextResponse.json({ error: "Not available" }, { status: 404 });

  const form = await req.formData();
  const id = String(form.get("id") ?? "");
  const { data: row } = await db().from("assessments").select("id,email,company,paid").eq("id", id).single();
  if (!row) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const site = process.env.NEXT_PUBLIC_SITE_URL || new URL(req.url).origin;
  if (row.paid) return NextResponse.redirect(`${site}/report/${id}`, 303);

  const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!);
  const amount = Number(process.env.REPORT_PRICE_AED || "249") * 100; // AED in fils

  const session = await stripe.checkout.sessions.create({
    mode: "payment",
    customer_email: row.email,
    client_reference_id: id,
    metadata: { assessment_id: id },
    line_items: [
      {
        quantity: 1,
        price_data: {
          currency: "aed",
          unit_amount: amount,
          product_data: {
            name: "UAE E-Invoicing Full Readiness Report",
            description: `For ${row.company}. Credited against implementation work booked within 60 days.`,
          },
        },
      },
    ],
    success_url: `${site}/results/${id}?paid=1`,
    cancel_url: `${site}/results/${id}`,
  });

  return NextResponse.redirect(session.url!, 303);
}
