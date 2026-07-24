// Pull <loc> entries out of a sitemap document without an XML dependency.
export type SitemapEntry = {
  loc: string;
  lastmod: string | null;
};

const NAMED_ENTITIES: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
};

const LOC_PATTERN = /<loc>\s*(?:<!\[CDATA\[)?([\s\S]*?)(?:\]\]>)?\s*<\/loc>/i;
const LASTMOD_PATTERN = /<lastmod>\s*([\s\S]*?)\s*<\/lastmod>/i;

export function decodeEntities(raw: string): string {
  return raw.replace(/&(#x[0-9a-fA-F]+|#[0-9]+|[a-zA-Z]+);/g, (match, body: string) => {
    if (body.startsWith("#x") || body.startsWith("#X")) {
      const code = Number.parseInt(body.slice(2), 16);
      return Number.isFinite(code) ? String.fromCodePoint(code) : match;
    }
    if (body.startsWith("#")) {
      const code = Number.parseInt(body.slice(1), 10);
      return Number.isFinite(code) ? String.fromCodePoint(code) : match;
    }
    const named = NAMED_ENTITIES[body.toLowerCase()];
    return named ?? match;
  });
}

function readTag(block: string, pattern: RegExp): string | null {
  const found = pattern.exec(block);
  if (found === null) return null;
  const value = decodeEntities(found[1].trim());
  return value.length > 0 ? value : null;
}

export function parseSitemap(xml: string): SitemapEntry[] {
  const entries: SitemapEntry[] = [];
  const blocks = xml.match(/<url\b[\s\S]*?<\/url>/gi) ?? [];
  for (const block of blocks) {
    const loc = readTag(block, LOC_PATTERN);
    if (loc === null) continue;
    entries.push({ loc, lastmod: readTag(block, LASTMOD_PATTERN) });
  }
  if (entries.length > 0) return entries;
  const bare = /<loc>\s*(?:<!\[CDATA\[)?([\s\S]*?)(?:\]\]>)?\s*<\/loc>/gi;
  let match: RegExpExecArray | null = bare.exec(xml);
  while (match !== null) {
    const loc = decodeEntities(match[1].trim());
    if (loc.length > 0) entries.push({ loc, lastmod: null });
    match = bare.exec(xml);
  }
  return entries;
}

export function uniqueLocs(entries: SitemapEntry[]): string[] {
  const seen = new Set<string>();
  const locs: string[] = [];
  for (const entry of entries) {
    if (seen.has(entry.loc)) continue;
    seen.add(entry.loc);
    locs.push(entry.loc);
  }
  return locs;
}
