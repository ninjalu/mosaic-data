import nodemailer from "nodemailer";
import { bandOf, BEYOND_FDD, INDUSTRIES, questionsFor, ROLES, score, STAGES, type Answer, type IndustryId } from "../../scorecard/framework";

// Scorecard results: email them to the person who scored, and the contact plus scores to Lu.
// Mail goes out over SMTP (SCORECARD_SMTP_HOST / _PORT / _USER / _PASS / _FROM, lead copy to
// SCORECARD_LEAD_TO). If SMTP is missing or fails, the lead still reaches Lu through the site's
// Formspree form, so no contact is lost.

const FORMSPREE = "https://formspree.io/f/mwvvkjnb";
const SITE = "https://brightmerehq.com";

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
const clip = (v: unknown, n = 120) => (typeof v === "string" ? v.trim().slice(0, n) : "");

type Contact = { name: string; email: string; org: string; role: string; stage: string; news: boolean };

function results(ind: IndustryId, answers: Record<string, Answer>) {
  const r = score(ind, answers);
  const industry = INDUSTRIES.find((i) => i.id === ind)!;
  const overall = Math.round(r.overall ?? 0);
  const band = bandOf(overall);
  const weakest = r.angles.filter((a) => a.pct !== null).sort((a, b) => (a.pct as number) - (b.pct as number)).slice(0, 3);
  return { r, industry, overall, band, weakest };
}

function scorerEmail(c: Contact, x: ReturnType<typeof results>) {
  const { r, industry, overall, band, weakest } = x;
  const first = c.name.split(/\s+/)[0];
  const text = [
    `Hi ${first},`,
    "",
    `Here are your acquisition scorecard results${c.org ? ` for ${c.org}` : ""}.`,
    "",
    `Overall: ${overall}/100, ${band.name}. ${band.text}`,
    `${industry.name} · ${r.answered} of ${r.qs.length} questions answered`,
    "",
    "By angle:",
    ...r.angles.map((a) => `- ${a.name}: ${a.pct === null ? "not scored" : `${Math.round(a.pct)}/100`}${a.unknown ? ` (${a.unknown} unknown)` : ""}`),
    "",
    "Start with the weakest angles:",
    ...weakest.map((a) => `- ${a.name}: ${a.ask}`),
    "",
    `Where financial due diligence stops: ${r.gaps.length} of ${r.beyond.length} questions it usually leaves out are weak, unknown or not yet checked.`,
    ...r.gaps.map((q) => `- ${q.q} ${BEYOND_FDD[q.id]}`),
    `These are answered from the transactions and operating systems, not the accounts. How we check them: ${SITE}/operator-diligence`,
    "",
    "Red flags (each needs an answer before you agree a price):",
    ...(r.flags.length ? r.flags.map((f) => `- ${f.flag}`) : ["- none"]),
    "",
    "Your data request list:",
    ...(r.asks.length ? r.asks.map((q) => `- ${q.metric} Where: ${q.source}`) : ["- nothing outstanding"]),
    "",
    `Your answers are still saved in your browser at ${SITE}/scorecard, so you can update them as the data room fills in.`,
    "",
    "If you want the gaps above checked from the transactions, just reply to this email.",
    "",
    "Lu Lu",
    "Brightmere",
  ].join("\n");

  const bar = (pct: number | null) => {
    const v = Math.round(pct ?? 0);
    const col = v >= 75 ? "#3f7a4f" : v >= 55 ? "#7e9c6a" : "#b5533c";
    return `<div style="background:#e4e8df;height:8px;border-radius:4px;overflow:hidden"><div style="background:${col};height:8px;width:${v}%"></div></div>`;
  };
  const li = (s: string) => `<li style="padding:6px 0;border-bottom:1px dotted #bbb">${s}</li>`;
  const html = `<!doctype html><html><head><meta charset="utf-8"></head><body style="margin:0;background:#fafaf7;font-family:Helvetica,Arial,sans-serif;color:#162d27">
<div style="max-width:620px;margin:0 auto;padding:32px 24px">
<p style="font-size:12px;letter-spacing:.2em;text-transform:uppercase;color:#55605a">Brightmere acquisition scorecard</p>
<p style="font-size:16px">Hi ${esc(first)},</p>
<p style="font-size:16px">Here are your results${c.org ? ` for ${esc(c.org)}` : ""}.</p>
<div style="background:#162d27;color:#fafaf7;padding:24px;margin:24px 0">
<p style="margin:0;font-size:56px;line-height:1">${overall}</p>
<p style="margin:8px 0 0;font-size:20px">${band.name}</p>
<p style="margin:8px 0 0;font-size:14px;color:#cfd6d1">${esc(band.text)}</p>
<p style="margin:12px 0 0;font-size:13px;color:#cfd6d1">${esc(industry.name)} · ${r.answered} of ${r.qs.length} questions answered</p>
</div>
<table style="width:100%;border-collapse:collapse;font-size:14px">${r.angles
    .map(
      (a) =>
        `<tr><td style="padding:6px 12px 6px 0;width:38%">${esc(a.name)}</td><td style="padding:6px 0;width:42%">${bar(a.pct)}</td><td style="padding:6px 0 6px 12px;text-align:right;white-space:nowrap">${a.pct === null ? "not scored" : `${Math.round(a.pct)}/100`}</td></tr>`,
    )
    .join("")}</table>
<h3 style="margin-top:28px;font-size:18px">Start with the weakest angles</h3>
<ul style="padding-left:18px;font-size:14px">${weakest.map((a) => `<li style="padding:4px 0"><b>${esc(a.name)}:</b> ${esc(a.ask)}</li>`).join("")}</ul>
<div style="background:#162d27;color:#fafaf7;padding:24px;margin:28px 0">
<p style="margin:0;font-size:12px;letter-spacing:.2em;text-transform:uppercase;color:#c5e0a5">Where financial due diligence stops</p>
<p style="margin:12px 0 0;font-size:40px;line-height:1">${r.gaps.length} <span style="font-size:18px;color:#cfd6d1">of ${r.beyond.length}</span></p>
<p style="margin:8px 0 0;font-size:14px;color:#cfd6d1">questions a standard FDD usually leaves out are weak, unknown or not yet checked. They are answered from the transactions and operating systems, not the accounts.</p>
<ul style="list-style:none;padding:0;margin:16px 0 0;font-size:14px">${r.gaps
    .map((q) => `<li style="padding:8px 0;border-top:1px dotted #55605a">${esc(q.q)}<br><span style="color:#cfd6d1;font-size:13px">${esc(BEYOND_FDD[q.id])}</span></li>`)
    .join("")}</ul>
<p style="margin:16px 0 0;font-size:14px"><a href="${SITE}/operator-diligence" style="color:#c5e0a5">How Brightmere checks them &rarr;</a></p>
</div>
<h3 style="margin-top:28px;font-size:18px">Red flags</h3>
<p style="font-size:13px;color:#55605a">Each one needs an answer before you agree a price.</p>
<ul style="list-style:none;padding:0;font-size:14px">${r.flags.length ? r.flags.map((f) => li(esc(f.flag))).join("") : li("None so far.")}</ul>
<h3 style="margin-top:28px;font-size:18px">Your data request list</h3>
<p style="font-size:13px;color:#55605a">Every "don't know" and every zero, with the records that settle it.</p>
<ul style="list-style:none;padding:0;font-size:14px">${
    r.asks.length ? r.asks.map((q) => li(`${esc(q.metric)}<br><span style="color:#55605a">${esc(q.source)}</span>`)).join("") : li("Nothing outstanding.")
  }</ul>
<p style="font-size:14px;margin-top:28px">Your answers are still saved in your browser at <a href="${SITE}/scorecard" style="color:#3f7a4f">brightmerehq.com/scorecard</a>, so you can update them as the data room fills in.</p>
<p style="font-size:14px">If you want the gaps above checked from the transactions, just reply to this email.</p>
<p style="font-size:14px">Lu Lu<br>Brightmere</p>
</div></body></html>`;
  return { subject: `Your acquisition scorecard: ${overall}/100 (${band.name})`, text, html };
}

function leadEmail(c: Contact, x: ReturnType<typeof results>) {
  const { r, industry, overall, band } = x;
  const text = [
    `${c.name} <${c.email}>`,
    `Organisation: ${c.org || "-"}`,
    `Role: ${c.role || "-"}`,
    `Stage: ${c.stage || "-"}`,
    `Happy to get occasional notes: ${c.news ? "yes" : "no"}`,
    "",
    `${industry.name}: ${overall}/100 (${band.name}), ${r.answered} of ${r.qs.length} answered`,
    ...r.angles.map((a) => `- ${a.name}: ${a.pct === null ? "not scored" : Math.round(a.pct)}${a.unknown ? ` (${a.unknown} unknown)` : ""}`),
    "",
    `Red flags (${r.flags.length}):`,
    ...r.flags.map((f) => `- ${f.flag}`),
    "",
    `Data request list: ${r.asks.length} items`,
    "",
    `Beyond FDD, still open (${r.gaps.length} of ${r.beyond.length}):`,
    ...r.gaps.map((q) => `- ${q.q}`),
  ].join("\n");
  return { subject: `Scorecard lead: ${c.name}${c.org ? `, ${c.org}` : ""} (${overall}, ${band.name}, ${r.gaps.length} beyond-FDD gaps)`, text };
}

export async function POST(req: Request) {
  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "Bad request" }, { status: 400 });
  }
  if (clip(body.website)) return Response.json({ ok: true }); // honeypot: bots fill every field

  const c: Contact = {
    name: clip(body.name, 80),
    email: clip(body.email, 160),
    org: clip(body.org),
    role: ROLES.includes(clip(body.role)) ? clip(body.role) : "",
    stage: STAGES.includes(clip(body.stage)) ? clip(body.stage) : "",
    news: body.news === true,
  };
  if (!c.name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c.email)) {
    return Response.json({ error: "Please add your name and a valid email." }, { status: 400 });
  }
  const ind = INDUSTRIES.some((i) => i.id === body.industry) ? (body.industry as IndustryId) : "general";
  const ids = new Set(questionsFor(ind).map((q) => q.id));
  const answers: Record<string, Answer> = {};
  for (const [k, v] of Object.entries((body.answers as Record<string, unknown>) ?? {})) {
    if (ids.has(k) && (v === 0 || v === 1 || v === 2 || v === "dk")) answers[k] = v;
  }
  if (!Object.keys(answers).length) return Response.json({ error: "Answer at least one question first." }, { status: 400 });

  const x = results(ind, answers);
  const lead = leadEmail(c, x);
  const env = process.env;

  let emailed = false;
  if (env.SCORECARD_SMTP_HOST && env.SCORECARD_SMTP_USER && env.SCORECARD_SMTP_PASS) {
    try {
      const port = Number(env.SCORECARD_SMTP_PORT || 465);
      const mail = nodemailer.createTransport({
        host: env.SCORECARD_SMTP_HOST,
        port,
        secure: port === 465,
        auth: { user: env.SCORECARD_SMTP_USER, pass: env.SCORECARD_SMTP_PASS },
      });
      const from = env.SCORECARD_SMTP_FROM || `Lu Lu at Brightmere <${env.SCORECARD_SMTP_USER}>`;
      const leadTo = env.SCORECARD_LEAD_TO || "lu@brightmerehq.com";
      await mail.sendMail({ from, to: c.email, replyTo: leadTo, ...scorerEmail(c, x) });
      await mail.sendMail({ from, to: leadTo, replyTo: c.email, ...lead });
      emailed = true;
    } catch (e) {
      console.error("scorecard: smtp failed", e);
    }
  }
  if (!emailed) {
    try {
      await fetch(FORMSPREE, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ email: c.email, name: c.name, _subject: lead.subject, message: lead.text }),
      });
    } catch (e) {
      console.error("scorecard: formspree failed", e);
    }
  }
  return Response.json({ ok: true, emailed });
}
