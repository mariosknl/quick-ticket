import { withSentryConfig } from "@sentry/nextjs/config";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["@prisma/client", "pg"],
};

export default withSentryConfig(nextConfig, {
  org: "jsm-ji",
  project: "quick-ticket",

  // Only print logs for uploading source maps in CI.
  silent: !process.env.CI,

  // Upload a larger set of source maps for prettier stack traces (increases build time).
  widenClientFileUpload: true,

  // Route browser requests to Sentry through a Next.js rewrite to circumvent ad-blockers.
  tunnelRoute: "/monitoring",

  // Tree-shake Sentry debug statements to reduce bundle size.
  // Replaces the removed `disableLogger` option from Sentry SDK 10.
  bundleSizeOptimizations: {
    excludeDebugStatements: true,
  },

  // Source map upload needs SENTRY_AUTH_TOKEN. Without it, keep the build going.
  errorHandler: (error) => {
    console.warn("Sentry build plugin warning:", error);
  },

  webpack: {
    automaticVercelMonitors: true,
  },
});