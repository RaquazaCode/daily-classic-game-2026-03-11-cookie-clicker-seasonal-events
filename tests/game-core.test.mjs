import assert from "node:assert/strict";
import test from "node:test";

import { createGame, input, renderGameToText, step } from "../src/game-core.js";

function approx(actual, expected, epsilon = 1e-6) {
  assert.ok(Math.abs(actual - expected) <= epsilon, `expected ${actual} ≈ ${expected}`);
}

test("createGame starts in title mode with baseline economy", () => {
  const state = createGame(42);
  assert.equal(state.mode, "title");
  assert.equal(state.cookies, 0);
  assert.equal(state.cookiesPerClick, 1);
  assert.equal(state.autoClickers, 0);
  const payload = JSON.parse(renderGameToText(state));
  assert.equal(payload.mode, "title");
  assert.equal(payload.event.name, "Spring Bloom");
});

test("clicking and buying auto-clicker updates score economy", () => {
  const state = createGame(100);
  input(state, "start");
  input(state, "clickCookie");
  approx(state.cookies, 1.5);

  state.cookies = 30;
  input(state, "buyAutoClicker");
  assert.equal(state.autoClickers, 1);
  assert.equal(state.cookies, 10);
});

test("deterministic loop applies seasonal multiplier and auto income", () => {
  const state = createGame(7);
  input(state, "start");
  state.autoClickers = 2;
  state.cookies = 0;

  step(state, 1000);
  approx(state.cookies, 3);

  step(state, 2000);
  approx(state.cookies, 9);
});

test("pause stops progression and reset returns fresh state", () => {
  const state = createGame(3);
  input(state, "start");
  state.autoClickers = 1;
  step(state, 1000);
  approx(state.cookies, 1.5);

  input(state, "togglePause");
  step(state, 1000);
  approx(state.cookies, 1.5);

  input(state, "resetRun");
  assert.equal(state.mode, "title");
  assert.equal(state.cookies, 0);
  assert.equal(state.autoClickers, 0);
});
