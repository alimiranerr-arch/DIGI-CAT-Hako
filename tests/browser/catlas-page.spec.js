import { test, expect } from "@playwright/test";

 test("published entry page exposes CATLAS viewer and source metrics", async ({ page }) => {
  const pageErrors = [];
  page.on("pageerror", error => pageErrors.push(error.message));
  await page.goto("http://127.0.0.1:4173/", { waitUntil: "networkidle" });
  await expect(page.locator("#catAtlas")).toBeVisible();
  await expect(page.getByRole("button", { name: "Gerçek CATLAS atlasını yükle" })).toBeVisible();
  await expect(page.locator("#catAtlasRegionMetrics")).toContainText("Johnson S1");
  const [crosswalk, metrics] = await Promise.all([
    page.request.get("http://127.0.0.1:4173/datasets/johnson-2020-s1-catlas-crosswalk.csv"),
    page.request.get("http://127.0.0.1:4173/datasets/johnson-2020-supplementary-table-s1.csv")
  ]);
  expect(crosswalk.ok()).toBeTruthy();
  expect(metrics.ok()).toBeTruthy();
  expect((await crosswalk.text()).split(/\\r?\\n/).filter(Boolean)).toHaveLength(152);
  expect((await metrics.text()).split(/\\r?\\n/).filter(Boolean)).toHaveLength(152);
  expect(pageErrors).toEqual([]);
});
