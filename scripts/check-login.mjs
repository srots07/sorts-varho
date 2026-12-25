/** "npm run check:login": says what is still missing before people can make an account. Never prints a key. */
const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim().replace(/\/$/, ""), key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();
let left = 0;
const good = (text) => console.log(`OK       ${text}`);
const todo = (text) => { left++; console.log(`TO DO    ${text}`); };
const end = () => { console.log(left ? `\n${left} thing${left > 1 ? "s" : ""} left to do.` : "\nThe login is ready. Restart \"npm run dev\" if it was running."); process.exitCode = left ? 1 : 0; };

if (!url) todo("Put the Project URL in .env.local as NEXT_PUBLIC_SUPABASE_URL (Supabase > Project Settings > Data API).");
else if (!/^https?:\/\/[^/]+$/.test(url)) todo("NEXT_PUBLIC_SUPABASE_URL must look like https://abcdefgh.supabase.co with nothing after it.");
if (!key) todo("Put the anon or publishable key in .env.local as NEXT_PUBLIC_SUPABASE_ANON_KEY (Supabase > Project Settings > API Keys).");
else {
  let role = key.startsWith("sb_secret_") ? "service_role" : "";
  try { role ||= JSON.parse(Buffer.from(key.split(".")[1], "base64url")).role; } catch { /* a publishable key is not a token */ }
  if (role === "service_role") todo("NEXT_PUBLIC_SUPABASE_ANON_KEY holds the SECRET key. Everyone could read it. Use the anon or publishable key.");
}

const ask = async (path) => { const r = await fetch(url + path, { headers: { apikey: key }, signal: AbortSignal.timeout(15_000) }); return { status: r.status, body: await r.json().catch(() => ({})) }; };
async function look() {
  const auth = await ask("/auth/v1/settings");
  if (auth.status !== 200) { todo(`Supabase refused the key (${auth.status}). Copy the URL and the key again, both from the same project.`); return; }
  good("Supabase answers and accepts the key.");
  if (auth.body.disable_signup) todo("New accounts are turned off: Authentication > Sign In / Providers > Allow new users to sign up."); else good("New accounts are allowed.");
  if (!auth.body.external?.email) todo("Email login is turned off: Authentication > Sign In / Providers > Email."); else good("Email login is on.");
  if (auth.body.mailer_autoconfirm) good("The trip opens right after sign-up.");
  else todo("Turn \"Confirm email\" off (Authentication > Sign In / Providers > Email), or set up your own email sending. Until then new people wait for an email that may not come.");
  for (const [table, columns] of [["profiles", "name,phone,email"], ["trips", "id,from_place"]]) {
    // Without a login the table must exist but refuse to show anything.
    const r = await ask(`/rest/v1/${table}?select=${columns}&limit=1`);
    if (r.body.code === "42501" || (r.status === 200 && Array.isArray(r.body) && !r.body.length)) good(`The table "${table}" is there and closed to strangers.`);
    else if (r.status === 200) todo(`STOP: anybody can read the table "${table}". Run supabase/migrations/0002_accounts.sql again.`);
    else todo(`The table "${table}" is missing: paste supabase/migrations/0002_accounts.sql into Supabase > SQL Editor and press Run.`);
  }
}
if (!left) await look().catch((e) => { todo(`Supabase could not be reached (${e.cause?.code ?? e.name}). Check the URL and your internet; a free project that was not used for a week must be restarted on supabase.com.`); });
end();
