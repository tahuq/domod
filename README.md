# domod

Lint-style prefix ids checks for UUIDs and IDs, implemented in TypeScript with zero dependencies.

Prefix ids checks for UUIDs and IDs (typescript, single file, no dependencies)

## Documentation

- [Usage](./USAGE.md)
- [Design](./DESIGN.md)

## The problem

Edge cases drive this project. Example one: ULIDs use Crockford base32 and sort lexically by time. Example two: byte order of UUIDs differs in some Microsoft formats.

## Quick start

```sh
npx domod sample.uuid
```

From code:

```ts
import { run } from "./index";

process.exitCode = run(["--json", "sample.uuid"]);
```

Returns 0 if nothing was found, 1 if any check failed, 2 if the input could not be read.

## Checks

- Uppercase and lowercase hex forms denote the same UUID.
- The nil UUID (all zeros) often slips through validation.
- UUID version 7 is time-ordered, version 4 is random.

## Setup

```sh
npm install github:tahuq/domod
```

Zero dependencies; requires Node 20 or newer.

## Command-line options

| Option | Effect |
|---|---|
| `--from-stdin` | take input on standard input |
| `--no-output` | only the exit status matters |
| `--json` | emit a JSON array of findings |
| `--apply` | write fixes to a new file |

## Not supported

No automatic repair of broken identifiers; they are listed instead.

## Reporting issues

Open an issue with the smallest identifier that shows the problem.

## Reference

ULIDs use Crockford base32 and sort lexically by time. Byte order of UUIDs differs in some Microsoft formats. Uppercase and lowercase hex forms denote the same UUID. The nil UUID (all zeros) often slips through validation. UUID version 7 is time-ordered, version 4 is random. Some systems store UUIDs with braces or without hyphens.

## Example run

```
[OK] domod identifier=1 ULIDs use Crockford base32 and sort lexically by time
[WARN] domod identifier=2 byte order of UUIDs differs in some Microsoft formats
[OK] domod identifier=3 uppercase and lowercase hex forms denote the same UUID
[FIXABLE] domod identifier=4 the nil UUID (all zeros) often slips through validation
[OK] domod identifier=5 UUID version 7 is time-ordered, version 4 is random
[WARN] domod identifier=6 some systems store UUIDs with braces or without hyphens
[WARN] domod identifier=7 ULIDs use Crockford base32 and sort lexically by time
[FIXABLE] domod identifier=8 byte order of UUIDs differs in some Microsoft formats
```

## How it is tested

Tests run every check against small inputs and compare the result with a golden file. Regressions get a new golden file.

## Principles

Everything is a command-line option. Stable ordering of results. Unclear input is flagged rather than interpreted.

## Releases

- No release yet.
