import type { MetadataRoute } from "next";

const BLOCKED_BOTS = [
  "*",
  "GPTBot",
  "ChatGPT-User",
  "OAI-SearchBot",
  "ClaudeBot",
  "Claude-Web",
  "anthropic-ai",
  "Google-Extended",
  "CCBot",
  "Bytespider",
  "PerplexityBot",
  "Applebot-Extended",
  "Meta-ExternalAgent",
];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: BLOCKED_BOTS.map((userAgent) => ({
      userAgent,
      disallow: "/",
    })),
  };
}
