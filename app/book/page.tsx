import type { Metadata } from "next";
import Script from "next/script";
import Header from "../components/Header";
import Footer from "../components/Footer";
import PageHero from "../components/PageHero";
import "./booking-widget.css";

export const metadata: Metadata = {
  title: "Book a call | Brightmere",
  description:
    "See the business behind the numbers. Book a 20-minute intro or 30 minutes on a specific deal with Brightmere on Google Meet.",
  alternates: { canonical: "https://brightmerehq.com/book" },
};

// booking-widget.js (public/booking/) and booking-widget.css (here) are copies of ~/luluo/booking-engine/widget/
// (sync with booking-engine/scripts/sync-widget.sh). Availability comes from
// /api/booking/*, proxied to the booking engine in next.config.ts.
export default function Book() {
  return (
    <div className="min-h-screen bg-paper text-ink font-dm">
      <Header current="/book" />
      <PageHero
        eyebrow="Book a call"
        title="See the business"
        accent="behind the numbers."
        standfirst="A 20-minute intro or 30 minutes on a specific deal. We'll tell you where the headline and the transactions usually part ways in a business like this one. Google Meet, and the invite lands straight in your inbox."
      />
      <section className="px-6 md:px-8 py-16 md:py-24">
        <div className="max-w-4xl mx-auto">
          <div
            id="booking"
            className="brightmere-booking"
            data-api="/api/booking"
            data-intro-desc="Who you are, what you're looking at, and whether we're the right fit."
            data-call-desc="Go deeper on a specific business, deal or set of numbers."
          >
            <p className="text-slate">Loading available times...</p>
          </div>
          <p className="mt-12 text-[15px] text-slate">
            None of these times work? Email{" "}
            <a href="mailto:lu@brightmerehq.com" className="underline hover:text-coral">
              lu@brightmerehq.com
            </a>{" "}
            and we&apos;ll find one.
          </p>
        </div>
      </section>
      <Script src="/booking/booking-widget.js?v=2" strategy="afterInteractive" />
      <Footer />
    </div>
  );
}
