"use client";

// Note: no .rule-dot here - the site-wide scroll reveal hides it until observed, and these rows render after mount.

import { useEffect, useMemo, useState } from "react";
import { ANGLES, bandOf, BEYOND_FDD, INDUSTRIES, questionsFor, ROLES, score, STAGES, type Answer, type IndustryId } from "./framework";

// Answers are kept in this browser. The results unlock once the scorer leaves their details,
// which the API emails back to them (and to Lu as a lead).
const KEY = "brightmere-scorecard-v1";
type Contact = { name: string; email: string; org: string; role: string; stage: string; news: boolean };
const NO_CONTACT: Contact = { name: "", email: "", org: "", role: "", stage: "", news: false };
type Saved = { ind: IndustryId; answers: Record<string, Answer>; contact?: Contact; unlocked?: boolean };

function load(): Saved | null {
  try {
    const raw = window.localStorage.getItem(KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function save(s: Saved) {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    /* private window: answers just aren't remembered */
  }
}

const barColour = (v: number) => (v >= 75 ? "bg-coral" : v >= 55 ? "bg-mustard-deep" : "bg-[#b5533c]");

export default function Scorecard() {
  const [ind, setInd] = useState<IndustryId>("general");
  const [answers, setAnswers] = useState<Record<string, Answer>>({});
  const [ready, setReady] = useState(false);
  const [copied, setCopied] = useState(false);
  const [contact, setContact] = useState<Contact>(NO_CONTACT);
  const [unlocked, setUnlocked] = useState(false);
  const [trap, setTrap] = useState("");
  const [sending, setSending] = useState(false);
  const [note, setNote] = useState("");

  useEffect(() => {
    const s = load();
    if (s) {
      setInd(s.ind);
      setAnswers(s.answers);
      if (s.contact) setContact(s.contact);
      if (s.unlocked) setUnlocked(true);
    }
    setReady(true);
  }, []);
  useEffect(() => {
    if (ready) save({ ind, answers, contact, unlocked });
  }, [ind, answers, contact, unlocked, ready]);

  const qs = useMemo(() => questionsFor(ind), [ind]);
  const r = useMemo(() => score(ind, answers), [answers, ind]);
  const industry = INDUSTRIES.find((i) => i.id === ind)!;

  const set = (id: string, v: Answer) => setAnswers((a) => ({ ...a, [id]: v }));
  const edit = (k: keyof Contact, v: string | boolean) => setContact((c) => ({ ...c, [k]: v }));

  const send = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setSending(true);
    setNote("");
    try {
      const res = await fetch("/api/scorecard", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...contact, website: trap, industry: ind, answers }),
      });
      const out = await res.json().catch(() => ({}));
      if (!res.ok) {
        setNote(out.error || "Something went wrong. Please try again.");
        return;
      }
      setUnlocked(true);
      setNote(
        out.emailed
          ? `Sent to ${contact.email}. Check your spam folder if it isn't there in a few minutes.`
          : "Your results are below. The email didn't go out this time, so use Copy or Print to keep a copy.",
      );
    } catch {
      setNote("Couldn't reach the server. Check your connection and try again.");
    } finally {
      setSending(false);
    }
  };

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
      `Where FDD stops (${r.gaps.length} of ${r.beyond.length} weak, unknown or not yet checked):`,
      ...(r.gaps.length ? r.gaps.map((q) => `- ${q.q}`) : ["- none"]),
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
                      {unlocked && sa.pct !== null ? `${Math.round(sa.pct)}/100` : `${sa.answered} of ${aq.length} answered`}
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
                              {BEYOND_FDD[q.id] && (
                                <span className="ml-3 align-middle inline-block px-2.5 py-0.5 rounded-full bg-ink text-paper text-[10px] tracking-[0.16em] uppercase font-dm">Beyond FDD</span>
                              )}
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
                              {BEYOND_FDD[q.id] && (
                                <div className="md:col-span-2 border-l-2 border-coral pl-5">
                                  <dt className="text-[11px] tracking-[0.2em] uppercase text-coral mb-1">Where FDD stops</dt>
                                  <dd className="text-ink/80">{BEYOND_FDD[q.id]}</dd>
                                </div>
                              )}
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

          {/* progress until the results are unlocked, then the live score */}
          <aside className="lg:col-span-4 print:hidden">
            <div className="lg:sticky lg:top-36 bg-ink text-paper chamfer p-7 md:p-8">
              <p className="text-[12px] tracking-[0.22em] uppercase text-mustard">
                {unlocked ? "Live score" : "Progress"} · {industry.name}
              </p>
              <p className="mt-4 display text-[64px] leading-none">
                {unlocked ? (r.overall === null ? "-" : Math.round(r.overall)) : r.answered}
                {!unlocked && <span className="text-[28px] text-paper/60">/{qs.length}</span>}
              </p>
              <p className="mt-2 text-paper/75 text-[15px]">
                {r.answered === 0
                  ? "Answer a question to start."
                  : unlocked && r.overall !== null
                    ? `${bandOf(r.overall).name}. ${r.answered} of ${qs.length} answered.`
                    : "Questions answered. Your score is ready whenever you are."}
              </p>
              <ul className="mt-6 space-y-3">
                {r.angles.map((a) => {
                  const w = unlocked ? (a.pct ?? 0) : (a.answered / a.total) * 100;
                  return (
                    <li key={a.id}>
                      <a href={`#angle-${a.id}`} className="block group">
                        <div className="flex justify-between text-[14px]">
                          <span className="group-hover:text-mustard">{a.name}</span>
                          <span className="tabular-nums text-paper/70">
                            {unlocked && a.pct !== null ? Math.round(a.pct) : `${a.answered}/${a.total}`}
                          </span>
                        </div>
                        <div className="mt-1 h-1.5 bg-paper/15 rounded-full overflow-hidden">
                          <div className={`h-full ${unlocked ? (a.pct === null ? "" : barColour(a.pct)) : "bg-paper/60"}`} style={{ width: `${w}%` }} />
                        </div>
                      </a>
                    </li>
                  );
                })}
              </ul>
              {unlocked && (
                <p className="mt-6 text-[14px] text-paper/75">
                  {r.flags.length} red flag{r.flags.length === 1 ? "" : "s"} · {r.asks.length} item{r.asks.length === 1 ? "" : "s"} to ask for
                </p>
              )}
              <p className="mt-4 text-[14px] text-paper/75">
                <span className="text-mustard">{r.beyond.length}</span> questions go where FDD stops
                {unlocked && <>, {r.gaps.length} still open</>}
              </p>
              <a href="#results" className="inline-flex items-center gap-2 mt-6 px-5 py-2.5 rounded-full bg-paper text-ink text-[14px] hover:bg-mustard transition-colors">
                {unlocked ? "See the results" : "Get my results"} <span className="text-coral">&rarr;</span>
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
          ) : !unlocked ? (
            <form onSubmit={send} className="mt-8 grid lg:grid-cols-12 gap-10">
              <div className="lg:col-span-5">
                <p className="font-serif text-[26px] leading-snug tracking-[-0.015em]">Want a copy by email?</p>
                <p className="mt-4 text-slate text-[16px] leading-relaxed">
                  Optional. Your results show here either way. Leave your details and we&apos;ll also email you your score by angle, where financial due diligence
                  stops, the red flags and your data request list with where to find each item.
                </p>
                <p className="mt-4 text-slate text-[14px] leading-relaxed">
                  {r.answered} of {qs.length} questions answered. You can keep going and update the results later.
                </p>
              </div>
              <div className="lg:col-span-7 grid sm:grid-cols-2 gap-x-6 gap-y-5 text-[15px]">
                <label className="block">
                  <span className="text-[11px] tracking-[0.2em] uppercase text-slate">Name</span>
                  <input required value={contact.name} onChange={(e) => edit("name", e.target.value)} autoComplete="name" className="mt-1 w-full bg-paper border border-ink/25 px-4 py-3 focus:border-ink outline-none" />
                </label>
                <label className="block">
                  <span className="text-[11px] tracking-[0.2em] uppercase text-slate">Email</span>
                  <input required type="email" value={contact.email} onChange={(e) => edit("email", e.target.value)} autoComplete="email" className="mt-1 w-full bg-paper border border-ink/25 px-4 py-3 focus:border-ink outline-none" />
                </label>
                <label className="block sm:col-span-2">
                  <span className="text-[11px] tracking-[0.2em] uppercase text-slate">Company or fund (optional)</span>
                  <input value={contact.org} onChange={(e) => edit("org", e.target.value)} autoComplete="organization" className="mt-1 w-full bg-paper border border-ink/25 px-4 py-3 focus:border-ink outline-none" />
                </label>
                <label className="block">
                  <span className="text-[11px] tracking-[0.2em] uppercase text-slate">You are</span>
                  <select required value={contact.role} onChange={(e) => edit("role", e.target.value)} className="mt-1 w-full bg-paper border border-ink/25 px-4 py-3 focus:border-ink outline-none">
                    <option value="">Choose one</option>
                    {ROLES.map((o) => <option key={o}>{o}</option>)}
                  </select>
                </label>
                <label className="block">
                  <span className="text-[11px] tracking-[0.2em] uppercase text-slate">Where you are</span>
                  <select required value={contact.stage} onChange={(e) => edit("stage", e.target.value)} className="mt-1 w-full bg-paper border border-ink/25 px-4 py-3 focus:border-ink outline-none">
                    <option value="">Choose one</option>
                    {STAGES.map((o) => <option key={o}>{o}</option>)}
                  </select>
                </label>
                {/* honeypot: hidden from people, filled by bots */}
                <input tabIndex={-1} autoComplete="off" aria-hidden="true" value={trap} onChange={(e) => setTrap(e.target.value)} className="hidden" name="website" />
                <label className="sm:col-span-2 flex items-start gap-3 text-[14px] text-ink/80">
                  <input type="checkbox" checked={contact.news} onChange={(e) => edit("news", e.target.checked)} className="mt-1" />
                  <span>Send me Brightmere&apos;s occasional notes on buying and running businesses. Unsubscribe any time.</span>
                </label>
                <div className="sm:col-span-2">
                  <button type="submit" disabled={sending} className="px-6 py-3 rounded-full bg-ink text-paper hover:bg-ink-soft transition-colors disabled:opacity-60">
                    {sending ? "Sending..." : "Show and email my results"}
                  </button>
                  <button type="button" onClick={() => { setNote(""); setUnlocked(true); }} className="ml-4 text-[14px] text-slate underline underline-offset-4 hover:text-ink">
                    Just show me the results
                  </button>
                  {note && <p className="mt-4 text-[14px] text-[#b5533c]">{note}</p>}
                  <p className="mt-4 text-[13px] text-slate leading-relaxed">
                    We use your details to send your results and, if you&apos;re looking at a business, to follow up once. We
                    never share them. Your answers also stay in this browser.
                  </p>
                </div>
              </div>
            </form>
          ) : (
            <>
              {note && <p className="mt-6 text-[15px] text-coral">{note}</p>}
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

              {/* Where FDD stops: the gaps operator diligence closes. chamfer-sm, not chamfer: the scroll reveal hides .chamfer rendered after mount. */}
              <div className="mt-14 bg-ink text-paper chamfer-sm p-7 md:p-10 grid lg:grid-cols-12 gap-8">
                <div className="lg:col-span-5">
                  <p className="text-[12px] tracking-[0.22em] uppercase text-mustard">Where FDD stops</p>
                  <p className="mt-4 display text-[56px] leading-none">
                    {r.gaps.length}
                    <span className="text-[24px] text-paper/60"> of {r.beyond.length}</span>
                  </p>
                  <p className="mt-3 text-paper/80 text-[16px] leading-relaxed">
                    questions that a standard financial due diligence usually leaves out are weak, unknown or not yet
                    checked. These are answered from the transactions and the operating systems, not the accounts.
                  </p>
                  <a href="/operator-diligence" className="inline-flex items-center gap-2 mt-6 px-5 py-2.5 rounded-full bg-paper text-ink text-[14px] hover:bg-mustard transition-colors">
                    How Brightmere checks them <span className="text-coral">&rarr;</span>
                  </a>
                </div>
                <ul className="lg:col-span-7 border-t border-dotted border-paper/40">
                  {(r.gaps.length ? r.gaps : r.beyond).slice(0, 8).map((q) => (
                    <li key={q.id} className="border-b border-dotted border-paper/30 py-3 text-[15px] leading-snug">
                      <a href={`#q-${q.id}`} className="hover:text-mustard">{q.q}</a>
                      <span className="block mt-1 text-[13px] text-paper/60">{BEYOND_FDD[q.id]}</span>
                    </li>
                  ))}
                  {r.gaps.length > 8 && <li className="py-3 text-[14px] text-paper/60">and {r.gaps.length - 8} more, all marked Beyond FDD above.</li>}
                </ul>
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
          {unlocked && (
          <div className="mt-12 flex flex-wrap gap-3 print:hidden">
            <button type="button" onClick={() => (contact.email ? send() : setUnlocked(false))} disabled={sending} className="px-6 py-3 rounded-full bg-ink text-paper hover:bg-ink-soft transition-colors disabled:opacity-60">
              {sending ? "Sending..." : contact.email ? "Email me the updated results" : "Email me these results"}
            </button>
            <button type="button" onClick={copy} className="px-6 py-3 rounded-full border border-ink hover:bg-paper transition-colors">
              {copied ? "Copied" : "Copy the summary"}
            </button>
            <button type="button" onClick={() => window.print()} className="px-6 py-3 rounded-full border border-ink hover:bg-paper transition-colors">
              Print or save as PDF
            </button>
            <button type="button" onClick={() => setAnswers({})} className="px-6 py-3 rounded-full text-slate hover:text-ink transition-colors">
              Clear answers
            </button>
          </div>
          )}
        </div>
      </section>
    </div>
  );
}
