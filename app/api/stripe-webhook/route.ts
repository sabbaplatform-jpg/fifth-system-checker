import { NextResponse } from "next/server";
import Stripe from "stripe";
import { db } from "@/lib/supabase";

// Stripe calls this after a successful payment. The signature check proves the call came from Stripe.
export async function POST(req: Request) {
  const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!);
  const signature = req.headers.get("stripe-signature");
  const raw = await req.text();

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(raw, signature!, process.env.STRIPE_WEBHOOK_SECRET!);
  } catch (err) {
    console.error("Webhook signature check failed", err);
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }

  if (event.type === "checkout.session.completed") {
    const session = event.data.object as Stripe.Checkout.Session;
    const id = session.metadata?.assessment_id;
    if (id && session.payment_status === "paid") {
      const { error } = await db()
        .from("assessments")
        .update({ paid: true, stripe_session_id: session.id })
        .eq("id", id);
      if (error) {
        console.error("Could not mark assessment as paid", error);
        return NextResponse.json({ error: "Update failed" }, { status: 500 }); // Stripe will retry
      }
    }
  }
  return NextResponse.json({ received: true });
}
