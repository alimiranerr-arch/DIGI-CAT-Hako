import { test, expect } from "@playwright/test";

test("3D brain region panel matches all 14 JavaScript region indicators", async ({ page }) => {
  await page.goto("http://127.0.0.1:4173/", { waitUntil: "networkidle" });
  const map = page.locator("#regionMap");
  await expect(map).toBeVisible({ timeout: 15000 });
  const result = await page.evaluate(async () => {
    const { REGION_LABELS } = await import("/brain/original/cognitive-brain.js");
    return {
      expectedKeys: Object.keys(REGION_LABELS),
      renderedKeys: [...document.querySelectorAll("#regionMap .region-cell i b")]
        .map(element => element.id.replace(/^region-/, "")),
      heading: document.querySelector(".region-head b")?.textContent?.trim()
    };
  });
  expect(result.expectedKeys).toHaveLength(14);
  expect(new Set(result.expectedKeys).size).toBe(14);
  expect(result.renderedKeys).toEqual(result.expectedKeys);
  expect(await map.locator(".region-cell").count()).toBe(14);
  expect(result.heading).toContain("14");
});
