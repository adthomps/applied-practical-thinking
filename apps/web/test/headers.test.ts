import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const rules = readFileSync(path.resolve(__dirname, "../public/_headers"), "utf8")
  .trim()
  .split(/\r?\n\r?\n/)
  .map((block) => {
    const [route, ...lines] = block.split(/\r?\n/).map((line) => line.trim());
    return { route, lines };
  });

describe("Cloudflare Pages headers", () => {
  // Cloudflare joins the values when several rules match, so "/*" must be removed first.
  it("replaces the site-wide cache rule instead of adding to it", () => {
    const caching = rules.filter((r) => r.route !== "/*" && r.lines.some((line) => line.startsWith("Cache-Control:")));
    expect(caching.map((r) => r.route)).toEqual(["/assets/*", "/content/*", "/data/*", "/docs/*"]);
    for (const rule of caching) expect(rule.lines[0]).toBe("! Cache-Control");
  });
});
