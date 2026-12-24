import { existsSync } from "node:fs";
import path from "node:path";
import type { NextConfig } from "next";

// One .env.local at the project root serves both the website and the API.
const env = path.join(__dirname, "../../.env.local");
if (existsSync(env)) process.loadEnvFile(env);

const config: NextConfig = {
  transpilePackages: ["@vahro/core"],
  // "npm run dev:web" only: lets a phone on the home network open the site by this computer's address.
  allowedDevOrigins: ["127.0.0.1", "192.168.*.*", "10.*.*.*", "172.*.*.*"],
};
export default config;
