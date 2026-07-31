import type { SitemapEntry } from "./sitemap.ts";

export type DiffOptions = {
  ignoreTrailingSlash: boolean;
  ignoreCase: boolean;
};

export type DiffResult = {
  added: string[];
  removed: string[];
  kept: number;
};

export const DEFAULT_OPTIONS: DiffOptions = {
  ignoreTrailingSlash: false,
  ignoreCase: false,
};

export function normalizeUrl(raw: string, options: DiffOptions): string {
  let value = raw.trim();
  if (options.ignoreCase) value = value.toLowerCase();
  if (options.ignoreTrailingSlash) value = value.replace(/\/+$/, "");
  return value;
}

function index(entries: SitemapEntry[], options: DiffOptions): Map<string, string> {
  const map = new Map<string, string>();
  for (const entry of entries) {
    const key = normalizeUrl(entry.loc, options);
    if (key.length === 0) continue;
    if (!map.has(key)) map.set(key, entry.loc);
  }
  return map;
}

export function diffEntries(
  oldEntries: SitemapEntry[],
  newEntries: SitemapEntry[],
  options: DiffOptions = DEFAULT_OPTIONS,
): DiffResult {
  const before = index(oldEntries, options);
  const after = index(newEntries, options);
  const added: string[] = [];
  const removed: string[] = [];
  let kept = 0;
  for (const [key, loc] of after) {
    if (before.has(key)) {
      kept += 1;
    } else {
      added.push(loc);
    }
  }
  for (const [key, loc] of before) {
    if (!after.has(key)) removed.push(loc);
  }
  added.sort();
  removed.sort();
  return { added, removed, kept };
}

export function formatText(result: DiffResult, limit: number): string {
  const lines: string[] = [];
  const shownAdded = Math.min(result.added.length, limit);
  const shownRemoved = Math.min(result.removed.length, limit);
  for (const loc of result.added.slice(0, shownAdded)) lines.push(`+ ${loc}`);
  for (const loc of result.removed.slice(0, shownRemoved)) lines.push(`- ${loc}`);
  const hidden = result.added.length - shownAdded + (result.removed.length - shownRemoved);
  if (hidden > 0) lines.push(`... ${hidden} more (raise --limit)`);
  lines.push(`${result.added.length} added, ${result.removed.length} removed, ${result.kept} unchanged`);
  return lines.join("\n");
}
