// domod: table audit
import { readFileSync, writeFileSync, realpathSync } from "node:fs";
import { fileURLToPath } from "node:url";

export const VERSION = "0.3.6";

export interface Finding { page: number; level: "OK" | "WARN" | "FIXABLE"; message: string }

const PAGE_SPLIT = /^\s*<!--\s*page\s*-->\s*$/im;

/** Audit one HTML page. Returns findings and, when fixes apply, a corrected copy. */
export function audit(html: string, page: number): { findings: Finding[]; fixed: string } {
  const out: Finding[] = [];
  const add = (level: Finding["level"], message: string) => out.push({ page, level, message });
  let fixed = html;
  const tables = html.match(/<table\b[\s\S]*?(?=<table\b|<\/table>|$)/gi) ?? [];
  if (!/<html[^>]*\blang=/i.test(html)) add("WARN", "the lang attribute affects hyphenation and screen reader voice; <html> has none");
  const handlers = html.match(/\son[a-z]+\s*=/gi);
  if (handlers) add("WARN", `inline event handlers block a strict content security policy: ${handlers.length} found (${handlers[0].trim()}...)`);
  let prev = 0;
  for (const h of html.matchAll(/<h([1-6])\b/gi)) {
    const lvl = Number(h[1]);
    if (prev && lvl > prev + 1) { add("WARN", `heading levels are often skipped, which hurts navigation for screen readers: h${prev} then h${lvl}`); break; }
    prev = lvl;
  }
  const canon = /<link[^>]*rel=["']canonical["'][^>]*>/i.exec(html);
  if (canon && !/href=["']https?:\/\//i.test(canon[0])) add("WARN", "a canonical link only helps when it points to a reachable page; this href is not an absolute URL");
  if (/<base\b[^>]*href=/i.test(html)) {
    const rel = [...html.matchAll(/<a\b[^>]*href=["']([^"'#][^"']*)["']/gi)].filter((m) => !/^([a-z]+:|\/)/i.test(m[1]));
    if (rel.length) add("WARN", `relative links resolve against the base element when one is present: ${rel.length} link${rel.length === 1 ? "" : "s"} affected`);
  }
  const opens = (html.match(/<table\b/gi) ?? []).length, closes = (html.match(/<\/table>/gi) ?? []).length;
  if (opens > closes) {
    add("FIXABLE", `browsers repair broken markup differently than strict parsers: ${opens - closes} <table> never closed`);
    fixed = fixed.trimEnd() + "\n" + "</table>\n".repeat(opens - closes);
  }
  tables.forEach((t, i) => {
    const n = i + 1;
    if (!/<caption\b/i.test(t)) add("WARN", `table ${n} has no <caption>, so assistive tools cannot name it`);
    if (!/<th\b/i.test(t)) add("WARN", `table ${n} has no header cells; layout tables should use CSS instead`);
    else if (/<th\b(?![^>]*\bscope=)/i.test(t)) add("FIXABLE", `table ${n} has <th> cells without scope; scope="col" can be added`);
  });
  if (/<th\b(?![^>]*\bscope=)/i.test(fixed)) fixed = fixed.replace(/<th\b(?![^>]*\bscope=)/gi, '<th scope="col"');
  if (!out.length) add("OK", `${tables.length} table${tables.length === 1 ? "" : "s"} audited, no problems`);
  return { findings: out, fixed };
}

export function run(argv: string[]): number {
  let json = false, stdin = false, apply = false, stop = false, quiet = false, file = "";
  for (const a of argv) {
    if (a === "--json") json = true;
    else if (a === "--from-stdin" || a === "-") stdin = true;
    else if (a === "--apply") apply = true;
    else if (a === "--stop") stop = true;
    else if (a === "--no-output") quiet = true;
    else if (a.startsWith("--")) { console.error(`domod: unknown option ${a}`); return 2; }
    else file = a;
  }
  if (!stdin && !file) { console.error("usage: domod FILE"); return 2; }
  let text: string;
  try { text = readFileSync(stdin ? 0 : file, "utf8"); }
  catch { console.error(`domod: cannot read ${stdin ? "stdin" : file}`); return 2; }
  const pages = text.split(PAGE_SPLIT);
  const all: Finding[] = [], fixedPages: string[] = [];
  for (let i = 0; i < pages.length; i++) {
    const r = audit(pages[i], i + 1);
    fixedPages.push(r.fixed);
    all.push(...r.findings);
    if (stop && r.findings.some((f) => f.level !== "OK")) break;
  }
  if (!quiet) {
    if (json) console.log(JSON.stringify(all, null, 2));
    else for (const f of all) console.log(`[${f.level}] domod page=${f.page} ${f.message}`);
  }
  if (apply) {
    const out = fixedPages.join("\n<!-- page -->\n");
    if (stdin) process.stdout.write(out);
    else writeFileSync(`${file}.fixed`, out);
  }
  return all.some((f) => f.level !== "OK") ? 1 : 0;
}

export function selfTest(): void {
  const eq = (a: unknown, b: unknown) => { if (a !== b) throw new Error(`${a} !== ${b}`); };
  const good = '<html lang="en"><body><table><caption>x</caption><tr><th scope="col">a</th></tr></table></body></html>';
  eq(audit(good, 1).findings[0].level, "OK");
  eq(audit("<html><h1>a</h1><h3>b</h3></html>", 1).findings.some((f) => f.message.includes("skipped")), true);
  eq(audit('<html lang="en"><p onclick="x()">', 1).findings[0].message.includes("inline event"), true);
  eq(audit('<html lang="en"><table><tr><th>a</th></tr></table>', 1).fixed.includes('<th scope="col">'), true);
  eq(audit('<html lang="en"><table><tr><td>a</td>', 1).fixed.endsWith("</table>\n"), true);
  eq(audit('<html lang="en"><base href="/x/"><a href="y.html">', 1).findings[0].message.includes("base element"), true);
  eq(run([]), 2);
}

if (process.argv[1] && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))) {
  const args = process.argv.slice(2);
  if (args.includes("--self-test")) { selfTest(); console.log("self-test ok"); process.exit(0); }
  process.exitCode = run(args);
}
