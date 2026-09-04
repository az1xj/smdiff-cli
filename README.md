# smdiff-cli

Compare two sitemap.xml files and print the URLs that appeared or vanished between crawls.

```sh
node --experimental-strip-types src/cli.ts old.xml new.xml
```

```
+ https://shop.test/blog/ssr-cache
+ https://shop.test/pricing
- https://shop.test/legacy/checkout
- https://shop.test/legacy/cart
2 added, 2 removed, 118 unchanged
```

The process exits 1 when the URL sets differ, so it drops straight into a deploy gate or a cron check.

## Install

```sh
git clone https://github.com/az1xj/smdiff-cli
cd smdiff-cli
node --experimental-strip-types src/cli.ts --help
```

Node 22 or newer; there is nothing to install.

## Options

| flag | effect |
| --- | --- |
| `--json` | emit `{ added, removed, kept }` instead of a line list |
| `--ignore-trailing-slash` | treat `/pricing/` and `/pricing` as one page |
| `--ignore-case` | lowercase both sides before comparing |
| `--limit <n>` | cap printed lines per side, default 50 |
| `-h`, `--help` | usage text |
| `-v`, `--version` | print the version |

Exit codes: `0` no change, `1` differences, `2` bad flags or unreadable file.

## How it works

- Both files are read with `node:fs` and scanned for `<url>` blocks; a bare `<loc>` list (sitemap index) is accepted too.
- `<loc>` values are entity-decoded, so `&amp;` in a query string compares equal to `&`.
- Duplicate URLs collapse to the first occurrence before the set comparison.
- The diff is a keyed set difference over normalized URLs, printed sorted with `+` for added and `-` for removed.

## Output format

Text mode prints added lines first, then removed lines, then a one-line summary:

```
+ https://shop.test/pricing
- https://shop.test/legacy/cart
1 added, 1 removed, 118 unchanged
```

JSON mode keeps the full lists even when `--limit` truncates the text view:

```json
{
  "added": ["https://shop.test/pricing"],
  "removed": ["https://shop.test/legacy/cart"],
  "kept": 118
}
```

## Project layout

```
src/sitemap.ts   loc extraction and entity decoding
src/diff.ts      normalization, set diff, text formatting
src/cli.ts       argument parsing and exit codes
tests/           node:test suites
```

## Development

```sh
node --experimental-strip-types --test tests/
```

Tests use `node:test` and `node:assert/strict`; no bundler, no dependencies.

## Limitations

Regex scanning, not a full XML parser: malformed markup or a `<loc>` nested inside another element can slip through. Only the first `<lastmod>` per URL is read, and it is never used for the comparison itself. License: MIT.
