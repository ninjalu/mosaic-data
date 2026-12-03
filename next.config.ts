import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Booking page API -> Lu's private booking engine (same engine as getmymargin.com/book).
  async rewrites() {
    return [
      {
        source: "/api/booking/:path*",
        destination: `${process.env.BOOKING_ENGINE_ORIGIN || "https://lu-booking-engine.vercel.app"}/api/:path*?brand=brightmere`,
      },
    ];
  },
  async redirects() {
    return [
      // Old brand domain -> new domain (permanent)
      {
        source: "/:path*",
        has: [{ type: "host", value: "mosaic-data.co" }],
        destination: "https://brightmerehq.com/:path*",
        permanent: true,
      },
      {
        source: "/:path*",
        has: [{ type: "host", value: "www.mosaic-data.co" }],
        destination: "https://brightmerehq.com/:path*",
        permanent: true,
      },
      // Canonicalise www -> apex
      {
        source: "/:path*",
        has: [{ type: "host", value: "www.brightmerehq.com" }],
        destination: "https://brightmerehq.com/:path*",
        permanent: true,
      },
      // Retired self-assessment -> home
      {
        source: "/assess",
        destination: "/",
        permanent: true,
      },
      // DD-only site (19 Oct 2026); premium redesign (Oct 2026) moved both onto /operator-diligence
      {
        source: "/methodology",
        destination: "/operator-diligence#what-we-check",
        permanent: true,
      },
      {
        source: "/pricing",
        destination: "/operator-diligence#fee",
        permanent: true,
      },
    ];
  },
};

export default nextConfig;
