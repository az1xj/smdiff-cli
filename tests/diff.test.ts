import test from "node:test";
import assert from "node:assert/strict";

import { diffEntries, formatText, normalizeUrl } from "../src/diff.ts";
import { parseSitemap } from "../src/sitemap.ts";

const OLD_XML = `<urlset>
  <url><loc>https://shop.test/</loc></url>
  <url><loc>https://shop.test/pricing</loc></url>
  <url><loc>https://shop.test/legacy/cart</loc></url>
  <url><loc>https://shop.test/pricing</loc></url>
</urlset>`;

const NEW_XML = `<urlset>
  <url><loc>https://shop.test/</loc></url>
  <url><loc>https://shop.test/pricing/</loc></url>
  <url><loc>https://shop.test/blog/ssr-cache</loc></url>
</urlset>`;

test("reports added and removed urls", () => {
  const result = diffEntries(parseSitemap(OLD_XML), parseSitemap(NEW_XML));
  assert.deepEqual(result.added, [
    "https://shop.test/blog/ssr-cache",
    "https://shop.test/pricing/",
  ]);
  assert.deepEqual(result.removed, [
    "https://shop.test/legacy/cart",
    "https://shop.test/pricing",
  ]);
  assert.equal(result.kept, 1);
});

test("keeps duplicate locs but compares them once", () => {
  const entries = parseSitemap(OLD_XML);
  assert.equal(entries.length, 4);
  const result = diffEntries(entries, entries);
  assert.equal(result.added.length, 0);
  assert.equal(result.kept, 3);
});

test("trailing slash option folds url pairs", () => {
  const result = diffEntries(parseSitemap(OLD_XML), parseSitemap(NEW_XML), {
    ignoreTrailingSlash: true,
    ignoreCase: false,
  });
  assert.deepEqual(result.removed, ["https://shop.test/legacy/cart"]);
  assert.equal(result.kept, 2);
});

test("case option lowercases both sides", () => {
  const normalized = normalizeUrl(" HTTPS://Shop.Test/A ", {
    ignoreCase: true,
    ignoreTrailingSlash: false,
  });
  assert.equal(normalized, "https://shop.test/a");
});

test("text output is capped and summarised", () => {
  const result = diffEntries(parseSitemap(OLD_XML), parseSitemap(NEW_XML));
  const lines = formatText(result, 1).split("\n");
  assert.equal(lines[0], "+ https://shop.test/blog/ssr-cache");
  assert.ok(lines.includes("... 2 more (raise --limit)"));
  assert.equal(lines.at(-1), "2 added, 2 removed, 1 unchanged");
});
