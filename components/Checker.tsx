"use client";

import { useState } from "react";

export interface PublicQuestion {
  id: string;
  section: string;
  text: string;
  help?: string;
  options: { value: string; label: string }[];
}

type Stage = "intro" | "questions" | "details";

export default function Checker({ questions, source }: { questions: PublicQuestion[]; source: string }) {
  const [stage, setStage] = useState<Stage>("intro");
  const [i, setI] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [form, setForm] = useState({ name: "", email: "", company: "", website: "" });
  const [consent, setConsent] = useState(false);
  const [marketing, setMarketing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const q = questions[i];
  const total = questions.length;

  function choose(value: string) {
    setAnswers((a) => ({ ...a, [q.id]: value }));
    // Move on automatically after a short pause so the selection is visible.
    setTimeout(() => {
      if (i < total - 1) setI(i + 1);
      else setStage("details");
    }, 220);
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!consent) return setError("Please agree to the privacy terms to see your results.");
    setBusy(true);
    try {
      const res = await fetch("/api/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, answers, source, marketing }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Something went wrong");
      window.location.href = `/results/${data.id}`;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
      setBusy(false);
    }
  }

  if (stage === "intro") {
    return (
      <section className="glass">
        <p className="eyebrow">UAE e-invoicing · SME phase</p>
        <h1>Is your business ready for UAE e-invoicing?</h1>
        <p className="lead">
          Answer {total} quick questions to get your readiness score, your deadline risk and the three gaps most
          likely to hold you back. It takes about five minutes.
        </p>
        <button className="btn accent" onClick={() => setStage("questions")}>
          Start the check →
        </button>
        <div className="facts">
          <div className="fact"><b>31 Mar 2027</b><span>Appoint an accredited service provider</span></div>
          <div className="fact"><b>1 Jul 2027</b><span>Go-live for businesses under AED 50m</span></div>
          <div className="fact"><b>AED 5,000</b><span>Monthly penalty for not appointing on time</span></div>
        </div>
      </section>
    );
  }

  if (stage === "questions") {
    const selected = answers[q.id];
    return (
      <section className="glass">
        <div className="qmeta">
          <span>{q.section}</span>
          <span>{i + 1} of {total}</span>
        </div>
        <div className="progress"><div style={{ width: `${(i / total) * 100}%` }} /></div>
        <h2 className="qtext">{q.text}</h2>
        {q.help && <p className="qhelp">{q.help}</p>}
        <div className="options" role="radiogroup" aria-label={q.text}>
          {q.options.map((o) => (
            <button
              key={o.value}
              type="button"
              role="radio"
              aria-checked={selected === o.value}
              className={`option${selected === o.value ? " selected" : ""}`}
              onClick={() => choose(o.value)}
            >
              {o.label}
            </button>
          ))}
        </div>
        <div className="row">
          <button className="btn ghost" onClick={() => (i === 0 ? setStage("intro") : setI(i - 1))}>
            ← Back
          </button>
          {selected && i < total - 1 && (
            <button className="btn ghost" onClick={() => setI(i + 1)}>Next →</button>
          )}
        </div>
      </section>
    );
  }

  return (
    <section className="glass">
      <div className="progress"><div style={{ width: "100%" }} /></div>
      <p className="eyebrow">Last step</p>
      <h2>Where should we send your results?</h2>
      <p className="lead" style={{ fontSize: 15 }}>Your score appears on the next screen straight away.</p>
      <form onSubmit={submit}>
        <label className="field" htmlFor="name">Your name</label>
        <input id="name" className="input" required value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })} />
        <label className="field" htmlFor="email">Work email</label>
        <input id="email" type="email" className="input" required value={form.email}
          onChange={(e) => setForm({ ...form, email: e.target.value })} />
        <label className="field" htmlFor="company">Company</label>
        <input id="company" className="input" required value={form.company}
          onChange={(e) => setForm({ ...form, company: e.target.value })} />
        {/* Honeypot: real people never see or fill this */}
        <input className="hp" tabIndex={-1} autoComplete="off" aria-hidden="true" value={form.website}
          onChange={(e) => setForm({ ...form, website: e.target.value })} />
        <label className="check">
          <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
          <span>I agree that Fifth System stores my answers and contact details to show and send my results.</span>
        </label>
        <label className="check">
          <input type="checkbox" checked={marketing} onChange={(e) => setMarketing(e.target.checked)} />
          <span>Send me occasional e-invoicing updates. You can unsubscribe at any time.</span>
        </label>
        {error && <p className="error">{error}</p>}
        <div className="row">
          <button type="button" className="btn ghost" onClick={() => { setStage("questions"); setI(total - 1); }}>
            ← Back
          </button>
          <button className="btn accent" disabled={busy}>{busy ? "Scoring…" : "See my results →"}</button>
        </div>
      </form>
    </section>
  );
}
