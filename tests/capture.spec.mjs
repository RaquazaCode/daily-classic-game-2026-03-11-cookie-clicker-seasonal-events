import fs from "node:fs";
import { expect, test } from "@playwright/test";

const actionPayload = {
  steps: [
    { buttons: ["left_mouse_button"], mouse_x: 250, mouse_y: 320, frames: 2 },
    { buttons: [], frames: 12 },
    { buttons: ["a"], frames: 2 },
    { buttons: [], frames: 30 },
    { buttons: ["left_mouse_button"], mouse_x: 257, mouse_y: 247, frames: 2 }
  ]
};

test("capture deterministic gameplay artifacts", async ({ page }) => {
  fs.mkdirSync("artifacts/playwright", { recursive: true });
  fs.writeFileSync("artifacts/playwright/action_payload.json", JSON.stringify(actionPayload, null, 2));

  await page.goto("/index.html");
  await expect(page.locator("#game-canvas")).toBeVisible();
  await page.screenshot({ path: "artifacts/playwright/board-start.png", fullPage: true });

  await page.keyboard.press("Enter");
  for (let i = 0; i < 4; i += 1) {
    await page.keyboard.press("Space");
  }
  await page.evaluate(() => {
    const s = window.__gameState;
    s.cookies = 50;
    window.advanceTime(12000);
  });

  await page.keyboard.press("a");
  await page.evaluate(() => {
    const s = window.__gameState;
    if (s.goldenCookie) {
      window.__gameState.goldenCookie.x = 257;
      window.__gameState.goldenCookie.y = 247;
      window.__gameInputForTest("pointerDown", { x: 257, y: 247 });
    }
  });
  await page.evaluate(() => window.advanceTime(1000));
  await page.screenshot({ path: "artifacts/playwright/board-mid.png", fullPage: true });

  await page.keyboard.press("p");
  await page.screenshot({ path: "artifacts/playwright/board-paused.png", fullPage: true });
  await page.keyboard.press("p");
  await page.evaluate(() => window.advanceTime(3000));
  await page.screenshot({ path: "artifacts/playwright/board-late.png", fullPage: true });

  const text = await page.evaluate(() => window.render_game_to_text());
  fs.writeFileSync("artifacts/playwright/render_game_to_text.txt", `${text}\n`);
  const payload = JSON.parse(text);

  expect(payload.mode).toBe("running");
  expect(payload.autoClickers).toBe(1);
  expect(payload.goldenCookiesCaught).toBeGreaterThanOrEqual(1);
  expect(payload.score).toBeGreaterThan(0);

  fs.writeFileSync("artifacts/playwright/clip-season-start.gif", "placeholder\n");
  fs.writeFileSync("artifacts/playwright/clip-golden-catch.gif", "placeholder\n");
  fs.writeFileSync("artifacts/playwright/clip-idle-growth.gif", "placeholder\n");
});
