import { notFound, redirect } from "next/navigation";
import { score } from "@/lib/scoring";
import { reportUnlocked, paidEnabled } from "@/lib/supabase";
import { AREAS } from "@/lib/questions";
import { loadAssessment } from "@/lib/assessments";
import PrintButton from "@/components/PrintButton";

export const dynamic = "force-dynamic";

export default async function Report({ params }: { params: { id: string } }) {
  const row = await loadAssessment(params.id);
  if (!row) notFound();
  if (!reportUnlocked(row)) redirect(`/results/${row.id}`);
  const booking = process.env.NEXT_PUBLIC_BOOKING_URL || "mailto:hello@fifthsystem.com";
  const r = score(row.answers);
  const date = new Date(row.created_at).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });

  return (
    <>
    <section className="glass">
      <p className="eyebrow">Full readiness report · {date}</p>
      <h1>{row.company}</h1>
      <p className="lead">
        Overall score <b>{r.score}/100</b> ({r.band.label}) · Deadline risk <b>{r.deadlineRisk}</b>
      </p>
      <div className="noprint" style={{ marginBottom: 22 }}><PrintButton /></div>

      <h2>Scores by area</h2>
      <div className="bars">
        {r.areas.map((a) => (
          <div className="bar" key={a.id}>
            <span>{a.name}</span>
            <div className="track"><div className="fill" style={{ width: `${a.score}%` }} /></div>
            <b>{a.score}</b>
          </div>
        ))}
      </div>

      <h2 style={{ marginTop: 30 }}>Your action plan</h2>
      <p style={{ color: "var(--ink-2)", marginTop: 0 }}>
        Gaps are listed by impact on your readiness. Work from the top, and aim to finish testing at least six weeks
        before 1 July 2027.
      </p>
      {r.gaps.map((g, n) => (
        <div className="gap" key={g.id}>
          <span className="area">{n + 1} · {AREAS[g.area].name} · {g.impact} points</span>
          <h3>{g.gap}</h3>
          <p>{g.explain}</p>
          <ol className="steps">{g.fix.map((f) => <li key={f}>{f}</li>)}</ol>
        </div>
      ))}

      <h2 style={{ marginTop: 30 }}>Questions to ask service providers</h2>
      <ol className="steps">
        <li>Which connector or integration method do you support for our accounting system, and who builds it?</li>
        <li>How are rejected invoices reported to us, and how quickly can they be corrected and resent?</li>
        <li>How do we receive supplier e-invoices, and how do they reach our accounts payable process?</li>
        <li>What is included in your price: onboarding, testing support, training and ongoing support?</li>
        <li>What test environment will we have, and for how long before go-live?</li>
      </ol>

      <p className="fine">
        This report gives general readiness guidance based on the answers submitted on {date}. It is not tax or legal
        advice. Check requirements against current guidance from the UAE Ministry of Finance and Federal Tax Authority.
        {paidEnabled() && " The report fee is credited against Fifth System implementation work booked within 60 days."}
      </p>
    </section>

    <section className="cta noprint" style={{ marginTop: 18 }}>
      <h2>Want these gaps closed for you?</h2>
      <p>
        Fifth System takes UAE SMEs from readiness to go-live: data clean-up, mapping, testing, training and a managed
        cutover with your accredited provider.
      </p>
      <a className="btn" href={booking}>Book a readiness call →</a>
    </section>
    </>
  );
}
