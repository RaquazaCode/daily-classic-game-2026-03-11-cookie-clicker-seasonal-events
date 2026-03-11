const EVENT_ROTATION = [
  { name: "Spring Bloom", multiplier: 1.5, durationMs: 20000 },
  { name: "Summer Rush", multiplier: 2.0, durationMs: 15000 },
  { name: "Autumn Calm", multiplier: 1.25, durationMs: 25000 },
  { name: "Winter Chill", multiplier: 1.75, durationMs: 18000 }
];

const BASE_AUTO_CLICKER_COST = 20;
const GOLDEN_COOKIE_INTERVAL_MS = 12000;
const GOLDEN_COOKIE_LIFETIME_MS = 5000;

function pickGoldenCookiePosition(spawnIndex) {
  const x = 120 + ((spawnIndex * 137) % 560);
  const y = 150 + ((spawnIndex * 97) % 280);
  return { x, y, radius: 34 };
}

export function createGame(seed = 1) {
  return {
    seed,
    mode: "title",
    paused: false,
    cookies: 0,
    totalCookiesProduced: 0,
    cookiesPerClick: 1,
    autoClickers: 0,
    autoClickerCost: BASE_AUTO_CLICKER_COST,
    score: 0,
    elapsedMs: 0,
    accumulatorMs: 0,
    currentEventIndex: 0,
    eventElapsedMs: 0,
    goldenCookieTimerMs: 0,
    goldenCookie: null,
    goldenCookieSpawns: 0,
    goldenCookiesCaught: 0,
    lastAction: "title"
  };
}

function currentEvent(state) {
  return EVENT_ROTATION[state.currentEventIndex];
}

function rotateEventIfNeeded(state) {
  let event = currentEvent(state);
  while (state.eventElapsedMs >= event.durationMs) {
    state.eventElapsedMs -= event.durationMs;
    state.currentEventIndex = (state.currentEventIndex + 1) % EVENT_ROTATION.length;
    event = currentEvent(state);
  }
  return event;
}

function spawnGoldenCookie(state) {
  state.goldenCookieSpawns += 1;
  state.goldenCookie = {
    ...pickGoldenCookiePosition(state.goldenCookieSpawns),
    ttlMs: GOLDEN_COOKIE_LIFETIME_MS,
    value: 12
  };
}

function applyProductionTick(state, dtMs) {
  const event = rotateEventIfNeeded(state);
  const baseRate = state.autoClickers;
  const produced = (baseRate * event.multiplier * dtMs) / 1000;
  state.cookies += produced;
  state.totalCookiesProduced += produced;
  state.score = Math.floor(state.cookies + state.goldenCookiesCaught * 20);

  state.goldenCookieTimerMs += dtMs;
  if (!state.goldenCookie && state.goldenCookieTimerMs >= GOLDEN_COOKIE_INTERVAL_MS) {
    state.goldenCookieTimerMs = 0;
    spawnGoldenCookie(state);
  }

  if (state.goldenCookie) {
    state.goldenCookie.ttlMs -= dtMs;
    if (state.goldenCookie.ttlMs <= 0) {
      state.goldenCookie = null;
    }
  }
}

function canAdvance(state) {
  return state.mode === "running" && !state.paused;
}

export function step(state, ms) {
  if (!canAdvance(state)) {
    return;
  }

  const clamped = Math.max(0, ms);
  state.elapsedMs += clamped;
  state.eventElapsedMs += clamped;
  state.accumulatorMs += clamped;

  while (state.accumulatorMs >= 100) {
    applyProductionTick(state, 100);
    state.accumulatorMs -= 100;
  }
}

export function input(state, action, payload = {}) {
  if (action === "start") {
    state.mode = "running";
    state.paused = false;
    state.lastAction = "start";
    return;
  }

  if (action === "restart" || action === "resetRun") {
    const next = createGame(state.seed);
    Object.assign(state, next);
    state.lastAction = action;
    return;
  }

  if (action === "togglePause" && state.mode === "running") {
    state.paused = !state.paused;
    state.lastAction = action;
    return;
  }

  if (state.mode !== "running") {
    return;
  }

  if (action === "clickCookie") {
    const event = currentEvent(state);
    const gained = state.cookiesPerClick * event.multiplier;
    state.cookies += gained;
    state.totalCookiesProduced += gained;
    state.score = Math.floor(state.cookies + state.goldenCookiesCaught * 20);
    state.lastAction = action;
    return;
  }

  if (action === "buyAutoClicker" && state.cookies >= state.autoClickerCost) {
    state.cookies -= state.autoClickerCost;
    state.autoClickers += 1;
    state.autoClickerCost = Math.round(state.autoClickerCost * 1.35);
    state.lastAction = action;
    return;
  }

  if (action === "pointerDown") {
    const { x, y } = payload;
    if (state.goldenCookie) {
      const dx = x - state.goldenCookie.x;
      const dy = y - state.goldenCookie.y;
      const hit = dx * dx + dy * dy <= state.goldenCookie.radius * state.goldenCookie.radius;
      if (hit) {
        state.cookies += state.goldenCookie.value;
        state.totalCookiesProduced += state.goldenCookie.value;
        state.goldenCookiesCaught += 1;
        state.score = Math.floor(state.cookies + state.goldenCookiesCaught * 20);
        state.goldenCookie = null;
        state.lastAction = "catchGoldenCookie";
      }
    }
  }
}

export function renderGameToText(state) {
  const event = currentEvent(state);
  const payload = {
    mode: state.mode,
    paused: state.paused,
    coordinateSystem: "origin top-left; +x right; +y down; game board 0..800 x 0..600",
    cookies: Number(state.cookies.toFixed(2)),
    score: state.score,
    autoClickers: state.autoClickers,
    autoClickerCost: state.autoClickerCost,
    event: {
      name: event.name,
      multiplier: event.multiplier,
      remainingMs: Math.max(0, event.durationMs - state.eventElapsedMs)
    },
    goldenCookie: state.goldenCookie
      ? {
          x: state.goldenCookie.x,
          y: state.goldenCookie.y,
          radius: state.goldenCookie.radius,
          ttlMs: Math.max(0, Math.round(state.goldenCookie.ttlMs))
        }
      : null,
    goldenCookiesCaught: state.goldenCookiesCaught,
    rules: {
      clickGain: Number((state.cookiesPerClick * event.multiplier).toFixed(2)),
      autoGainPerSecond: Number((state.autoClickers * event.multiplier).toFixed(2)),
      goldenCookieValue: 12
    },
    lastAction: state.lastAction
  };

  return JSON.stringify(payload);
}

export { EVENT_ROTATION };
