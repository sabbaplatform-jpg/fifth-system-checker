import { score, validate } from "../lib/scoring";
import { QUESTIONS } from "../lib/questions";

function answersWith(pick: (i: number, n: number) => number) {
  const a: Record<string, string> = {};
  for (const q of QUESTIONS) a[q.id] = q.options[pick(0, q.options.length)].value;
  return a;
}
const best = answersWith(() => 0);
const worst = answersWith((_, n) => n - 1);
let ok = true;
const check = (name: string, cond: boolean) => { console.log((cond ? "PASS " : "FAIL ") + name); ok &&= cond; };

check("validate accepts a full set", validate(best) === null);
check("validate rejects a missing answer", validate({}) !== null);
const b = score(best), w = score(worst);
check(`best answers score 100 (got ${b.score})`, b.score === 100);
check(`best band On track, risk Low (got ${b.band.label}/${b.deadlineRisk})`, b.band.label === "On track" && b.deadlineRisk === "Low");
check(`worst answers score low (got ${w.score})`, w.score <= 10);
check(`worst band High risk, risk High (got ${w.band.label}/${w.deadlineRisk})`, w.band.label === "High risk" && w.deadlineRisk === "High");
check(`worst has gaps sorted by impact (${w.gaps.length})`, w.gaps.length > 3 && w.gaps.every((g, i, a) => i === 0 || a[i - 1].impact >= g.impact));
check("five areas scored", b.areas.length === 5 && b.areas.every((a) => a.score === 100));
const typical = { ...best, asp: "shortlist", customer_trn: "most", golive_plan: "deadline", owner: "busy", connector: "unsure" };
const t = score(typical);
console.log(`typical SME: ${t.score}/100 ${t.band.label}, risk ${t.deadlineRisk}, top gaps: ${t.gaps.slice(0, 3).map((g) => g.gap).join(" | ")}`);
process.exit(ok ? 0 : 1);
