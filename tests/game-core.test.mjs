import assert from "node:assert/strict";
import test from "node:test";

import { createGame, input, renderGameToText, step } from "../src/game-core.js";

function approx(actual, expected, epsilon = 1e-6) {
  assert.ok(Math.abs(actual - expected) <= epsilon, `expected ${actual} ≈ ${expected}`);
}

function parse(state) {
  return JSON.parse(renderGameToText(state));
}

test("createGame exposes the first quest, shop ladder, and recommended purchase", () => {
  const state = createGame(42);
  const payload = parse(state);

  assert.equal(payload.mode, "title");
  assert.equal(payload.stage.name, "Counter Warmup");
  assert.equal(payload.activeQuest.id, "earn-10-cookies");
  assert.equal(payload.recommendedPurchase.id, "buttered-gloves");
  assert.equal(payload.shop[0].id, "buttered-gloves");
  assert.equal(payload.shop[1].id, "apprentice-baker");
  assert.equal(payload.shop[2].locked, true);
  assert.equal(payload.surge.active, false);
});

test("buyRecommended reports the exact deficit when the target is not affordable", () => {
  const state = createGame(7);
  input(state, "start");
  input(state, "buyRecommended");

  const payload = parse(state);
  assert.equal(payload.recommendedPurchase.id, "buttered-gloves");
  assert.match(payload.statusMessage, /Need 12(?:\.0+)? more cookies for Buttered Gloves/);
  assert.equal(payload.lastAction, "buyRecommendedBlocked");
});

test("quest rewards and click upgrades raise click gain deterministically", () => {
  const state = createGame(100);
  input(state, "start");

  for (let i = 0; i < 8; i += 1) {
    input(state, "clickCookie");
  }

  let payload = parse(state);
  assert.equal(payload.activeQuest.id, "buy-first-apprentice");
  assert.ok(payload.cookies >= 22);

  input(state, "buyItem", { itemId: "buttered-gloves" });
  payload = parse(state);
  assert.equal(payload.shop.find((item) => item.id === "buttered-gloves").owned, 1);
  assert.equal(payload.rules.clickGain, 3);

  input(state, "clickCookie");
  approx(parse(state).cookies, 13);
});

test("golden cookie quest reward fills surge and surge multiplies production until expiry", () => {
  const state = createGame(11);
  input(state, "start");
  state.cookies = 200;
  state.totalCookiesProduced = 200;

  input(state, "buyItem", { itemId: "apprentice-baker" });
  input(state, "buyItem", { itemId: "oven-team" });
  state.goldenCookieTimerMs = 8000;
  step(state, 100);

  const golden = state.goldenCookie;
  assert.ok(golden, "expected golden cookie spawn");

  input(state, "pointerDown", { x: golden.x, y: golden.y });
  let payload = parse(state);
  assert.equal(payload.activeQuest.id, "festival-launch");
  assert.equal(payload.surge.charge, 68);

  for (let i = 0; i < 9; i += 1) {
    input(state, "clickCookie");
  }

  payload = parse(state);
  assert.equal(payload.surge.active, true);
  approx(payload.surge.multiplier, 2.5);

  const before = payload.cookies;
  step(state, 1000);
  const during = parse(state).cookies;
  assert.ok(during > before + 14, "surge should materially raise one-second production");

  step(state, 12000);
  payload = parse(state);
  assert.equal(payload.surge.active, false);
  assert.equal(payload.surge.charge, 0);
});

test("unlock thresholds and completion quest progress to festival launch", () => {
  const state = createGame(3);
  input(state, "start");

  state.totalCookiesProduced = 1005;
  state.cookies = 3000;
  state.completedQuestIds = [
    "earn-10-cookies",
    "buy-first-apprentice",
    "catch-golden-cookie",
    "buy-first-oven-team"
  ];
  state.activeQuestIndex = 4;

  input(state, "buyItem", { itemId: "delivery-scooter" });
  const payload = parse(state);

  assert.equal(payload.mode, "complete");
  assert.equal(payload.completion.completed, true);
  assert.equal(payload.activeQuest.id, "festival-launch");
  assert.equal(payload.shop.find((item) => item.id === "festival-truck").locked, false);
});

test("pause stops progression and reset restores the initial ladder", () => {
  const state = createGame(5);
  input(state, "start");
  state.cookies = 200;
  state.totalCookiesProduced = 200;
  input(state, "buyItem", { itemId: "apprentice-baker" });
  step(state, 1000);

  const afterRun = parse(state).cookies;
  input(state, "togglePause");
  step(state, 1000);
  approx(parse(state).cookies, afterRun);

  input(state, "resetRun");
  const payload = parse(state);
  assert.equal(payload.mode, "title");
  assert.equal(payload.shop.find((item) => item.id === "apprentice-baker").owned, 0);
  assert.equal(payload.activeQuest.id, "earn-10-cookies");
});
