import { AREAS, AreaId, QUESTIONS, SCORED } from "./questions";

export type Answers = Record<string, string>;

export interface Gap {
  id: string;
  gap: string;
  explain: string;
  fix: string[];
  area: AreaId;
  impact: number; // points lost out of 100
}

export interface Result {
  score: number; // 0..100
  band: { label: string; tone: "good" | "warn" | "risk" | "high" };
  deadlineRisk: "Low" | "Medium" | "High";
  areas: { id: AreaId; name: string; score: number }[];
  gaps: Gap[]; // all gaps, worst first
  phase: "SME" | "Large business" | "Unknown";
}

const TOTAL_WEIGHT = SCORED.reduce((s, q) => s + q.weight, 0);

export function validate(answers: Answers): string | null {
  for (const q of QUESTIONS) {
    const a = answers[q.id];
    if (!a) return `Missing answer: ${q.id}`;
    if (!q.options.some((o) => o.value === a)) return `Invalid answer: ${q.id}`;
  }
  return null;
}

function optionScore(id: string, value: string): number {
  const q = QUESTIONS.find((x) => x.id === id)!;
  return q.options.find((o) => o.value === value)?.score ?? 0;
}

export function score(answers: Answers): Result {
  let earned = 0;
  const areaTotals: Record<string, { w: number; e: number }> = {};
  const gaps: Gap[] = [];

  for (const q of SCORED) {
    const s = optionScore(q.id, answers[q.id]);
    earned += q.weight * s;
    const a = (areaTotals[q.area] ??= { w: 0, e: 0 });
    a.w += q.weight;
    a.e += q.weight * s;
    if (s < 0.75 && q.gap) {
      gaps.push({
        id: q.id,
        gap: q.gap,
        explain: q.explain ?? "",
        fix: q.fix ?? [],
        area: q.area as AreaId,
        impact: Math.round(((q.weight * (1 - s)) / TOTAL_WEIGHT) * 100),
      });
    }
  }

  const total = Math.round((earned / TOTAL_WEIGHT) * 100);
  gaps.sort((a, b) => b.impact - a.impact);

  const band =
    total >= 80 ? { label: "On track", tone: "good" as const }
    : total >= 60 ? { label: "Needs work", tone: "warn" as const }
    : total >= 40 ? { label: "At risk", tone: "risk" as const }
    : { label: "High risk", tone: "high" as const };

  // Deadline risk: driven by provider status and go-live plan, not just the overall score.
  const asp = optionScore("asp", answers.asp);
  const plan = optionScore("golive_plan", answers.golive_plan);
  let deadlineRisk: Result["deadlineRisk"] = "Medium";
  if (asp === 0 && plan <= 0.2) deadlineRisk = "High";
  else if (total < 45) deadlineRisk = "High";
  else if (asp === 1 && plan >= 0.6 && total >= 70) deadlineRisk = "Low";

  const phase =
    answers.revenue === "under50" ? "SME" : answers.revenue === "over50" ? "Large business" : "Unknown";

  const areas = (Object.keys(AREAS) as AreaId[]).map((id) => ({
    id,
    name: AREAS[id].name,
    score: areaTotals[id] ? Math.round((areaTotals[id].e / areaTotals[id].w) * 100) : 0,
  }));

  return { score: total, band, deadlineRisk, areas, gaps, phase };
}
