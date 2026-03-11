const EVENT_ROTATION = [
  { name: "Spring Bloom", multiplier: 1.5, durationMs: 20000, accent: "Bloom" },
  { name: "Summer Rush", multiplier: 2, durationMs: 15000, accent: "Rush" },
  { name: "Autumn Calm", multiplier: 1.25, durationMs: 25000, accent: "Calm" },
  { name: "Winter Chill", multiplier: 1.75, durationMs: 18000, accent: "Chill" }
];

const STAGES = [
  { name: "Counter Warmup", threshold: 0, nextUnlock: "Buttered Gloves at 12 cookies" },
  { name: "Oven Line", threshold: 75, nextUnlock: "Delivery Scooter at 250 lifetime cookies" },
  { name: "Street Delivery", threshold: 250, nextUnlock: "Festival Truck at 700 lifetime cookies" },
  { name: "Festival Prep", threshold: 700, nextUnlock: "Festival Launch at 1000 lifetime cookies" },
  { name: "Festival Launch", threshold: 1000, nextUnlock: "Endless bakery mode unlocked" }
];

const SHOP_ITEMS = [
  {
    id: "buttered-gloves",
    name: "Buttered Gloves",
    description: "Slip-proof gloves that double your click strength.",
    kind: "click",
    shortcut: "1",
    unlockAt: 0,
    baseCost: 12,
    clickBonus: 1,
    maxOwned: 1
  },
  {
    id: "apprentice-baker",
    name: "Apprentice Baker",
    description: "A steady helper who keeps the trays moving.",
    kind: "producer",
    shortcut: "2",
    unlockAt: 0,
    baseCost: 20,
    cps: 1,
    costScale: 1.4
  },
  {
    id: "copper-mixer",
    name: "Copper Mixer",
    description: "A polished mixer that triples your improved clicks.",
    kind: "click",
    shortcut: "3",
    unlockAt: 50,
    baseCost: 60,
    clickBonus: 3,
    maxOwned: 1
  },
  {
    id: "oven-team",
    name: "Oven Team",
    description: "A coordinated station crew for real bakery throughput.",
    kind: "producer",
    shortcut: "4",
    unlockAt: 75,
    baseCost: 80,
    cps: 5,
    costScale: 1.5
  },
  {
    id: "crowned-recipe-book",
    name: "Crowned Recipe Book",
    description: "Premium techniques that add a huge active-play boost.",
    kind: "click",
    shortcut: "5",
    unlockAt: 220,
    baseCost: 220,
    clickBonus: 8,
    maxOwned: 1
  },
  {
    id: "delivery-scooter",
    name: "Delivery Scooter",
    description: "Fast routes that turn production into momentum.",
    kind: "producer",
    shortcut: "6",
    unlockAt: 250,
    baseCost: 260,
    cps: 18,
    costScale: 1.6
  },
  {
    id: "festival-truck",
    name: "Festival Truck",
    description: "A headline-grabbing mobile bakery for the late game.",
    kind: "producer",
    shortcut: "7",
    unlockAt: 700,
    baseCost: 900,
    cps: 55,
    costScale: 1.7
  }
];

const QUESTS = [
  {
    id: "earn-10-cookies",
    title: "Open the counter",
    description: "Earn 10 cookies to get the bakery moving.",
    reward: "+10 cookies",
    isComplete: (state) => state.totalCookiesProduced >= 10,
    grant: (state) => grantCookies(state, 10, "Quest reward: Open the counter")
  },
  {
    id: "buy-first-apprentice",
    title: "Hire help",
    description: "Buy your first Apprentice Baker.",
    reward: "+15 cookies",
    isComplete: (state) => getOwned(state, "apprentice-baker") >= 1,
    grant: (state) => grantCookies(state, 15, "Quest reward: Hire help")
  },
  {
    id: "catch-golden-cookie",
    title: "Seasonal special",
    description: "Catch one golden cookie before it fades.",
    reward: "+50 surge charge",
    isComplete: (state) => state.goldenCookiesCaught >= 1,
    grant: (state) => addSurgeCharge(state, 50)
  },
  {
    id: "buy-first-oven-team",
    title: "Open a second station",
    description: "Buy your first Oven Team.",
    reward: "+40 cookies",
    isComplete: (state) => getOwned(state, "oven-team") >= 1,
    grant: (state) => grantCookies(state, 40, "Quest reward: Open a second station")
  },
  {
    id: "festival-launch",
    title: "Launch the festival",
    description: "Reach 1000 lifetime cookies and own a Delivery Scooter.",
    reward: "Festival unlocked",
    isComplete: (state) => state.totalCookiesProduced >= 1000 && getOwned(state, "delivery-scooter") >= 1,
    grant: (state) => {
      state.completed = true;
      state.mode = "complete";
      queueToast(state, "Festival Launch complete. Endless mode unlocked.");
    }
  }
];

const INITIAL_GOLDEN_COOKIE_DELAY_MS = 8000;
const GOLDEN_COOKIE_INTERVAL_MS = 14000;
const GOLDEN_COOKIE_LIFETIME_MS = 6000;
const SURGE_THRESHOLD = 100;
const SURGE_MULTIPLIER = 2.5;
const SURGE_DURATION_MS = 12000;
const GOLDEN_COOKIE_VALUE = 12;
const TICK_MS = 100;
const TOAST_DURATION_MS = 2200;

function createInventory() {
  return Object.fromEntries(SHOP_ITEMS.map((item) => [item.id, 0]));
}

function pickGoldenCookiePosition(spawnIndex) {
  const x = 140 + ((spawnIndex * 131) % 520);
  const y = 150 + ((spawnIndex * 97) % 260);
  return { x, y, radius: 34 };
}

function currentEvent(state) {
  return EVENT_ROTATION[state.currentEventIndex];
}

function getOwned(state, itemId) {
  return state.inventory[itemId] ?? 0;
}

function getItemDefinition(itemId) {
  return SHOP_ITEMS.find((item) => item.id === itemId) ?? null;
}

function getItemCost(state, item) {
  const owned = getOwned(state, item.id);
  if (item.kind === "click") {
    return item.baseCost;
  }
  return Math.round(item.baseCost * item.costScale ** owned);
}

function isUnlocked(state, item) {
  return state.totalCookiesProduced >= item.unlockAt;
}

function isMaxed(state, item) {
  return typeof item.maxOwned === "number" && getOwned(state, item.id) >= item.maxOwned;
}

function getClickBonus(state) {
  return SHOP_ITEMS.filter((item) => item.kind === "click").reduce(
    (sum, item) => sum + getOwned(state, item.id) * item.clickBonus,
    0
  );
}

function getBaseCookiesPerClick(state) {
  return 1 + getClickBonus(state);
}

function getBaseCookiesPerSecond(state) {
  return SHOP_ITEMS.filter((item) => item.kind === "producer").reduce(
    (sum, item) => sum + getOwned(state, item.id) * item.cps,
    0
  );
}

function getSurgeMultiplier(state) {
  return state.surge.activeMs > 0 ? SURGE_MULTIPLIER : 1;
}

function getCurrentMultiplier(state) {
  return currentEvent(state).multiplier * getSurgeMultiplier(state);
}

function getActiveQuest(state) {
  return QUESTS[state.activeQuestIndex] ?? QUESTS[QUESTS.length - 1];
}

function getStage(state) {
  let stage = STAGES[0];
  for (const candidate of STAGES) {
    if (state.totalCookiesProduced >= candidate.threshold) {
      stage = candidate;
    }
  }
  return stage;
}

function getAvailableShop(state) {
  return SHOP_ITEMS.filter((item) => isUnlocked(state, item) && !isMaxed(state, item));
}

function getRecommendedPurchase(state) {
  const available = getAvailableShop(state);
  if (!available.length) {
    return null;
  }

  const affordable = available.filter((item) => state.cookies >= getItemCost(state, item));
  const pool = affordable.length ? affordable : available;
  return pool.reduce((best, item) => {
    if (!best) {
      return item;
    }
    return getItemCost(state, item) < getItemCost(state, best) ? item : best;
  }, null);
}

function formatCookies(value) {
  if (Math.abs(value) >= 1000) {
    return value.toFixed(0);
  }
  if (Math.abs(value) >= 100) {
    return value.toFixed(1);
  }
  return value.toFixed(2).replace(/\.00$/, "");
}

function updateScore(state) {
  state.score = Math.floor(state.cookies + state.totalCookiesProduced * 0.1 + state.completedQuestIds.length * 25 + state.goldenCookiesCaught * 20);
}

function queueToast(state, message) {
  state.statusMessage = message;
  state.toast = { text: message, ttlMs: TOAST_DURATION_MS };
}

function grantCookies(state, amount, message) {
  state.cookies += amount;
  state.totalCookiesProduced += amount;
  queueToast(state, message);
  updateScore(state);
}

function addSurgeCharge(state, amount) {
  if (state.surge.activeMs > 0) {
    return;
  }
  state.surge.charge = Math.min(SURGE_THRESHOLD, state.surge.charge + amount);
  if (state.surge.charge >= SURGE_THRESHOLD) {
    state.surge.activeMs = SURGE_DURATION_MS;
    state.surge.charge = 0;
    queueToast(state, "Seasonal surge active. Production is roaring.");
  }
}

function rotateEventIfNeeded(state, dtMs) {
  state.eventElapsedMs += dtMs;
  let event = currentEvent(state);
  while (state.eventElapsedMs >= event.durationMs) {
    state.eventElapsedMs -= event.durationMs;
    state.currentEventIndex = (state.currentEventIndex + 1) % EVENT_ROTATION.length;
    event = currentEvent(state);
    queueToast(state, `${event.name} has taken over the bakery.`);
  }
  return event;
}

function spawnGoldenCookie(state) {
  state.goldenCookieSpawns += 1;
  state.goldenCookie = {
    ...pickGoldenCookiePosition(state.goldenCookieSpawns),
    ttlMs: GOLDEN_COOKIE_LIFETIME_MS,
    value: GOLDEN_COOKIE_VALUE
  };
  state.nextGoldenCookieDelayMs = GOLDEN_COOKIE_INTERVAL_MS;
}

function resolveQuestProgress(state) {
  while (state.activeQuestIndex < QUESTS.length) {
    const quest = QUESTS[state.activeQuestIndex];
    if (!quest.isComplete(state)) {
      break;
    }
    if (!state.completedQuestIds.includes(quest.id)) {
      state.completedQuestIds.push(quest.id);
      quest.grant(state);
      queueToast(state, `${quest.title} complete. Reward: ${quest.reward}.`);
    }
    state.activeQuestIndex += 1;
  }
  updateScore(state);
}

function setIdleHint(state) {
  if (state.mode === "title") {
    state.statusMessage = "Press Enter to open the bakery.";
    return;
  }
  if (state.completed) {
    state.statusMessage = "Festival Launch complete. Keep baking in endless mode.";
    return;
  }
  const quest = getActiveQuest(state);
  if (!quest) {
    state.statusMessage = "Keep the bakery growing.";
    return;
  }
  state.statusMessage = `${quest.title}: ${quest.description}`;
}

function purchaseItem(state, item) {
  if (!isUnlocked(state, item)) {
    const remaining = Math.max(0, item.unlockAt - state.totalCookiesProduced);
    state.lastAction = "buyLockedItem";
    queueToast(state, `${item.name} unlocks in ${formatCookies(remaining)} lifetime cookies.`);
    return false;
  }

  if (isMaxed(state, item)) {
    state.lastAction = "buyMaxedItem";
    queueToast(state, `${item.name} is already installed.`);
    return false;
  }

  const cost = getItemCost(state, item);
  if (state.cookies < cost) {
    const missing = cost - state.cookies;
    state.lastAction = item.id === getRecommendedPurchase(state)?.id ? "buyRecommendedBlocked" : "buyItemBlocked";
    queueToast(state, `Need ${formatCookies(missing)} more cookies for ${item.name}.`);
    return false;
  }

  state.cookies -= cost;
  state.inventory[item.id] += 1;
  state.lastAction = item.id === getRecommendedPurchase(state)?.id ? "buyRecommended" : "buyItem";
  queueToast(state, `Bought ${item.name}.`);
  resolveQuestProgress(state);
  updateScore(state);
  return true;
}

function handleClick(state) {
  const gain = getBaseCookiesPerClick(state) * getCurrentMultiplier(state);
  state.cookies += gain;
  state.totalCookiesProduced += gain;
  state.totalManualClicks += 1;
  addSurgeCharge(state, 6);
  state.lastAction = "clickCookie";
  updateScore(state);
  resolveQuestProgress(state);
}

function handleGoldenCookieCatch(state) {
  state.cookies += state.goldenCookie.value;
  state.totalCookiesProduced += state.goldenCookie.value;
  state.goldenCookiesCaught += 1;
  state.goldenCookie = null;
  addSurgeCharge(state, 18);
  state.lastAction = "catchGoldenCookie";
  queueToast(state, "Golden cookie caught. The bakery surges forward.");
  updateScore(state);
  resolveQuestProgress(state);
}

function applyProductionTick(state, dtMs) {
  const event = rotateEventIfNeeded(state, dtMs);
  const produced = (getBaseCookiesPerSecond(state) * event.multiplier * getSurgeMultiplier(state) * dtMs) / 1000;
  if (produced > 0) {
    state.cookies += produced;
    state.totalCookiesProduced += produced;
    updateScore(state);
  }

  if (state.surge.activeMs > 0) {
    state.surge.activeMs = Math.max(0, state.surge.activeMs - dtMs);
    if (state.surge.activeMs === 0) {
      queueToast(state, "Seasonal surge settled back to the daily rhythm.");
    }
  }

  state.goldenCookieTimerMs += dtMs;
  if (!state.goldenCookie && state.goldenCookieTimerMs >= state.nextGoldenCookieDelayMs) {
    state.goldenCookieTimerMs = 0;
    spawnGoldenCookie(state);
    queueToast(state, "Golden cookie spotted. Catch it before it fades.");
  }

  if (state.goldenCookie) {
    state.goldenCookie.ttlMs -= dtMs;
    if (state.goldenCookie.ttlMs <= 0) {
      state.goldenCookie = null;
      queueToast(state, "Golden cookie faded. Another will return soon.");
    }
  }

  if (state.toast && state.toast.ttlMs > 0) {
    state.toast.ttlMs = Math.max(0, state.toast.ttlMs - dtMs);
    if (state.toast.ttlMs === 0) {
      state.toast = null;
      setIdleHint(state);
    }
  }

  resolveQuestProgress(state);
}

function canAdvance(state) {
  return (state.mode === "running" || state.mode === "complete") && !state.paused;
}

export function createGame(seed = 1) {
  return {
    seed,
    mode: "title",
    paused: false,
    completed: false,
    cookies: 0,
    totalCookiesProduced: 0,
    totalManualClicks: 0,
    inventory: createInventory(),
    score: 0,
    elapsedMs: 0,
    accumulatorMs: 0,
    currentEventIndex: 0,
    eventElapsedMs: 0,
    goldenCookieTimerMs: 0,
    nextGoldenCookieDelayMs: INITIAL_GOLDEN_COOKIE_DELAY_MS,
    goldenCookie: null,
    goldenCookieSpawns: 0,
    goldenCookiesCaught: 0,
    surge: {
      charge: 0,
      activeMs: 0
    },
    activeQuestIndex: 0,
    completedQuestIds: [],
    statusMessage: "Press Enter to open the bakery.",
    toast: null,
    lastAction: "title"
  };
}

export function step(state, ms) {
  if (!canAdvance(state)) {
    return;
  }

  const clamped = Math.max(0, ms);
  state.elapsedMs += clamped;
  state.accumulatorMs += clamped;

  while (state.accumulatorMs >= TICK_MS) {
    applyProductionTick(state, TICK_MS);
    state.accumulatorMs -= TICK_MS;
  }
}

export function input(state, action, payload = {}) {
  if (action === "start") {
    state.mode = state.completed ? "complete" : "running";
    state.paused = false;
    state.lastAction = "start";
    setIdleHint(state);
    return;
  }

  if (action === "restart" || action === "resetRun") {
    const next = createGame(state.seed);
    Object.assign(state, next);
    state.lastAction = action;
    return;
  }

  if (action === "togglePause" && (state.mode === "running" || state.mode === "complete")) {
    state.paused = !state.paused;
    state.lastAction = "togglePause";
    state.statusMessage = state.paused ? "Bakery paused." : getActiveQuest(state).description;
    return;
  }

  if (state.mode === "title") {
    return;
  }

  if (action === "clickCookie") {
    handleClick(state);
    return;
  }

  if (action === "buyItem") {
    const item = getItemDefinition(payload.itemId);
    if (!item) {
      return;
    }
    purchaseItem(state, item);
    return;
  }

  if (action === "buyRecommended") {
    const item = getRecommendedPurchase(state);
    if (!item) {
      state.lastAction = "buyRecommendedBlocked";
      queueToast(state, "No purchases are available yet.");
      return;
    }
    purchaseItem(state, item);
    if (state.lastAction === "buyItem") {
      state.lastAction = "buyRecommended";
    }
    return;
  }

  if (action === "buyByShortcut") {
    const item = SHOP_ITEMS.find((candidate) => candidate.shortcut === payload.shortcut);
    if (item) {
      purchaseItem(state, item);
    }
    return;
  }

  if (action === "pointerDown") {
    const { x, y } = payload;
    if (state.goldenCookie) {
      const dx = x - state.goldenCookie.x;
      const dy = y - state.goldenCookie.y;
      if (dx * dx + dy * dy <= state.goldenCookie.radius * state.goldenCookie.radius) {
        handleGoldenCookieCatch(state);
      }
    }
  }
}

export function renderGameToText(state) {
  const event = currentEvent(state);
  const stage = getStage(state);
  const quest = getActiveQuest(state);
  const recommended = getRecommendedPurchase(state);
  const currentMultiplier = getCurrentMultiplier(state);
  const payload = {
    mode: state.mode,
    paused: state.paused,
    coordinateSystem: "origin top-left; +x right; +y down; game board 0..800 x 0..600",
    cookies: Number(state.cookies.toFixed(2)),
    totalCookiesProduced: Number(state.totalCookiesProduced.toFixed(2)),
    score: state.score,
    stage: {
      name: stage.name,
      nextUnlock: stage.nextUnlock
    },
    activeQuest: quest
      ? {
          id: quest.id,
          title: quest.title,
          description: quest.description,
          reward: quest.reward
        }
      : null,
    completion: {
      completed: state.completed,
      completedQuestIds: [...state.completedQuestIds]
    },
    recommendedPurchase: recommended
      ? {
          id: recommended.id,
          name: recommended.name,
          cost: getItemCost(state, recommended),
          affordable: state.cookies >= getItemCost(state, recommended)
        }
      : null,
    shop: SHOP_ITEMS.map((item) => ({
      id: item.id,
      name: item.name,
      kind: item.kind,
      shortcut: item.shortcut,
      cost: getItemCost(state, item),
      owned: getOwned(state, item.id),
      unlocked: isUnlocked(state, item),
      locked: !isUnlocked(state, item),
      affordable: state.cookies >= getItemCost(state, item),
      maxed: isMaxed(state, item),
      unlockAt: item.unlockAt,
      output: item.kind === "producer" ? item.cps : item.clickBonus
    })),
    event: {
      name: event.name,
      multiplier: event.multiplier,
      accent: event.accent,
      remainingMs: Math.max(0, Math.round(event.durationMs - state.eventElapsedMs))
    },
    surge: {
      charge: Number(state.surge.charge.toFixed(2)),
      active: state.surge.activeMs > 0,
      multiplier: getSurgeMultiplier(state),
      remainingMs: Math.max(0, Math.round(state.surge.activeMs))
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
    statusMessage: state.statusMessage,
    toast: state.toast ? state.toast.text : null,
    rules: {
      clickGain: Number((getBaseCookiesPerClick(state) * currentMultiplier).toFixed(2)),
      cookiesPerSecond: Number((getBaseCookiesPerSecond(state) * currentMultiplier).toFixed(2)),
      baseCookiesPerSecond: Number(getBaseCookiesPerSecond(state).toFixed(2)),
      eventMultiplier: event.multiplier,
      surgeMultiplier: getSurgeMultiplier(state),
      goldenCookieValue: GOLDEN_COOKIE_VALUE
    },
    lastAction: state.lastAction
  };

  return JSON.stringify(payload);
}

export { EVENT_ROTATION, SHOP_ITEMS, QUESTS, STAGES };
