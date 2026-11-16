"use client";

// Note: no .rule-dot here - the site-wide scroll reveal hides it until observed, and these rows render after mount.

import { useEffect, useMemo, useState } from "react";
import { ANGLES, BANDS, INDUSTRIES, questionsFor, type AngleId, type IndustryId, type Question } from "./framework";

// Answers: question id -> score 0/1/2, or "dk" (don't know yet). Kept only in this browser.
type Answer = 0 | 1 | 2 | "dk";
const KEY = "brightmere-scorecard-v1";

function load(): { ind: IndustryId; answers: Record<string, Answer> } | null {
  try {
    const raw = window.localStorage.getItem(KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function save(ind: IndustryId, answers: Record<string, Answer>) {
  try {
    window.localStorage.setItem(KEY, JSON.stringify({ ind, answers }));
  } catch {
    /* private window: answers just aren't remembered */
  }
}

function score(qs: Question[], answers: Record<string, Answer>, ind: IndustryId) {
  const weights = INDUSTRIES.find((i) => i.id === ind)!.weights;
  const angles = ANGLES.map((a) => {
    const aq = qs.filter((q) => q.angle === a.id);
    const done = aq.filter((q) => answers[q.id] !== undefined);
    const pts = done.reduce((s, q) => s + (answers[q.id] === "dk" ? 0 : (answers[q.id] as number)), 0);
    return {
      ...a,
      total: aq.length,
      answered: done.length,
      unknown: done.filter((q) => answers[q.id] === "dk").length,
      pct: done.length ? (pts / (2 * done.length)) * 100 : null,
      weight: weights[a.id] ?? 1,
    };
  });
  const scored = angles.filter((a) => a.pct !== null);
  const wsum = scored.reduce((s, a) => s + a.weight, 0);
  const overall = wsum ? scored.reduce((s, a) => s + a.weight * (a.pct as number), 0) / wsum : null;
  const flags = qs.flatMap((q) => {
    const a = answers[q.id];
    const opt = typeof a === "number" ? q.options.find((o) => o.score === a) : undefined;
    return opt?.flag ? [{ q, flag: opt.flag }] : [];
  });
  const asks = qs.filter((q) => answers[q.id] === "dk" || answers[q.id] === 0);
  const answered = qs.filter((q) => answers[q.id] !== undefined).length;
  return { angles, overall, flags, asks, answered };
}

const bandOf = (v: number) => BANDS.find((b) => v >= b.min)!;
const barColour = (v: number) => (v >= 75 ? "bg-coral" : v >= 55 ? "bg-mustard-deep" : "bg-[#b5533c]");

export default function Scorecard() {
  const [ind, setInd] = useState<IndustryId>("general");
  const [answers, setAnswers] = useState<Record<string, Answer>>({});
  const [ready, setReady] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const s = load();
    if (s) {
      setInd(s.ind);
      setAnswers(s.answers);
    }
    setReady(true);
  }, []);
  useEffect(() => {
    if (ready) save(ind, answers);
  }, [ind, answers, ready]);

  const qs = useMemo(() => questionsFor(ind), [ind]);
  const r = useMemo(() => score(qs, answers, ind), [qs, answers, ind]);
  const industry = INDUSTRIES.find((i) => i.id === ind)!;

  const set = (id: string, v: Answer) => setAnswers((a) => ({ ...a, [id]: v }));

  const summary = () => {
    const lines = [
      `Brightmere acquisition scorecard: ${industry.name}`,
      r.overall !== null ? `Overall ${Math.round(r.overall)}/100 (${bandOf(r.overall).name}), ${r.answered} of ${qs.length} questions answered` : "No answers yet",
      "",
      ...r.angles.map((a) => `${a.name}: ${a.pct === null ? "not scored" : `${Math.round(a.pct)}/100`}${a.unknown ? ` (${a.unknown} unknown)` : ""}`),
      "",
      "Red flags:",
      ...(r.flags.length ? r.flags.map((f) => `- ${f.flag}`) : ["- none"]),
      "",
      "Ask for:",
      ...(r.asks.length ? r.asks.map((q) => `- ${q.metric} Source: ${q.source}`) : ["- nothing outstanding"]),
      "",
      "brightmerehq.com/scorecard",
    ];
    return lines.join("\n");
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(summary());
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* clipboard blocked: the printable view still works */
    }
  };

  let n = 0;
  return (
    <div className="font-dm">
      {/* 1. Industry */}
      <section id="industry" className="px-6 md:px-8 py-20 md:py-24 scroll-mt-36 print:hidden">
        <div className="max-w-7xl mx-auto">
          <p className="text-[12px] tracking-[0.22em] uppercase text-slate">Step 1</p>
          <h2 className="mt-3 font-serif text-[34px] md:text-[48px] leading-[1.08] tracking-[-0.025em]">Pick the industry</h2>
          <p className="mt-4 text-slate text-[17px] max-w-2xl">
            Every industry gets the {questionsFor("general").length} core questions. The industry pack adds five more and
            changes how much each angle counts.
          </p>
          <div className="mt-10 grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {INDUSTRIES.map((i) => (
              <button
                key={i.id}
                type="button"
                onClick={() => setInd(i.id)}
                aria-pressed={ind === i.id}
                className={`text-left p-6 chamfer-sm border transition-colors ${
                  ind === i.id ? "bg-ink text-paper border-ink" : "bg-field border-transparent hover:border-ink/30"
                }`}
              >
                <span className="block font-serif text-[22px] tracking-[-0.01em]">{i.name}</span>
                <span className={`block mt-2 text-[14px] leading-snug ${ind === i.id ? "text-paper/70" : "text-slate"}`}>{i.examples}</span>
              </button>
            ))}
          </div>
          <p className="mt-6 text-[15px] text-ink/80">
            <b>{industry.name}:</b> {industry.note}{" "}
            {Object.keys(industry.weights).length > 0 && (
              <span className="text-slate">
                Weights:{" "}
                {ANGLES.filter((a) => industry.weights[a.id]).map((a) => `${a.name} ×${industry.weights[a.id]}`).join(", ")}; all
                others ×1.
              </span>
            )}
          </p>
        </div>
      </section>

      {/* 2. Questions + live score */}
      <section id="questions" className="px-6 md:px-8 pb-24 scroll-mt-36">
        <div className="max-w-7xl mx-auto grid lg:grid-cols-12 gap-10">
          <div className="lg:col-span-8 print:col-span-12">
            <p className="text-[12px] tracking-[0.22em] uppercase text-slate print:hidden">Step 2</p>
            <h2 className="mt-3 font-serif text-[34px] md:text-[48px] leading-[1.08] tracking-[-0.025em] print:hidden">Answer what you can</h2>
            <p className="mt-4 text-slate text-[17px] max-w-2xl print:hidden">
              Start with the information memorandum and a call with the owner, then come back once you have the data room.
              &ldquo;Don&apos;t know yet&rdquo; scores zero and goes on your data request list.
            </p>

            {ANGLES.map((a) => {
              const aq = qs.filter((q) => q.angle === a.id);
              if (!aq.length) return null;
              const sa = r.angles.find((x) => x.id === a.id)!;
              return (
                <div key={a.id} id={`angle-${a.id}`} className="mt-16 scroll-mt-36">
                  <div className="flex items-end justify-between gap-6 border-b border-ink pb-4">
                    <div>
                      <h3 className="font-serif text-[30px] md:text-[36px] tracking-[-0.02em] leading-tight">{a.name}</h3>
                      <p className="mt-1 text-slate">{a.ask}</p>
                    </div>
                    <p className="shrink-0 text-[14px] text-slate">
                      {sa.pct === null ? `${aq.length} questions` : `${Math.round(sa.pct)}/100`}
                    </p>
                  </div>
                  {aq.map((q) => {
                    n += 1;
                    const pack = !/^[A-Z]\d$/.test(q.id);
                    const a0 = answers[q.id];
                    return (
                      <article key={q.id} id={`q-${q.id}`} className="py-8 border-b border-dotted border-ink/45 break-inside-avoid">
                        <div className="flex items-start gap-4">
                          <span className="shrink-0 mt-1 text-[13px] text-slate tabular-nums w-7">{n}.</span>
                          <div className="flex-1 min-w-0">
                            <h4 className="font-serif text-[22px] md:text-[25px] leading-snug tracking-[-0.01em]">
                              {q.q}
                              {pack && <span className="ml-3 align-middle text-[11px] tracking-[0.16em] uppercase font-dm text-coral">{industry.name}</span>}
                            </h4>
                            <div className="mt-5 flex flex-wrap gap-2 print:hidden" role="radiogroup" aria-label={q.q}>
                              {q.options.map((o) => (
                                <button
                                  key={o.label}
                                  type="button"
                                  role="radio"
                                  aria-checked={a0 === o.score}
                                  onClick={() => set(q.id, o.score)}
                                  className={`px-4 py-2 rounded-full border text-[15px] text-left transition-colors ${
                                    a0 === o.score ? "bg-ink text-paper border-ink" : "border-ink/25 hover:border-ink"
                                  }`}
                                >
                                  {o.label} <span className={a0 === o.score ? "text-paper/60" : "text-slate"}>· {o.score}</span>
                                </button>
                              ))}
                              <button
                                type="button"
                                role="radio"
                                aria-checked={a0 === "dk"}
                                onClick={() => set(q.id, "dk")}
                                className={`px-4 py-2 rounded-full border border-dashed text-[15px] transition-colors ${
                                  a0 === "dk" ? "bg-moss border-ink" : "border-ink/35 hover:border-ink text-slate"
                                }`}
                              >
                                Don&apos;t know yet · 0
                              </button>
                            </div>
                            <p className="hidden print:block mt-3 text-[14px]">
                              Answer:{" "}
                              {a0 === undefined ? "not answered" : a0 === "dk" ? "Don't know yet (0)" : `${q.options.find((o) => o.score === a0)!.label} (${a0})`}
                            </p>
                            <dl className="mt-6 grid md:grid-cols-2 gap-x-8 gap-y-5 text-[15px] leading-relaxed">
                              <div>
                                <dt className="text-[11px] tracking-[0.2em] uppercase text-slate mb-1">Metric</dt>
                                <dd>{q.metric}</dd>
                              </div>
                              <div>
                                <dt className="text-[11px] tracking-[0.2em] uppercase text-slate mb-1">Where to get the data</dt>
                                <dd>{q.source}</dd>
                              </div>
                              <div className="md:col-span-2 bg-mist px-5 py-4 chamfer-sm">
                                <dt className="text-[11px] tracking-[0.2em] uppercase text-slate mb-1">How to calculate it</dt>
                                <dd>{q.calc}</dd>
                              </div>
                              <div className="md:col-span-2">
                                <dt className="text-[11px] tracking-[0.2em] uppercase text-slate mb-1">Why it matters</dt>
                                <dd className="text-ink/80">{q.why}</dd>
                              </div>
                            </dl>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              );
            })}
          </div>

          {/* live score */}
          <aside className="lg:col-span-4 print:hidden">
            <div className="lg:sticky lg:top-36 bg-ink text-paper chamfer p-7 md:p-8">
              <p className="text-[12px] tracking-[0.22em] uppercase text-mustard">Live score · {industry.name}</p>
              <p className="mt-4 display text-[64px] leading-none">{r.overall === null ? "-" : Math.round(r.overall)}</p>
              <p className="mt-2 text-paper/75 text-[15px]">
                {r.overall === null ? "Answer a question to start." : `${bandOf(r.overall).name}. ${r.answered} of ${qs.length} answered.`}
              </p>
              <ul className="mt-6 space-y-3">
                {r.angles.map((a) => (
                  <li key={a.id}>
                    <a href={`#angle-${a.id}`} className="block group">
                      <div className="flex justify-between text-[14px]">
                        <span className="group-hover:text-mustard">{a.name}</span>
                        <span className="tabular-nums text-paper/70">{a.pct === null ? `0/${a.total}` : Math.round(a.pct)}</span>
                      </div>
                      <div className="mt-1 h-1.5 bg-paper/15 rounded-full overflow-hidden">
                        <div className={`h-full ${a.pct === null ? "" : barColour(a.pct)}`} style={{ width: `${a.pct ?? 0}%` }} />
                      </div>
                    </a>
                  </li>
                ))}
              </ul>
              <p className="mt-6 text-[14px] text-paper/75">
                {r.flags.length} red flag{r.flags.length === 1 ? "" : "s"} · {r.asks.length} item{r.asks.length === 1 ? "" : "s"} to ask for
              </p>
              <a href="#results" className="inline-flex items-center gap-2 mt-6 px-5 py-2.5 rounded-full bg-paper text-ink text-[14px] hover:bg-mustard transition-colors">
                See the results <span className="text-coral">&rarr;</span>
              </a>
            </div>
          </aside>
        </div>
      </section>

      {/* 3. Results */}
      <section id="results" className="px-6 md:px-8 pb-24 md:pb-32 scroll-mt-36">
        <div className="max-w-7xl mx-auto bg-blush chamfer px-6 sm:px-10 md:px-16 py-14 md:py-20">
          <p className="text-[12px] tracking-[0.22em] uppercase text-slate">Step 3</p>
          <h2 className="mt-3 font-serif text-[34px] md:text-[48px] leading-[1.08] tracking-[-0.025em]">Results</h2>
          {r.overall === null ? (
            <p className="mt-6 text-slate text-[17px]">Answer some questions above and the results appear here.</p>
          ) : (
            <>
              <div className="mt-8 grid md:grid-cols-12 gap-10">
                <div className="md:col-span-4">
                  <p className="display text-[88px] leading-none">{Math.round(r.overall)}</p>
                  <p className="mt-3 font-serif text-[24px]">{bandOf(r.overall).name}</p>
                  <p className="mt-2 text-ink/75">{bandOf(r.overall).text}</p>
                  <p className="mt-4 text-[14px] text-slate">
                    {industry.name} · {r.answered} of {qs.length} questions answered · {r.angles.reduce((s, a) => s + a.unknown, 0)} unknown
                  </p>
                </div>
                <div className="md:col-span-8 space-y-4">
                  {r.angles.map((a) => (
                    <div key={a.id}>
                      <div className="flex justify-between text-[15px]">
                        <span>
                          {a.name} <span className="text-slate text-[13px]">×{a.weight}</span>
                        </span>
                        <span className="tabular-nums">{a.pct === null ? "not scored" : `${Math.round(a.pct)}/100`}</span>
                      </div>
                      <div className="mt-1.5 h-2.5 bg-ink/10 rounded-full overflow-hidden">
                        <div className={`h-full ${a.pct === null ? "" : barColour(a.pct)}`} style={{ width: `${a.pct ?? 0}%` }} />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="mt-14 grid lg:grid-cols-2 gap-12">
                <div>
                  <h3 className="font-serif text-[28px] tracking-[-0.015em]">Red flags</h3>
                  <p className="mt-2 text-slate text-[15px]">These stand on their own, whatever the overall score. Each one needs an answer before you agree a price.</p>
                  {r.flags.length ? (
                    <ul className="mt-5 border-t border-dotted border-ink/50">
                      {r.flags.map((f) => (
                        <li key={f.q.id} className="border-b border-dotted border-ink/45 py-4 text-[16px]">
                          <a href={`#q-${f.q.id}`} className="hover:text-coral">{f.flag}</a>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="mt-5 text-[16px]">None so far.</p>
                  )}
                </div>
                <div>
                  <h3 className="font-serif text-[28px] tracking-[-0.015em]">Your data request list</h3>
                  <p className="mt-2 text-slate text-[15px]">Every &ldquo;don&apos;t know&rdquo; and every zero, with the records that settle it.</p>
                  {r.asks.length ? (
                    <ul className="mt-5 border-t border-dotted border-ink/50">
                      {r.asks.map((q) => (
                        <li key={q.id} className="border-b border-dotted border-ink/45 py-4 text-[15px] leading-relaxed">
                          <a href={`#q-${q.id}`} className="font-medium hover:text-coral">{q.metric}</a>
                          <span className="block text-slate">{q.source}</span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="mt-5 text-[16px]">Nothing outstanding.</p>
                  )}
                </div>
              </div>
            </>
          )}
          <div className="mt-12 flex flex-wrap gap-3 print:hidden">
            <button type="button" onClick={copy} className="px-6 py-3 rounded-full bg-ink text-paper hover:bg-ink-soft transition-colors">
              {copied ? "Copied" : "Copy the summary"}
            </button>
            <button type="button" onClick={() => window.print()} className="px-6 py-3 rounded-full border border-ink hover:bg-paper transition-colors">
              Print or save as PDF
            </button>
            <button type="button" onClick={() => setAnswers({})} className="px-6 py-3 rounded-full text-slate hover:text-ink transition-colors">
              Clear answers
            </button>
          </div>
          <p className="mt-6 text-[13px] text-slate">Your answers stay in this browser. Nothing is sent to Brightmere.</p>
        </div>
      </section>
    </div>
  );
}
