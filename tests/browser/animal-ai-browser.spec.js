import { test, expect } from "@playwright/test";

test("Animal-AI browser brain adapter loads and makes discrete decisions", async ({ page }) => {
  await page.goto("http://127.0.0.1:4173/demo.html", { waitUntil: "networkidle" });
  await expect(page.getByRole("heading", { name: /Animal-AI ortamında/ })).toBeVisible();

  const result = await page.evaluate(async () => {
    await import("/digicat-web-brain.js");
    const brain = window.DIGICATWebBrain;
    const ready = brain?.ready === true;
    const first = brain?.getAction(JSON.stringify({
      rayFractions: [0.9, 0.8, 0.95],
      rayTags: ["arena", "goodGoal", "Movable"],
      health: 100,
      velocityY: 0,
      visualSignal: 0.2,
      reward: 0
    }));
    const second = brain?.getAction(JSON.stringify({
      rayFractions: [0.12, 0.7, 0.8],
      rayTags: ["arena", "badGoal", "DeathZone"],
      health: 96,
      velocityY: 0.1,
      visualSignal: 0.4,
      reward: -0.1
    }));
    return {
      ready,
      first,
      second,
      decisions: brain?.decisions,
      snapshot: brain?.snapshot()
    };
  });

  expect(result.ready).toBe(true);
  expect(Number.isInteger(result.first)).toBe(true);
  expect(Number.isInteger(result.second)).toBe(true);
  expect(result.decisions).toBe(2);
  expect(result.snapshot).toBeTruthy();
});
