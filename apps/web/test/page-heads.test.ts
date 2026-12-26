import { createRequire } from "module";
import fs from "fs";
import os from "os";
import path from "path";
import { describe, expect, it } from "vitest";

const require = createRequire(import.meta.url);
const { socialImage, withHead } = require("../scripts/build-page-heads.cjs");
const html = fs.readFileSync(path.resolve(__dirname, "../index.html"), "utf8");

describe("page heads for link previews", () => {
  it("replaces the home page's details and escapes the page's own", () => {
    const page: string = withHead(html, {
      title: 'A "quoted" <title> & $& more',
      documentTitle: "Quoted | Site",
      description: "About it",
      image: "https://appliedpracticalthinking.com/a.png",
      type: "article",
      route: "/labs/a",
    });
    // Every tag that starts with this text, so a tag left over from the home page is seen.
    const tags = (start: string) => page.split("\n").map((line) => line.trim()).filter((line) => line.startsWith(start));
    expect(tags("<title>")).toEqual(["<title>Quoted | Site</title>"]);
    expect(tags('<meta property="og:title"')).toEqual([
      '<meta property="og:title" content="A &quot;quoted&quot; &lt;title&gt; &amp; $&amp; more" />',
    ]);
    expect(tags('<meta name="description"')).toEqual(['<meta name="description" content="About it" />']);
    expect(tags('<meta property="og:image"')).toEqual(['<meta property="og:image" content="https://appliedpracticalthinking.com/a.png" />']);
    expect(tags('<meta name="twitter:card"')).toEqual(['<meta name="twitter:card" content="summary_large_image" />']);
    expect(tags('<link rel="canonical"')).toEqual(['<link rel="canonical" href="https://appliedpracticalthinking.com/labs/a" />']);
  });

  it("uses the PNG copy of an SVG, and no picture when there is none", () => {
    const dist = fs.mkdtempSync(path.join(os.tmpdir(), "apt-heads-"));
    fs.writeFileSync(path.join(dist, "a.png"), "");
    expect(socialImage("/a.svg", dist)).toBe("https://appliedpracticalthinking.com/a.png");
    expect(socialImage("/b.svg", dist)).toBeUndefined();
    fs.rmSync(dist, { recursive: true });
  });
});
