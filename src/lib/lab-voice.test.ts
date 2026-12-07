import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { SHRUTI_MODELS } from "./voice/shrutiModels";

const labSrc = readFileSync(resolve(__dirname, "../app/lab/voice/page.tsx"), "utf8");
const labLayout = readFileSync(resolve(__dirname, "../app/lab/layout.tsx"), "utf8");
const sitemap = readFileSync(resolve(__dirname, "../app/sitemap.ts"), "utf8");
const robots = readFileSync(resolve(__dirname, "../app/robots.ts"), "utf8");
const buyerSrc = readFileSync(resolve(__dirname, "../app/page.tsx"), "utf8");

describe("lab voice page", () => {
  it("loads models only after the Load button is pressed", () => {
    expect(labSrc).toContain("Load Marathi and Hindi models");
    expect(labSrc).toContain("onLoadModels");
    expect(labSrc).toContain("ensureLoaded");
    // No auto-load on mount: ensureLoaded only inside onLoadModels
    const mountEffect = labSrc.match(/useEffect\([\s\S]*?\}, \[\]\);/);
    expect(mountEffect?.[0] ?? "").not.toContain("ensureLoaded");
  });

  it("exposes record, clear cache, and internal badge", () => {
    expect(labSrc).toContain("Record and compare");
    expect(labSrc).toContain("Clear model cache");
    expect(labSrc).toContain("Internal test page");
    expect(labLayout).toContain("index: false");
  });

  it("has browser SpeechRecognition timeline with Copy timeline (not stored)", () => {
    expect(labSrc).toContain("Browser SpeechRecognition timeline");
    expect(labSrc).toContain("Copy timeline");
    expect(labSrc).toContain("onTimeline");
    expect(labSrc).toContain("BrowserSpeechEngine");
    expect(labSrc).toContain("nothing is stored");
  });

  it("is excluded from sitemap and disallowed in robots", () => {
    expect(sitemap).not.toMatch(/url:\s*["'][^"']*\/lab/);
    expect(robots).toContain('disallow: ["/lab", "/lab/"]');
  });

  it("buyer page does not link to /lab", () => {
    expect(buyerSrc).not.toMatch(/href=["']\/lab|["'`]\s*\/lab\/voice/);
    for (const model of SHRUTI_MODELS) {
      expect(buyerSrc).not.toContain(model.url);
    }
  });
});
