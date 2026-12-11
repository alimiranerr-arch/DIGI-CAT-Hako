import { test, expect } from "@playwright/test";

 test("published entry page exposes CATLAS viewer and source metrics", async ({ page }) => {
  const pageErrors = [];
  const failedLocalResponses = [];
  page.on("pageerror", error => pageErrors.push(error.message));
  page.on("response", response => {
    const url = new URL(response.url());
    if (url.origin === "http://127.0.0.1:4173" && response.status() >= 400) {
      failedLocalResponses.push(`${response.status()} ${url.pathname}`);
    }
  });
  await page.goto("http://127.0.0.1:4173/", { waitUntil: "domcontentloaded" });
  await expect(page.locator(".credit p").first()).toContainText("bir öğrenci tarafından yürütülen");
  await expect(page.locator(".credit p").first()).not.toContainText("yaşındaki");
  await expect(page.locator("#catAtlas")).toBeVisible();
  await expect(page.getByRole("button", { name: "Gerçek CATLAS atlasını yükle" })).toBeVisible();
  await expect(page.locator("#catAtlasRegionMetrics")).toContainText("Johnson S1");
  const [crosswalk, metrics] = await Promise.all([
    page.request.get("http://127.0.0.1:4173/datasets/johnson-2020-s1-catlas-crosswalk.csv"),
    page.request.get("http://127.0.0.1:4173/datasets/johnson-2020-supplementary-table-s1.csv")
  ]);
  expect(crosswalk.ok()).toBeTruthy();
  expect(metrics.ok()).toBeTruthy();
  expect((await crosswalk.text()).split(/\r?\n/).filter(Boolean)).toHaveLength(152);
  expect((await metrics.text()).split(/\r?\n/).filter(Boolean)).toHaveLength(152);
  for (const path of [
    "/cat-atlas-viewer.js",
    "/cat-atlas-region-metrics.js",
    "/brain/original/cognitive-brain.js",
    "/brain/original/cat-neuron-atlas.js"
  ]) {
    const response = await page.request.get(`http://127.0.0.1:4173${path}`);
    expect(response.status(), `${path} should be served`).toBe(200);
  }
  expect(failedLocalResponses).toEqual([]);
  expect(pageErrors).toEqual([]);
});


test("CATLAS atlas renders a synthetic NIfTI surface and selects mapped S1 region", async ({ page }) => {
  const niftiStub = `
    export function isCompressed() { return false; }
    export function decompress(bytes) { return bytes; }
    export function isNIFTI() { return true; }
    export function readHeader() {
      return {
        dims: [4, 4, 4, 4],
        datatypeCode: 2,
        numBitsPerVoxel: 8,
        bitpix: 8,
        littleEndian: true,
        scl_slope: 1,
        scl_inter: 0,
        affine: [[1,0,0,0],[0,1,0,0],[0,0,1,0]],
        qform_code: 1,
        sform_code: 0
      };
    }
    export function readImage() {
      const voxels = new Uint8Array(64);
      voxels[21] = 1;
      voxels[22] = 2;
      return voxels.buffer;
    }
  `;
  await page.route("**/nifti-reader-js@0.8.1/+esm", route =>
    route.fulfill({ status: 200, contentType: "text/javascript", body: niftiStub })
  );
  await page.route("https://raw.githubusercontent.com/CerebralSystemsLab/CATLAS/main/CATLAS.nii", route =>
    route.fulfill({ status: 200, contentType: "application/octet-stream", body: "synthetic-nifti-fixture" })
  );
  const pageErrors = [];
  page.on("pageerror", error => pageErrors.push(error.message));
  await page.goto("http://127.0.0.1:4173/", { waitUntil: "domcontentloaded" });
  await page.getByRole("button", { name: "Gerçek CATLAS atlasını yükle" }).click();
  await expect(page.locator("#catAtlasStatus")).toContainText("3D atlas hazır", { timeout: 20000 });
  await expect(page.locator("#catAtlasViewport canvas")).toHaveCount(1);
  const region = page.locator("#catAtlasRegion");
  await expect(region.locator('option[value="1"]')).toContainText("Hipp");
  await expect(page.locator("#catAtlasDetails")).toContainText("Yüzey üçgenleri:");
  await region.selectOption("1");
  await expect(page.locator("#catAtlasRegionMetrics")).toContainText("Johnson S1 bölgesi: HippB (#1)");
  await expect(page.locator("#catAtlasDetails")).toContainText("Hipp · iki taraf");
  await region.selectOption("2");
  await expect(page.locator("#catAtlasDetails")).toContainText("IC · iki taraf");
  await region.selectOption("all");
  await expect(page.locator("#catAtlasDetails")).toContainText("Tüm etiketli bölgeler görünür");
  const softwareRegion = page.locator("#catAtlasSoftwareRegion");
  await expect(softwareRegion.locator('option[value="hippocampus"]')).toContainText("hippocampus");
  await softwareRegion.selectOption("hippocampus");
  await expect(page.locator("#catAtlasDetails")).toContainText("DIGI-CAT yazılım grubu: hippocampus");
  await expect(page.locator("#catAtlasDetails")).toContainText("Hipp");
  await expect(page.locator("#catAtlasDetails")).toContainText("işlevsel doğrulama yapılmadı");
  await expect(page.locator("#catAtlasRegionMetrics")).toContainText("Birden fazla CATLAS etiketi seçildi");
  expect(pageErrors).toEqual([]);
});


test("official CATLAS NIfTI file downloads and renders its real anatomical labels", async ({ page }) => {
  const pageErrors = [];
  const externalFailures = [];
  page.on("pageerror", error => pageErrors.push(error.message));
  page.on("response", response => {
    if (response.url().includes("raw.githubusercontent.com/CerebralSystemsLab/CATLAS/main/CATLAS.nii") && !response.ok()) {
      externalFailures.push(`${response.status()} ${response.url()}`);
    }
  });
  await page.goto("http://127.0.0.1:4173/", { waitUntil: "domcontentloaded" });
  await page.getByRole("button", { name: "Gerçek CATLAS atlasını yükle" }).click();
  await expect(page.locator("#catAtlasStatus")).toContainText("3D atlas hazır", { timeout: 60000 });
  await expect(page.locator("#catAtlasStatus")).toContainText("77 × 99 × 55 voxel");
  await expect(page.locator("#catAtlasViewport canvas")).toHaveCount(1);
  await expect(page.locator("#catAtlasRegion option")).toHaveCount(156);
  const coverageReport = await page.locator("#catAtlasDetails").textContent();
  console.log("REAL_CATLAS_SURFACE_COVERAGE " + coverageReport);
  expect(coverageReport).toMatch(new RegExp("yüzey etiketi kapsamı:\\s*\\d+/155"));
  expect(coverageReport).toContain("yüzeyde örneklenmeyen etiket:");
  await page.locator("#catAtlasRegion").selectOption("1");
  await expect(page.locator("#catAtlasRegionMetrics")).toContainText("Johnson S1 bölgesi: HippB (#1)");
  expect(externalFailures).toEqual([]);
  expect(pageErrors).toEqual([]);
});
