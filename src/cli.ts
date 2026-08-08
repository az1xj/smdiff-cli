import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

import { diffEntries, formatText } from "./diff.ts";
import type { DiffResult } from "./diff.ts";
import { parseSitemap } from "./sitemap.ts";

export const VERSION = "0.1.0";

export type CliOptions = {
  oldPath: string;
  newPath: string;
  json: boolean;
  limit: number;
  ignoreTrailingSlash: boolean;
  ignoreCase: boolean;
};

const USAGE = [
  "usage: smdiff old.xml new.xml [options]",
  "",
  "  --json                   print JSON instead of a line list",
  "  --ignore-trailing-slash  treat /a/ and /a as the same page",
  "  --ignore-case            compare lowercased URLs",
  "  --limit <n>              cap printed lines per side (default 50)",
  "  -h, --help               show this text",
  "  -v, --version            print the version",
  "",
  "exit codes: 0 no change, 1 differences found, 2 usage or read error",
].join("\n");

export function parseArgs(argv: string[]): CliOptions {
  const positional: string[] = [];
  const options: CliOptions = {
    oldPath: "",
    newPath: "",
    json: false,
    limit: 50,
    ignoreTrailingSlash: false,
    ignoreCase: false,
  };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--json") {
      options.json = true;
    } else if (arg === "--ignore-trailing-slash") {
      options.ignoreTrailingSlash = true;
    } else if (arg === "--ignore-case") {
      options.ignoreCase = true;
    } else if (arg === "--limit") {
      const value = Number.parseInt(argv[i + 1] ?? "", 10);
      if (!Number.isInteger(value) || value < 1) {
        throw new Error("--limit needs a positive integer");
      }
      options.limit = value;
      i += 1;
    } else if (arg.startsWith("-")) {
      throw new Error(`unknown flag: ${arg}`);
    } else {
      positional.push(arg);
    }
  }
  if (positional.length !== 2) {
    throw new Error("expected two sitemap paths");
  }
  options.oldPath = positional[0];
  options.newPath = positional[1];
  return options;
}

function readEntries(path: string) {
  return parseSitemap(readFileSync(path, "utf8"));
}

export function run(argv: string[]): number {
  if (argv.includes("-h") || argv.includes("--help")) {
    console.log(USAGE);
    return 0;
  }
  if (argv.includes("-v") || argv.includes("--version")) {
    console.log(VERSION);
    return 0;
  }
  let options: CliOptions;
  try {
    options = parseArgs(argv);
  } catch (error) {
    console.error(`smdiff: ${error instanceof Error ? error.message : String(error)}`);
    return 2;
  }
  let result: DiffResult;
  try {
    const before = readEntries(options.oldPath);
    const after = readEntries(options.newPath);
    result = diffEntries(before, after, {
      ignoreTrailingSlash: options.ignoreTrailingSlash,
      ignoreCase: options.ignoreCase,
    });
  } catch (error) {
    console.error(`smdiff: ${error instanceof Error ? error.message : String(error)}`);
    return 2;
  }
  if (options.json) {
    console.log(JSON.stringify(result, null, 2));
  } else {
    console.log(formatText(result, options.limit));
  }
  return result.added.length + result.removed.length === 0 ? 0 : 1;
}

const entry = process.argv[1];
if (entry !== undefined && import.meta.url === pathToFileURL(entry).href) {
  process.exitCode = run(process.argv.slice(2));
}
