// Sends email through Resend (resend.com). Server-side only.
// If RESEND_API_KEY is not set, nothing is sent and the checker works as before.

type Gap = { gap: string; explain: string };

interface ResultEmail {
  id: string;
  name: string;
  email: string;
  company: string;
  score: number;
  band: string;
  deadlineRisk: string;
  gaps: Gap[];
  source: string | null;
  marketing: boolean;
}

const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

async function send(payload: Record<string, unknown>, idempotencyKey: string) {
  const key = process.env.RESEND_API_KEY;
  if (!key) return;

  // Up to 3 attempts with a short backoff. The idempotency key stops a retry from sending twice.
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${key}`,
          "Content-Type": "application/json",
          "Idempotency-Key": idempotencyKey,
        },
        body: JSON.stringify(payload),
        cache: "no-store",
        signal: AbortSignal.timeout(8000),
      });
      if (res.ok) return;
      const body = await res.text();
      // 4xx errors (bad key, unverified domain, bad address) will not fix themselves on a retry.
      if (res.status < 500 && res.status !== 429) {
        console.error(`Resend rejected email (${res.status})`, body);
        return;
      }
      console.error(`Resend error (${res.status}), attempt ${attempt}`, body);
    } catch (err) {
      console.error(`Resend request failed, attempt ${attempt}`, err);
    }
    if (attempt < 3) await new Promise((r) => setTimeout(r, 400 * attempt));
  }
}

function shell(inner: string) {
  return `<!doctype html><html><body style="margin:0;background:#f3f7f6;font-family:Inter,Arial,sans-serif;color:#0B1220">
<div style="max-width:560px;margin:0 auto;padding:28px 20px">
<p style="font-weight:700;font-size:15px;margin:0 0 18px">Fifth System</p>
<div style="background:#ffffff;border-radius:14px;padding:26px">${inner}</div>
<p style="font-size:12px;color:#6b7280;margin:18px 4px 0">Fifth System · UAE e-invoicing readiness · fifthsystem.com</p>
</div></body></html>`;
}

export async function sendResultEmails(r: ResultEmail) {
  const from = process.env.EMAIL_FROM || "Fifth System <onboarding@resend.dev>";
  const replyTo = process.env.EMAIL_REPLY_TO || undefined;
  const site = process.env.NEXT_PUBLIC_SITE_URL || "https://check.fifthsystem.com";
  const booking = process.env.NEXT_PUBLIC_BOOKING_URL || "mailto:hello@fifthsystem.com";
  const link = `${site}/results/${r.id}`;
  const firstName = r.name.split(/\s+/)[0];
  const top = r.gaps.slice(0, 3);

  const gapsHtml = top.length
    ? `<p style="margin:18px 0 6px;font-weight:600">Your top ${top.length} gap${top.length === 1 ? "" : "s"}</p><ol style="padding-left:20px;margin:0">${top
        .map((g) => `<li style="margin:0 0 8px">${esc(g.gap)}</li>`)
        .join("")}</ol>`
    : `<p>No major gaps found from your answers.</p>`;

  const leadHtml = shell(`
<p style="margin:0 0 12px">Hi ${esc(firstName)},</p>
<p style="margin:0 0 16px">Thanks for completing the UAE e-invoicing readiness check for ${esc(r.company)}.</p>
<p style="margin:0;font-size:32px;font-weight:700">${r.score}<span style="font-size:15px;color:#6b7280;font-weight:500"> / 100</span></p>
<p style="margin:4px 0 0">${esc(r.band)} · Deadline risk: <b>${esc(r.deadlineRisk)}</b></p>
${gapsHtml}
<p style="margin:22px 0 0"><a href="${link}" style="display:inline-block;background:#14B88F;color:#ffffff;text-decoration:none;padding:12px 18px;border-radius:10px;font-weight:600">View your results</a></p>
<p style="margin:18px 0 0">Want help closing these gaps? <a href="${esc(booking)}" style="color:#0f8a6c">Book a readiness call</a> or just reply to this email.</p>`);

  const leadText = `Hi ${firstName},

Thanks for completing the UAE e-invoicing readiness check for ${r.company}.

Score: ${r.score}/100 (${r.band}). Deadline risk: ${r.deadlineRisk}.
${top.length ? `\nYour top gaps:\n${top.map((g, i) => `${i + 1}. ${g.gap}`).join("\n")}\n` : ""}
View your results: ${link}
Book a readiness call: ${booking}

Fifth System`;

  const jobs: Promise<void>[] = [
    send(
      {
        from,
        to: [r.email],
        reply_to: replyTo,
        subject: `Your e-invoicing readiness score: ${r.score}/100`,
        html: leadHtml,
        text: leadText,
      },
      `results-${r.id}`,
    ),
  ];

  const alertTo = process.env.LEAD_ALERT_EMAIL;
  if (alertTo) {
    const alertText = `New readiness check lead

Name: ${r.name}
Email: ${r.email}
Company: ${r.company}
Score: ${r.score}/100 (${r.band}), deadline risk ${r.deadlineRisk}
Top gaps: ${top.map((g) => g.gap).join("; ") || "none"}
Source: ${r.source || "direct"}
Marketing consent: ${r.marketing ? "yes" : "no"}

Results: ${link}`;
    jobs.push(
      send(
        {
          from,
          to: alertTo.split(",").map((s) => s.trim()).filter(Boolean),
          reply_to: r.email,
          subject: `New lead: ${r.company} scored ${r.score}/100`,
          text: alertText,
          html: shell(`<pre style="font-family:Inter,Arial,sans-serif;white-space:pre-wrap;margin:0">${esc(alertText)}</pre>`),
        },
        `lead-alert-${r.id}`,
      ),
    );
  }

  await Promise.allSettled(jobs);
}
