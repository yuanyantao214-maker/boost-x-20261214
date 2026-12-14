// December 14 Boost hand-in: check the four quote-post links, then
// pass POSTS.json through to the grader output untouched.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const LIMIT = 4;
const LINK = /^https:\/\/x\.com\/(\w+)\/status\/([0-9]+)$/;

type HandIn = { posts?: unknown };

function envOr(name: string, fallback: string): string {
  const value = process.env[name]?.trim();
  return value ? value : fallback;
}

function loadLinks(file: string): { text: string; links: string[] } {
  const text = readFileSync(file, "utf8");
  const data = JSON.parse(text) as HandIn;
  if (!Array.isArray(data.posts)) {
    throw new Error("POSTS.json needs a posts list");
  }
  const links = data.posts.map((entry) => {
    if (typeof entry !== "string" || entry.trim() === "") {
      throw new Error("each post link must be non-empty text");
    }
    return entry.trim();
  });
  return { text, links };
}

function checkLinks(links: string[]): void {
  if (links.length < 1 || links.length > LIMIT) {
    throw new Error(`expected between 1 and ${LIMIT} post links`);
  }
  const ids = new Set<string>();
  let owner = "";
  for (const link of links) {
    const parts = LINK.exec(link);
    if (!parts) throw new Error(`bad post link: ${link}`);
    const handle = parts[1].toLowerCase();
    if (handle === "makefunai") {
      throw new Error("links must be the entrant's own posts");
    }
    owner = owner || handle;
    if (handle !== owner) throw new Error("links span several accounts");
    if (ids.has(parts[2])) throw new Error(`repeated post ${parts[2]}`);
    ids.add(parts[2]);
  }
}

function idsOf(links: string[]): string[] {
  return links.map((link) => LINK.exec(link)?.[2] ?? "");
}

const sourceFile = join(envOr("MAKEFUN_BOT_DIR", "."), "POSTS.json");
const { text, links } = loadLinks(sourceFile);
checkLinks(links);
if (idsOf(links).some((id) => id === "")) {
  throw new Error("a post link is missing its numeric id");
}
const outDir = envOr("MAKEFUN_OUTPUT_DIR", "/output");
mkdirSync(outDir, { recursive: true });
writeFileSync(join(outDir, "POSTS.json"), text, "utf8");
