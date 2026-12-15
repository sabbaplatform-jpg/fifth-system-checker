// Sends email through Resend (resend.com). Server-side only.
// If RESEND_API_KEY is not set, nothing is sent and the checker works as before.

type Gap = { gap: string; explain: string; fix: string[] };
type Area = { name: string; score: number };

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
  areas: Area[];
  fullReport: boolean; // true while the full report is free: send every gap with its steps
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
  const resultsLink = `${site}/results/${r.id}`;
  const reportLink = `${site}/report/${r.id}`;
  const link = r.fullReport ? reportLink : resultsLink;
  const firstName = r.name.split(/\s+/)[0];
  const shown = r.fullReport ? r.gaps : r.gaps.slice(0, 3);

  const areasHtml = r.fullReport
    ? `<p style="margin:22px 0 8px;font-weight:600">Scores by area</p><table role="presentation" style="width:100%;border-collapse:collapse">${r.areas
        .map(
          (a) => `<tr><td style="padding:5px 0;font-size:14px">${esc(a.name)}</td><td style="padding:5px 0;width:45%"><div style="background:#e5efec;border-radius:6px;height:8px"><div style="background:#14B88F;border-radius:6px;height:8px;width:${a.score}%"></div></div></td><td style="padding:5px 0 5px 10px;font-size:14px;font-weight:600;text-align:right;width:34px">${a.score}</td></tr>`,
        )
        .join("")}</table>`
    : "";

  const gapsHtml = !shown.length
    ? `<p style="margin:18px 0 0">No major gaps found from your answers. Keep testing and keep your provider details up to date.</p>`
    : r.fullReport
      ? `<p style="margin:24px 0 4px;font-weight:600">Your action plan</p><p style="margin:0 0 12px;font-size:14px;color:#4b5563">Gaps are listed by impact on your readiness. Work from the top, and aim to finish testing at least six weeks before 1 July 2027.</p>${shown
          .map(
            (g, i) => `<div style="border-top:1px solid #e5e7eb;padding:14px 0 4px"><p style="margin:0 0 4px;font-weight:600">${i + 1}. ${esc(g.gap)}</p><p style="margin:0 0 8px;font-size:14px;color:#4b5563">${esc(g.explain)}</p>${
              g.fix.length ? `<ol style="margin:0 0 6px;padding-left:20px;font-size:14px">${g.fix.map((f) => `<li style="margin:0 0 4px">${esc(f)}</li>`).join("")}</ol>` : ""
            }</div>`,
          )
          .join("")}`
      : `<p style="margin:18px 0 6px;font-weight:600">Your top ${shown.length} gap${shown.length === 1 ? "" : "s"}</p><ol style="padding-left:20px;margin:0">${shown
          .map((g) => `<li style="margin:0 0 8px">${esc(g.gap)}</li>`)
          .join("")}</ol>`;

  const leadHtml = shell(`
<p style="margin:0 0 12px">Hi ${esc(firstName)},</p>
<p style="margin:0 0 16px">Thanks for completing the UAE e-invoicing readiness check for ${esc(r.company)}.${r.fullReport ? " Your full readiness report is below." : ""}</p>
<p style="margin:0;font-size:32px;font-weight:700">${r.score}<span style="font-size:15px;color:#6b7280;font-weight:500"> / 100</span></p>
<p style="margin:4px 0 0">${esc(r.band)} · Deadline risk: <b>${esc(r.deadlineRisk)}</b></p>
${areasHtml}
${gapsHtml}
<p style="margin:22px 0 0"><a href="${link}" style="display:inline-block;background:#14B88F;color:#ffffff;text-decoration:none;padding:12px 18px;border-radius:10px;font-weight:600">${r.fullReport ? "Open your full report" : "View your results"}</a></p>
${r.fullReport ? `<p style="margin:10px 0 0;font-size:13px;color:#6b7280">You can save the report as a PDF from that page.</p>` : ""}
<p style="margin:18px 0 0">Want help closing these gaps? <a href="${esc(booking)}" style="color:#0f8a6c">Book a readiness call</a> or just reply to this email.</p>
<p style="margin:18px 0 0;font-size:12px;color:#6b7280">General readiness guidance based on your answers, not tax or legal advice. Check requirements against current UAE Ministry of Finance and FTA guidance.</p>`);

  const gapsText = shown.length
    ? r.fullReport
      ? `\nYour action plan:\n\n${shown
          .map((g, i) => `${i + 1}. ${g.gap}\n${g.explain}\n${g.fix.map((f) => `   - ${f}`).join("\n")}`)
          .join("\n\n")}\n`
      : `\nYour top gaps:\n${shown.map((g, i) => `${i + 1}. ${g.gap}`).join("\n")}\n`
    : "";
  const areasText = r.fullReport ? `\nScores by area:\n${r.areas.map((a) => `- ${a.name}: ${a.score}`).join("\n")}\n` : "";

  const leadText = `Hi ${firstName},

Thanks for completing the UAE e-invoicing readiness check for ${r.company}.

Score: ${r.score}/100 (${r.band}). Deadline risk: ${r.deadlineRisk}.
${areasText}${gapsText}
${r.fullReport ? "Open your full report" : "View your results"}: ${link}
Book a readiness call: ${booking}

Fifth System`;
  const top = r.gaps.slice(0, 3);

  const jobs: Promise<void>[] = [
    send(
      {
        from,
        to: [r.email],
        reply_to: replyTo,
        subject: r.fullReport ? `Your e-invoicing readiness report: ${r.score}/100` : `Your e-invoicing readiness score: ${r.score}/100`,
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

Full report: ${reportLink}`;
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
