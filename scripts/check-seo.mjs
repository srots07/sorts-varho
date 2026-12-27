/** Reads every page in the sitemap as a search engine gets it, without running scripts. Usage: npm run check:seo [address] */
const base = (process.argv[2] ?? "http://localhost:3000").replace(/\/+$/, "");
const get = (path) => fetch(base + path, { redirect: "manual" });
const plain = (s = "") => s.replace(/<[^>]+>/g, " ").replace(/&#x27;/g, "'").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();
const problems = [], seen = { title: new Map(), description: new Map() }, links = new Set();

const map = await (await get("/sitemap.xml")).text();
const paths = [...map.matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => new URL(m[1]).pathname);
const robots = await (await get("/robots.txt")).text();
if (!/Sitemap: http/.test(robots)) problems.push("robots.txt does not name the sitemap");

for (const path of paths) {
  const bad = (text) => problems.push(`${path}: ${text}`);
  const res = await get(path);
  if (res.status !== 200) { bad(`answers ${res.status}`); continue; }
  const html = await res.text();
  const title = plain(html.match(/<title>(.*?)<\/title>/s)?.[1]);
  const description = plain(html.match(/<meta name="description" content="(.*?)"/s)?.[1]);
  for (const [kind, text] of [["title", title], ["description", description]]) {
    if (!text) bad(`no ${kind}`);
    else if (seen[kind].has(text)) bad(`same ${kind} as ${seen[kind].get(text)}`);
    seen[kind].set(text, path);
  }
  if (title.length > 60) bad(`long title (${title.length}): ${title}`);
  if (description.length > 160) bad(`long description (${description.length})`);
  const canonical = html.match(/<link rel="canonical" href="(.*?)"/)?.[1];
  if (!canonical || new URL(canonical).pathname !== path) bad(`canonical is ${canonical}`);
  if (/<meta name="robots" content="[^"]*noindex/.test(html)) bad("says noindex but is in the sitemap");
  if (!/<meta property="og:image"/.test(html)) bad("no picture for link previews");
  const h1 = html.match(/<h1[ >]/g)?.length ?? 0;
  if (h1 !== 1) bad(`${h1} main headings`);
  for (const m of html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/gs)) try { JSON.parse(m[1]); } catch { bad("broken structured data"); }
  for (const m of html.matchAll(/<img(?![^>]* alt=)[^>]*>/g)) bad(`picture without alt: ${m[0].slice(0, 80)}`);
  for (const m of html.matchAll(/href="(\/[^"#]*)/g)) if (!m[1].startsWith("/_next")) links.add(m[1].replace(/&amp;/g, "&"));
}
for (const path of links) { const { status } = await get(path); if (status !== 200) problems.push(`link ${path} answers ${status}`); }
for (const path of ["/login", "/reset-password"]) if (!/noindex/.test(await (await get(path)).text())) problems.push(`${path} should say noindex`);
if ((await get("/explore/no-such-place")).status !== 404) problems.push("an unknown place should answer 404");

console.log(`${paths.length} pages and ${links.size} links read at ${base}`);
console.log(problems.length ? problems.join("\n") : "No problems found.");
process.exitCode = problems.length ? 1 : 0;
