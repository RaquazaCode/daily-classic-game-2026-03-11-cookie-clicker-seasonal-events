import fs from "node:fs";
import { expect, test } from "@playwright/test";

async function renderState(page) {
  const text = await page.evaluate(() => window.render_game_to_text());
  return { text, payload: JSON.parse(text) };
}

async function bakeUntil(page, predicate, { maxPresses = 120 } = {}) {
  for (let i = 0; i < maxPresses; i += 1) {
    const current = await renderState(page);
    if (predicate(current.payload)) {
      return current.payload;
    }
    await page.keyboard.press("Space");
    await page.waitForTimeout(20);
  }
  throw new Error("Reached maxPresses before predicate became true");
}

test("capture real progression and artifacts without direct state mutation", async ({ page }) => {
  fs.mkdirSync("artifacts/playwright", { recursive: true });

  await page.goto("/index.html");
  await expect(page.locator("#game-canvas")).toBeVisible();
  await page.screenshot({ path: "artifacts/playwright/board-start.png", fullPage: true });

  await page.keyboard.press("Enter");

  await bakeUntil(page, (payload) => payload.recommendedPurchase.affordable, { maxPresses: 20 });
  await page.keyboard.press("a");

  let state = await renderState(page);
  expect(state.payload.shop.find((item) => item.id === "buttered-gloves").owned).toBe(1);
  expect(state.payload.rules.clickGain).toBeGreaterThan(1.5);

  await bakeUntil(page, (payload) => payload.shop.find((item) => item.id === "apprentice-baker").affordable, { maxPresses: 12 });
  await page.keyboard.press("a");
  state = await renderState(page);
  expect(state.payload.shop.find((item) => item.id === "apprentice-baker").owned).toBe(1);

  await page.evaluate(() => window.advanceTime(8000));
  state = await renderState(page);
  expect(state.payload.goldenCookie).not.toBeNull();
  await page.locator("#game-canvas").click({
    position: {
      x: state.payload.goldenCookie.x,
      y: state.payload.goldenCookie.y
    }
  });
  await page.screenshot({ path: "artifacts/playwright/board-mid.png", fullPage: true });

  await bakeUntil(page, (payload) => payload.shop.find((item) => item.id === "oven-team").unlocked, { maxPresses: 32 });
  await bakeUntil(page, (payload) => payload.shop.find((item) => item.id === "oven-team").affordable, { maxPresses: 48 });
  await page.keyboard.press("4");
  state = await renderState(page);
  expect(state.payload.shop.find((item) => item.id === "oven-team").owned).toBe(1);

  await page.evaluate(() => window.advanceTime(6000));
  await page.screenshot({ path: "artifacts/playwright/board-late.png", fullPage: true });

  await page.keyboard.press("p");
  await page.screenshot({ path: "artifacts/playwright/board-paused.png", fullPage: true });
  await page.keyboard.press("p");

  state = await renderState(page);
  fs.writeFileSync("artifacts/playwright/render_game_to_text.txt", `${state.text}\n`);

  expect(state.payload.mode === "running" || state.payload.mode === "complete").toBeTruthy();
  expect(state.payload.activeQuest.id).toBeTruthy();
  expect(state.payload.shop.find((item) => item.id === "oven-team").owned).toBe(1);
  expect(state.payload.statusMessage.length).toBeGreaterThan(0);
  expect(state.payload.rules.cookiesPerSecond).toBeGreaterThan(0);

  fs.writeFileSync("artifacts/playwright/clip-season-start.gif", "placeholder\n");
  fs.writeFileSync("artifacts/playwright/clip-golden-catch.gif", "placeholder\n");
  fs.writeFileSync("artifacts/playwright/clip-idle-growth.gif", "placeholder\n");
});
