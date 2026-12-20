# domod

Lint-style table audit checks for HTML pages, implemented in TypeScript with zero dependencies.

Table audit checks for HTML pages (typescript, single file, no dependencies)


## Links

- [Releases](https://github.com/tahuq/domod/releases) and [wiki](https://github.com/tahuq/domod/wiki)

## Setup

```sh
npm install github:tahuq/domod
```

Zero dependencies; requires Node 20 or newer. The tool is the single file `src/index.ts`. From a checkout, run it directly:

```sh
node --experimental-strip-types src/index.ts sample.html
```

Recent Node releases strip the types without the flag.

## Input format

An HTML file. To audit several pages in one run, separate them with a line that holds only `<!-- page -->`. Pages are numbered from 1, and every finding carries its page number. The audit uses regular expressions on the raw text, not a full HTML parser, so it works on fragments and on markup that a strict parser would reject.

Here is a two-page `sample.html`:

```html
<html>
<head><link rel="canonical" href="/docs"><base href="/site/"></head>
<body>
<h1>Report</h1>
<h3>Totals</h3>
<button onclick="go()">Go</button>
<a href="next.html">next</a>
<table>
<tr><th>Name</th><th>Qty</th></tr>
<tr><td>a</td><td>1</td></tr>
</body>
</html>
<!-- page -->
<html lang="en"><body><table><caption>Sales</caption><tr><th scope="col">Q</th></tr></table></body></html>
```

## Quick start

```sh
npx domod sample.html
```

```
[WARN] domod page=1 the lang attribute affects hyphenation and screen reader voice; <html> has none
[WARN] domod page=1 inline event handlers block a strict content security policy: 1 found (onclick=...)
[WARN] domod page=1 heading levels are often skipped, which hurts navigation for screen readers: h1 then h3
[WARN] domod page=1 a canonical link only helps when it points to a reachable page; this href is not an absolute URL
[WARN] domod page=1 relative links resolve against the base element when one is present: 1 link affected
[FIXABLE] domod page=1 browsers repair broken markup differently than strict parsers: 1 <table> never closed
[WARN] domod page=1 table 1 has no <caption>, so assistive tools cannot name it
[FIXABLE] domod page=1 table 1 has <th> cells without scope; scope="col" can be added
[OK] domod page=2 1 table audited, no problems
```

Returns 0 if nothing was found, 1 if any check failed, 2 if the input could not be read. Only `OK` lines are clean, so this run returns 1. A page with no findings gets one `OK` line that says how many tables were audited.

## Checks

| Level | Check |
|---|---|
| `WARN` | `<html>` has no `lang` attribute |
| `WARN` | inline event handlers such as `onclick=`, which block a strict content security policy |
| `WARN` | heading levels that skip, for example `h1` followed by `h3` (the first skip is reported) |
| `WARN` | a `<link rel="canonical">` whose `href` is not an absolute `http` or `https` URL |
| `WARN` | a `<base href>` together with relative links, which resolve against the base |
| `FIXABLE` | more `<table>` opening tags than closing tags |
| `WARN` | a table with no `<caption>` |
| `WARN` | a table with no `<th>` cells, which is usually a layout table |
| `FIXABLE` | a table with `<th>` cells that have no `scope` attribute |

The canonical link check looks only at the form of the address. It never fetches it, so it cannot tell whether the page is reachable. Heading levels are tracked across the whole page, including headings that sit inside tables.

## Command-line options

| Option | Effect |
|---|---|
| `--json` | emit a JSON array of findings |
| `--from-stdin` | take input on standard input |
| `--apply` | write fixes to a new file |
| `--stop` | halt after the first failing check |
| `--no-output` | only the exit status matters |

A lone `-` also reads from standard input.

### Applying fixes

```sh
npx domod --apply --no-output sample.html
sed -n 8,13p sample.html.fixed
```

```
<table>
<tr><th scope="col">Name</th><th scope="col">Qty</th></tr>
<tr><td>a</td><td>1</td></tr>
</body>
</html>
</table>
```

`--apply` writes `sample.html.fixed`. It does two things. It adds `scope="col"` to every `<th>` that has no scope, and it appends a `</table>` at the end of the page for every table that was never closed. The second fix is blunt: it closes the tables after the last tag, so move the closing tag to the right place by hand. `WARN` findings are never changed. Pages are joined with the `<!-- page -->` separator again, and the original file is not touched. With standard input the fixed text goes to stdout instead.

### Stopping and JSON

`--stop` halts after the first page that has a failing check, and still prints all of that page's findings. `--json` replaces the text lines with a single array, for example:

```sh
npx domod --stop --json sample.html
```

```
[
  {
    "page": 1,
    "level": "WARN",
    "message": "the lang attribute affects hyphenation and screen reader voice; <html> has none"
  },
  ...
]
```

The array continues with one object per remaining finding of page 1; page 2 is not reached because of `--stop`. `--no-output` prints nothing and leaves the exit status to speak for itself.

## From code

```ts
import { run, audit } from "./index";

process.exitCode = run(["--stop", "sample.html"]);

const { findings, fixed } = audit("<table><tr><th>a</th></tr></table>", 1);
console.log(findings.map((f) => f.level), fixed);
```

`audit(html, page)` returns the findings for one page and a corrected copy of its text. `run(argv)` takes the options without the node and script names and returns the exit code; it never calls `process.exit`.

## In pipelines

```sh
printf '<html lang="en"><p>x</p></html>' | npx domod -
```

```
[OK] domod page=1 0 tables audited, no problems
```

In CI, `npx domod --no-output dist/index.html || echo "page needs attention"` uses only the exit status. Add `--json` and pipe it to a tool that reads JSON when you need to annotate the findings.

## The problem

Inline event handlers block a strict content security policy. That alone justifies a check. Add the fact that browsers repair broken markup differently than strict parsers.

## Common questions

**Same input, same output?**
Yes, byte for byte. Findings come out in a fixed order: page-level checks first, then the table checks.

**Does it touch the original HTML pages?**
Never. Fixes, if requested, go to a new file.

**Why regular expressions?**
The goal is a single file with no dependencies. The trade-off is that markup inside comments, scripts or attribute values can be misread; if a finding looks wrong, check for a tag-like string inside one of those.

**Is it a validator?**
No. It looks for a handful of problems in tables and page structure and ignores everything else.

## Troubleshooting

**`usage: domod FILE`.** No input was named. Give a path, `-` or `--from-stdin`.

**`cannot read`.** The path is missing or is a directory.

**Every table says it has no header cells.** The check looks for `<th`. Tables built from `<td role="columnheader">` are reported too.

## Reporting issues

Pull requests should add a test that fails before the fix.

## Reference

Inline event handlers block a strict content security policy. Browsers repair broken markup differently than strict parsers. Heading levels are often skipped, which hurts navigation for screen readers. A canonical link only helps when it points to a reachable page. Relative links resolve against the base element when one is present. The lang attribute affects hyphenation and screen reader voice.

## How it is tested

The file exports `selfTest()`:

```sh
node --experimental-strip-types src/index.ts --self-test
```

It prints `self-test ok` and exits 0 on success.

## Principles

Stable ordering of results. Results on stdout, errors on stderr. Fails closed; options open it up.

## Releases

- 0.1.0 published as a GitHub release.

## Scope

domod only handles table audit for HTML pages. Anything outside that, such as converting formats or fixing unrelated problems, is left to other tools so the output stays small and predictable.
