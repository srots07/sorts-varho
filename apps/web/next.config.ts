import { existsSync } from "node:fs";
import path from "node:path";
import type { NextConfig } from "next";

// One .env.local at the project root serves both the website and the API.
const env = path.join(__dirname, "../../.env.local");
if (existsSync(env)) process.loadEnvFile(env);

// Without a set address, Vercel's own one is used. Otherwise search engines would be told the site is at localhost.
if (!process.env.NEXT_PUBLIC_SITE_URL && process.env.VERCEL_PROJECT_PRODUCTION_URL) process.env.NEXT_PUBLIC_SITE_URL = `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`;

// On Vercel a missing backend address would only show up as a broken planner, so stop the build instead.
if (process.env.VERCEL && !process.env.NEXT_PUBLIC_API_URL) throw new Error("Set NEXT_PUBLIC_API_URL to the backend's address in the Vercel project settings.");

// This key is sent to every visitor, so the secret one must never be put here by mistake.
const shown = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";
if (shown.startsWith("sb_secret_") || Buffer.from(shown.split(".")[1] ?? "", "base64url").toString().includes('"service_role"')) {
  throw new Error("NEXT_PUBLIC_SUPABASE_ANON_KEY holds the secret Supabase key. Use the anon or publishable key.");
}

const config: NextConfig = {
  transpilePackages: ["@vahro/core"],
  // "npm run dev:web" only: lets a phone on the home network open the site by this computer's address.
  allowedDevOrigins: ["127.0.0.1", "192.168.*.*", "10.*.*.*", "172.*.*.*"],
};
export default config;
