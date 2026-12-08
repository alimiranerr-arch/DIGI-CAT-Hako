import { test, expect } from "@playwright/test";

test("published CATLAS page and S1 metric datasets are available", async ({ page }) => {
  const response = await page.goto("http://127.0.0.1:4173/");
  expect(response?.ok()).toBeTruthy();
  await expect(page).toHaveTitle(/DIGI-CAT/);
  await expect(page.locator("#loadCatAtlas")).toBeVisible();
  await expect(page.locator("#catAtlasRegionMetrics")).toContainText("Johnson S1");

  const crosswalkResponse = await page.request.get("http://127.0.0.1:4173/datasets/johnson-2020-s1-catlas-crosswalk.csv");
  const metricsResponse = await page.request.get("http://127.0.0.1:4173/datasets/johnson-2020-supplementary-table-s1.csv");
  expect(crosswalkResponse.ok()).toBeTruthy();
  expect(metricsResponse.ok()).toBeTruthy();

  const mappedRows = await page.evaluate(async () => {
    const [crosswalk, metrics] = await Promise.all([
      fetch("./datasets/johnson-2020-s1-catlas-crosswalk.csv").then(response => response.text()),
      fetch("./datasets/johnson-2020-supplementary-table-s1.csv").then(response => response.text())
    ]);
    const { buildCatlasRegionMetrics, formatCatlasRegionMetrics } = await import("./cat-atlas-region-metrics.js");
    const lookup = buildCatlasRegionMetrics(crosswalk, metrics);
    const sample = formatCatlasRegionMetrics(lookup.get(1));
    if (!sample.includes("HippB") || !sample.includes("Degree: 150")) throw new Error("S1 sample mapping mismatch");
    return lookup.size;
  });
  expect(mappedRows).toBe(151);
});
