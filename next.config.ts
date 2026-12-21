import type { NextConfig } from "next";

// PAGES_BASE is set only by the GitHub Pages workflow, which builds a static copy without the AI routes.
const base = process.env.PAGES_BASE ?? "";

export default {
  basePath: base,
  env: { NEXT_PUBLIC_BASE: base },
  ...(base && { output: "export" }),
} satisfies NextConfig;
