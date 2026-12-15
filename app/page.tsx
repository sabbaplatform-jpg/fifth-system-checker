import Checker, { PublicQuestion } from "@/components/Checker";
import { AREAS, QUESTIONS } from "@/lib/questions";

export default function Home({ searchParams }: { searchParams: { ref?: string } }) {
  // ?ref=covoro etc. lets partners share a tracked link; it is stored with the lead.
  const source = typeof searchParams.ref === "string" ? searchParams.ref.slice(0, 40) : "";

  // Only send what the questionnaire needs to the browser: no scores, gap text or remediation steps.
  const questions: PublicQuestion[] = QUESTIONS.map((q) => ({
    id: q.id,
    section: q.area === "profile" ? "About your business" : AREAS[q.area].name,
    text: q.text,
    help: q.help,
    options: q.options.map((o) => ({ value: o.value, label: o.label })),
  }));

  return <Checker questions={questions} source={source} />;
}
