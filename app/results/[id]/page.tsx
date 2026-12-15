import { notFound } from "next/navigation";
import { paidEnabled, reportUnlocked } from "@/lib/supabase";
import { loadAssessment } from "@/lib/assessments";
import { score } from "@/lib/scoring";
import { AREAS } from "@/lib/questions";

export const dynamic = "force-dynamic";
const TONE_COLOUR = { good: "#059669", warn: "#d97706", risk: "#ea580c", high: "#dc2626" };

export default async function Results({ params, searchParams }: { params: { id: string }; searchParams: { paid?: string } }) {
  const row = await loadAssessment(params.id);
  if (!row) notFound();
  const r = score(row.answers);
  const top = r.gaps.slice(0, 3);
  const booking = process.env.NEXT_PUBLIC_BOOKING_URL || "mailto:hello@fifthsystem.com";
  const price = process.env.REPORT_PRICE_AED || "249";
  const colour = TONE_COLOUR[r.band.tone];

  return (
    <>
      <section className="glass">
        <p className="eyebrow">Your readiness results · {row.company}</p>
        <div className="score">
          <div className="dial" style={{ background: `conic-gradient(${colour} ${r.score * 3.6}deg, #eaf6f2 0deg)` }}>
            <div>
              <span><b>{r.score}</b><br /><small>out of 100</small></span>
            </div>
          </div>
          <div style={{ flex: "1 1 260px", minWidth: 0 }}>
            <span className={`pill tone-${r.band.tone}`}>{r.band.label}</span>
            <h1 style={{ fontSize: 30, margin: "10px 0 6px" }}>
              {r.band.tone === "good" ? "You’re in good shape." : "You have gaps to close before the deadline."}
            </h1>
            <p style={{ margin: 0, color: "var(--ink-2)" }}>
              Deadline risk: <b>{r.deadlineRisk}</b>
              {r.phase === "SME" && " · Go-live due 1 July 2027"}
            </p>
          </div>
        </div>
        {r.phase === "Large business" && (
          <p className="gap" style={{ marginTop: 18 }}>
            Businesses with revenue of AED 50 million or more are in the first phase, with a go-live date of
            1 January 2027. If you have not started, treat every gap below as urgent.
          </p>
        )}
      </section>

      <section className="glass" style={{ marginTop: 18 }}>
        <h2>Your top {top.length} gaps</h2>
        {top.length === 0 && <p>No major gaps found from your answers. Keep testing and keep your provider details up to date.</p>}
        {top.map((g) => (
          <div className="gap" key={g.id}>
            <span className="area">{AREAS[g.area].name}</span>
            <h3>{g.gap}</h3>
            <p>{g.explain}</p>
          </div>
        ))}
        {r.gaps.length > 3 && (
          <p style={{ fontSize: 14, color: "var(--muted)", marginTop: 14 }}>
            We found {r.gaps.length - 3} more gap{r.gaps.length - 3 === 1 ? "" : "s"} in your answers
            {reportUnlocked(row) ? ": all of them are in your full report, with steps to fix each one." : "."}
          </p>
        )}

        {paidEnabled() && !row.paid && (
          <form action="/api/checkout" method="POST" className="noprint" style={{ marginTop: 18 }}>
            <input type="hidden" name="id" value={row.id} />
            <button className="btn">Unlock the full report · AED {price}</button>
            <p style={{ fontSize: 13, color: "var(--muted)" }}>
              Every gap with step-by-step fixes, scores by area and a shareable PDF. The fee is credited against
              any implementation work booked within 60 days.
            </p>
          </form>
        )}
        {reportUnlocked(row) && (
          <p style={{ marginTop: 18 }}>
            <a className="btn" href={`/report/${row.id}`}>Open your full report →</a>
          </p>
        )}
        {searchParams.paid === "1" && !row.paid && (
          <p style={{ fontSize: 14 }}>Payment received. Your report is being unlocked: refresh this page in a few seconds.</p>
        )}
      </section>

      <section className="cta noprint">
        <h2>Want these gaps closed for you?</h2>
        <p>
          Fifth System takes UAE SMEs from readiness to go-live: data clean-up, mapping, testing, training and a managed
          cutover with your accredited provider. Start with a readiness check, credited in full against your go-live project.
        </p>
        <a className="btn" href={booking}>Book a readiness check →</a>
      </section>
    </>
  );
}
