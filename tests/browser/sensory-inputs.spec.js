import { test, expect } from "@playwright/test";

test("scene visibility and food scent become sensory inputs", async ({ page }) => {
  await page.goto("http://127.0.0.1:4173/", { waitUntil: "networkidle" });
  const result = await page.evaluate(async () => {
    const { deriveSceneSensoryInputs } = await import("/scene-sensory-inputs.js");
    return {
      visibleToy: deriveSceneSensoryInputs({ attention: { toy: 0.8, food: 0.2, owner: 0.4 }, foodScent: 0.3 }),
      nearbyFood: deriveSceneSensoryInputs({ attention: { food: 0.65 }, foodScent: 0.9 }),
      preserveStrongerInput: deriveSceneSensoryInputs({ attention: { toy: 0.3 }, foodScent: 0.2 }, { visual: 0.7, smell: 0.6 }),
      clampOutOfRangeValues: deriveSceneSensoryInputs({ attention: { toy: 1.8, food: -0.4 }, foodScent: 2 }, { visual: -1, smell: 0.4 }),
      ignoreInvalidValues: deriveSceneSensoryInputs({ attention: { toy: NaN, food: Infinity }, foodScent: "0.9" }),
      emptyScene: deriveSceneSensoryInputs({}),
      nullContainers: deriveSceneSensoryInputs(null, null),
      nullAttention: deriveSceneSensoryInputs({ attention: null, foodScent: 0.2 }, { visual: 0.3 }),
      primitiveContainers: deriveSceneSensoryInputs("invalid", 7)
    };
  });
  expect(result.visibleToy).toEqual({ visual: 0.8, smell: 0.3 });
  expect(result.nearbyFood).toEqual({ visual: 0.65, smell: 0.9 });
  expect(result.preserveStrongerInput).toEqual({ visual: 0.7, smell: 0.6 });
  expect(result.clampOutOfRangeValues).toEqual({ visual: 1, smell: 1 });
  expect(result.ignoreInvalidValues).toEqual({ visual: 0, smell: 0 });
  expect(result.emptyScene).toEqual({ visual: 0, smell: 0 });
  expect(result.nullContainers).toEqual({ visual: 0, smell: 0 });
  expect(result.nullAttention).toEqual({ visual: 0.3, smell: 0.2 });
  expect(result.primitiveContainers).toEqual({ visual: 0, smell: 0 });
});
