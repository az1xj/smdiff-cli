import test from "node:test";
import assert from "node:assert/strict";

import { decodeEntities, parseSitemap, uniqueLocs } from "../src/sitemap.ts";

const SAMPLE = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>https://shop.test/a?x=1&amp;y=2</loc>
    <lastmod>2024-05-01</lastmod>
  </url>
  <url>
    <loc><![CDATA[https://shop.test/b]]></loc>
  </url>
</urlset>`;

test("parses loc and lastmod", () => {
  const entries = parseSitemap(SAMPLE);
  assert.equal(entries.length, 2);
  assert.equal(entries[0].loc, "https://shop.test/a?x=1&y=2");
  assert.equal(entries[0].lastmod, "2024-05-01");
  assert.equal(entries[1].lastmod, null);
});

test("decodes named and numeric entities", () => {
  assert.equal(decodeEntities("a&amp;b"), "a&b");
  assert.equal(decodeEntities("&#47;path"), "/path");
  assert.equal(decodeEntities("&#x41;"), "A");
  assert.equal(decodeEntities("&unknown;"), "&unknown;");
});

test("collapses duplicates in document order", () => {
  const entries = parseSitemap(`<urlset>
    <url><loc>https://shop.test/x</loc></url>
    <url><loc>https://shop.test/y</loc></url>
    <url><loc>https://shop.test/x</loc></url>
  </urlset>`);
  assert.deepEqual(uniqueLocs(entries), ["https://shop.test/x", "https://shop.test/y"]);
});

test("falls back to a bare loc list", () => {
  const entries = parseSitemap(`<sitemapindex>
    <sitemap><loc>https://shop.test/sitemap-pages.xml</loc></sitemap>
  </sitemapindex>`);
  assert.equal(entries.length, 1);
  assert.equal(entries[0].loc, "https://shop.test/sitemap-pages.xml");
});
