// Guardrail check: every HTML page must carry noindex + robots.txt must block all,
// canonicals must point at tootsandroots.com, and internal links must resolve.
// Runs locally (node scripts/check.mjs) and in CI on every push.
import { readdirSync, readFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const pages = readdirSync(root).filter(f => f.endsWith(".html"));
let fail = 0;
const err = (m) => { console.error("FAIL  " + m); fail++; };

// robots.txt blocks everything
const robots = existsSync(join(root, "robots.txt")) ? readFileSync(join(root, "robots.txt"), "utf8") : "";
if (!/User-agent:\s*\*/i.test(robots) || !/Disallow:\s*\/\s*$/m.test(robots)) err("robots.txt does not disallow all crawlers");

for (const f of pages) {
  const html = readFileSync(join(root, f), "utf8");
  if (!/<meta\s+name="robots"\s+content="noindex,\s*nofollow"/i.test(html)) err(`${f}: missing noindex,nofollow meta`);
  const canon = html.match(/<link\s+rel="canonical"\s+href="([^"]+)"/i);
  if (canon && !canon[1].startsWith("https://www.tootsandroots.com")) err(`${f}: canonical points somewhere unexpected (${canon[1]})`);
  if (!/<h1[\s>]/.test(html)) err(`${f}: no <h1>`);
  if (!/<title>/.test(html)) err(`${f}: no <title>`);
  // internal links resolve
  for (const m of html.matchAll(/href="([a-z0-9-]+\.html)(#[^"]*)?"/gi)) {
    if (!existsSync(join(root, m[1]))) err(`${f}: broken internal link → ${m[1]}`);
  }
  // images (real or placeholder) carry a description
  for (const m of html.matchAll(/<img\b[^>]*>/gi)) {
    if (!/alt="[^"]+"/.test(m[0])) err(`${f}: image without alt text`);
  }
}

if (fail) { console.error(`\n${fail} problem(s).`); process.exit(1); }
console.log(`OK — ${pages.length} pages: noindex present, canonicals point at the live site, robots.txt blocks all, links resolve.`);
