import type { Metadata } from "next";
import Header from "../components/Header";
import Footer from "../components/Footer";
import PageHero from "../components/PageHero";
import ContactBlock from "../components/ContactBlock";
import Scorecard from "./Scorecard";
import { ANGLES, BANDS, BEYOND_FDD, CORE, PACKS } from "./framework";

export const metadata: Metadata = {
  title: "Acquisition Scorecard | Brightmere",
  description:
    "A free, open scorecard for people buying a business: eight angles, industry packs, and for every question the metric, how to calculate it, where to get the data and why it matters.",
};

// Free for the ETA / search world. The full method is open on the page; the results unlock with
// name and email and are emailed to the scorer, with a lead copy to Lu (Lu, 17 Nov 2026).
const SECTIONS = [
  { id: "how-it-works", label: "How it works" },
  { id: "industry", label: "Industry" },
  { id: "questions", label: "Questions" },
  { id: "results", label: "Results" },
];

const packCount = Object.values(PACKS).reduce((s, p) => s + p.length, 0);
const coreBeyond = CORE.filter((q) => BEYOND_FDD[q.id]).length;

export default function ScorecardPage() {
  return (
    <div className="min-h-screen bg-paper text-ink font-dm">
      <div className="print:hidden">
        <Header current="/scorecard" />
        <PageHero
          eyebrow="Free tool"
          title="Acquisition scorecard"
          standfirst="Score a business you might buy from eight angles. Every question shows the metric, how to calculate it, where to find the data and why it matters. Free, with the whole method in the open. No sign-up needed; leave your email if you want a copy."
          sections={SECTIONS}
          cta={{ label: "Start scoring", href: "#industry" }}
        />
      </div>

      <section id="how-it-works" className="px-6 md:px-8 py-20 md:py-28 scroll-mt-36 print:hidden">
        <div className="max-w-7xl mx-auto grid lg:grid-cols-12 gap-12">
          <div className="lg:col-span-5">
            <h2 className="font-serif text-[34px] md:text-[48px] leading-[1.08] tracking-[-0.025em]">
              A screen first, <span className="text-coral">a diligence plan second.</span>
            </h2>
            <div className="mt-8 space-y-5 text-slate text-[17px] leading-relaxed">
              <p>
                Use it on the first call to see where a business is weak, then again once you have the data room. The
                gaps it finds become your data request list.
              </p>
              <p>
                It works for any industry, with packs for manufacturing, distribution, logistics, business services,
                field services, healthcare and software. Each pack adds the questions that decide value in that industry.
              </p>
              <p className="text-ink">
                Financial due diligence checks that the numbers are right. This asks whether they will hold after you own
                the business.
              </p>
              <div className="border-l-2 border-coral pl-5">
                <p className="text-ink">
                  <span className="inline-block px-2.5 py-0.5 rounded-full bg-ink text-paper text-[10px] tracking-[0.16em] uppercase align-middle mr-2">Beyond FDD</span>
                  marks the questions a standard FDD usually leaves out: {coreBeyond} of the core questions, and more in each
                  industry pack.
                </p>
                <p className="mt-3">
                  Margin by customer and order, capacity, delivery, retention cohorts, and whether the data exists to run the
                  business after you buy it. They are answered from the transactions and the operating systems, not the
                  accounts, so they fall between the accountants and the lawyers. Each one says why.
                </p>
              </div>
            </div>
          </div>
          <div className="lg:col-span-6 lg:col-start-7">
            <h3 className="font-serif text-[26px] tracking-[-0.015em]">How the score works</h3>
            <ul className="mt-5 border-t border-dotted border-ink/50 text-[16px] leading-relaxed">
              <li className="rule-dot py-4">
                {CORE.length} core questions across eight angles, plus five per industry pack ({packCount} in all).
              </li>
              <li className="rule-dot py-4">
                Each answer scores 0, 1 or 2. &ldquo;Don&apos;t know yet&rdquo; scores 0: in diligence, an unknown is a risk
                until it is checked.
              </li>
              <li className="rule-dot py-4">
                Each angle scores out of 100 on the questions answered. The overall score is the weighted average of the
                angles, with the weights for the industry shown openly.
              </li>
              <li className="rule-dot py-4">
                Your results show the overall score and band:{" "}
                {BANDS.map((b, i) => (
                  <span key={b.name}>
                    {i > 0 && "; "}
                    <b>{b.name}</b> {i === 0 ? `${b.min}+` : i === BANDS.length - 1 ? `under ${BANDS[i - 1].min}` : `${b.min} to ${BANDS[i - 1].min - 1}`}
                  </span>
                ))}
                .
              </li>
              <li className="rule-dot py-4">
                Some answers raise a red flag on their own, whatever the total: a quarter of revenue from one customer,
                revenue that does not tie to the bank, an owner who does three critical jobs alone.
              </li>
            </ul>
            <p className="mt-6 text-[15px] text-slate">The eight angles: {ANGLES.map((a) => a.name).join(", ")}.</p>
          </div>
        </div>
      </section>

      <Scorecard />

      <div className="print:hidden">
        <ContactBlock title="Want the transactions checked?" />
        <Footer />
      </div>
    </div>
  );
}
