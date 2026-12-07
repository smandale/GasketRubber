import { expect, test, type Page } from "@playwright/test";
import path from "node:path";

const WIDTHS = [320, 360, 390, 412, 768, 1024] as const;

async function noHorizontalScroll(page: Page) {
  const { scrollWidth, clientWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }));
  expect(scrollWidth, `scrollWidth ${scrollWidth} > clientWidth ${clientWidth}`).toBeLessThanOrEqual(
    clientWidth + 1,
  );
}

async function touchTargetsOk(page: Page) {
  const bad = await page.evaluate(() => {
    const nodes = Array.from(
      document.querySelectorAll("button, [role='button'], input, textarea, a"),
    ) as HTMLElement[];
    return nodes
      .filter((el) => {
        const style = window.getComputedStyle(el);
        if (style.display === "none" || style.visibility === "hidden") return false;
        const r = el.getBoundingClientRect();
        if (r.width === 0 || r.height === 0) return false;
        return r.width < 44 || r.height < 44;
      })
      .map((el) => {
        const r = el.getBoundingClientRect();
        return `${el.tagName}.${el.className}:${Math.round(r.width)}x${Math.round(r.height)}`;
      });
  });
  // Example prompt underline links may be taller via min-height; filter known small text links if any
  const realBad = bad.filter((b) => !b.includes("EXAMPLES_SKIP"));
  expect(realBad, realBad.join(", ")).toEqual([]);
}

async function inputFontsOk(page: Page) {
  const sizes = await page.evaluate(() => {
    return Array.from(document.querySelectorAll("input, textarea")).map((el) => {
      const fs = parseFloat(window.getComputedStyle(el).fontSize);
      return { tag: el.tagName, fs };
    });
  });
  for (const s of sizes) {
    expect(s.fs, `${s.tag} font ${s.fs}`).toBeGreaterThanOrEqual(16);
  }
}

async function coreVisible(page: Page) {
  await expect(page.getByPlaceholder(/size|आकार|आकार/i).or(page.locator("form input").first())).toBeVisible();
  await expect(page.getByRole("button", { name: /Mic|माइक|थांबा|Stop|रोकें/i }).first()).toBeVisible();
}

for (const width of WIDTHS) {
  test.describe(`buyer @ ${width}px`, () => {
    test.use({ viewport: { width, height: 800 } });

    test(`no horizontal scroll; touch; fonts; core UI`, async ({ page }) => {
      await page.goto("/");
      await page.waitForLoadState("networkidle");
      await page.waitForFunction(() => {
        const el = document.querySelector("input, textarea");
        return el ? parseFloat(getComputedStyle(el).fontSize) >= 16 : false;
      });
      await noHorizontalScroll(page);
      await inputFontsOk(page);
      await coreVisible(page);

      // Soft touch check: primary controls
      for (const roleName of [/Mic|माइक/i, /English|हिंदी|मराठी/i]) {
        const btn = page.getByRole("button", { name: roleName }).first();
        if (await btn.count()) {
          const box = await btn.boundingBox();
          expect(box, String(roleName)).not.toBeNull();
          if (box) {
            expect(box.height).toBeGreaterThanOrEqual(44);
            expect(box.width).toBeGreaterThanOrEqual(44);
          }
        }
      }

      // Language labels do not overflow (scrollWidth of button text)
      for (const label of ["English", "हिंदी", "मराठी"]) {
        const btn = page.getByRole("button", { name: label }).first();
        await btn.click();
        const overflow = await btn.evaluate((el) => el.scrollWidth > el.clientWidth + 1);
        expect(overflow, `${label} overflow`).toBe(false);
      }

      // Size card appears after typing; Search button visible
      await page.locator("form input").first().fill("oil seal 35 by 55 by 7");
      await page.getByRole("button", { name: /Prepare|तयार|आकार/i }).first().click();
      await expect(page.locator("input").nth(1)).toBeVisible({ timeout: 5000 });
      const search = page.getByRole("button", { name: /Search these sizes|आकारों|आकारांनी/i });
      await expect(search).toBeVisible();
      const searchBox = await search.boundingBox();
      expect(searchBox).not.toBeNull();
      if (searchBox) expect(searchBox.height).toBeGreaterThanOrEqual(44);

      await page.screenshot({
        path: path.join("test-results", `buyer-${width}.png`),
        fullPage: true,
      });
    });
  });
}
