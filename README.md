# domod

Lint-style table audit checks for HTML pages, implemented in TypeScript with zero dependencies.

Table audit checks for HTML pages (typescript, single file, no dependencies)


## Links

- [Releases](https://github.com/tahuq/domod/releases) and [wiki](https://github.com/tahuq/domod/wiki)

## Setup

```sh
npm install github:tahuq/domod
```

Zero dependencies; requires Node 20 or newer.

## Quick start

```sh
npx domod sample.html
```

From code:

```ts
import { run } from "./index";

process.exitCode = run(["--stop", "sample.html"]);
```

Returns 0 if nothing was found, 1 if any check failed, 2 if the input could not be read.

## Command-line options

| Option | Effect |
|---|---|
| `--json` | emit a JSON array of findings |
| `--from-stdin` | take input on standard input |
| `--apply` | write fixes to a new file |
| `--stop` | halt after the first failing check |
| `--no-output` | only the exit status matters |

## The problem

Inline event handlers block a strict content security policy. That alone justifies a check. Add the fact that browsers repair broken markup differently than strict parsers.

## Checks

- Heading levels are often skipped, which hurts navigation for screen readers.
- A canonical link only helps when it points to a reachable page.
- Relative links resolve against the base element when one is present.

## Common questions

**Same input, same output?**
Yes, byte for byte.

**Does it touch the original HTML pages?**
Never. Fixes, if requested, go to a new file.


## Reporting issues

Pull requests should add a test that fails before the fix.

## Reference

Inline event handlers block a strict content security policy. Browsers repair broken markup differently than strict parsers. Heading levels are often skipped, which hurts navigation for screen readers. A canonical link only helps when it points to a reachable page. Relative links resolve against the base element when one is present. The lang attribute affects hyphenation and screen reader voice.

## Example run

```
[WARN] domod page=1 inline event handlers block a strict content security policy
[FIXABLE] domod page=2 browsers repair broken markup differently than strict parser
[OK] domod page=3 heading levels are often skipped, which hurts navigation for
[WARN] domod page=4 a canonical link only helps when it points to a reachable pa
[WARN] domod page=5 relative links resolve against the base element when one is 
[FIXABLE] domod page=6 the lang attribute affects hyphenation and screen reader voi
```

## How it is tested

Tests run every check against small inputs and compare the result with a golden file. Regressions get a new golden file.

## Principles

Stable ordering of results. Results on stdout, errors on stderr. Fails closed; options open it up.

## Releases

- 0.1.0 published as a GitHub release.

## Scope

domod only handles table audit for HTML pages. Anything outside that, such as converting formats or fixing unrelated problems, is left to other tools so the output stays small and predictable.
