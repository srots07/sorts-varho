/** `npm run dev`: starts the backend and the website together. Ctrl+C stops both. */
import { spawn } from "node:child_process";

const parts = ["dev:api", "dev:web"].map((name) => spawn(`npm run ${name}`, { shell: true, stdio: "inherit" }));
for (const part of parts) part.on("exit", (code) => { if (code) console.error(`One part stopped (code ${code}). Press Ctrl+C, then look at the message above.`); });
