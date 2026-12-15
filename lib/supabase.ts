import { createClient, SupabaseClient } from "@supabase/supabase-js";

// Server-side only. Uses the service role key, so never import this into a client component.
let client: SupabaseClient | null = null;

export function db(): SupabaseClient {
  if (!client) {
    const url = process.env.SUPABASE_URL;
    const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!url || !key) throw new Error("Supabase environment variables are not set");
    client = createClient(url, key, {
      auth: { persistSession: false },
      // Next.js caches fetch() in server components by default; results and payment status must always be fresh.
      global: { fetch: (input, init) => fetch(input, { ...init, cache: "no-store" }) },
    });
  }
  return client;
}

export interface AssessmentRow {
  id: string;
  created_at: string;
  name: string;
  email: string;
  company: string;
  answers: Record<string, string>;
  score: number;
  band: string;
  deadline_risk: string;
  paid: boolean;
  source: string | null;
}

export const paidEnabled = () => process.env.PAID_ENABLED === "true";

// While paid mode is off, the full report is free for everyone. Once it is on, only paid reports unlock.
export const reportUnlocked = (row: { paid: boolean }) => row.paid || !paidEnabled();
