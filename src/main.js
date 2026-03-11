import { QUESTS, createGame, input, renderGameToText, step } from "./game-core.js";

const canvas = document.getElementById("game-canvas");
const ctx = canvas.getContext("2d");

const dom = {
  shell: document.querySelector(".canvas-shell"),
  startCard: document.getElementById("start-card"),
  completeBanner: document.getElementById("complete-banner"),
  toast: document.getElementById("toast-pill"),
  stageName: document.getElementById("stage-name"),
  stageNext: document.getElementById("stage-next"),
  status: document.getElementById("status-message"),
  surgeFill: document.getElementById("surge-fill"),
  surgeCopy: document.getElementById("surge-copy"),
  questCounter: document.getElementById("quest-counter"),
  questTitle: document.getElementById("quest-title"),
  questDescription: document.getElementById("quest-description"),
  questReward: document.getElementById("quest-reward"),
  questProgress: document.getElementById("quest-progress"),
  recommendedCopy: document.getElementById("recommended-copy"),
  shopList: document.getElementById("shop-list"),
  notesEvent: document.getElementById("notes-event"),
  stats: {
    cookies: document.getElementById("stat-cookies"),
    total: document.getElementById("stat-total"),
    cps: document.getElementById("stat-cps"),
    click: document.getElementById("stat-click"),
    event: document.getElementById("stat-event"),
    eventTimer: document.getElementById("stat-event-timer"),
    score: document.getElementById("stat-score"),
    mode: document.getElementById("stat-mode")
  },
  controls: {
    start: document.getElementById("btn-start"),
    overlayStart: document.getElementById("btn-overlay-start"),
    click: document.getElementById("btn-click"),
    buy: document.getElementById("btn-buy"),
    pause: document.getElementById("btn-pause"),
    reset: document.getElementById("btn-reset")
  }
};

const board = {
  cookie: { x: 282, y: 320, r: 126 },
  pedestal: { x: 118, y: 472, w: 330, h: 72 },
  accentCard: { x: 500, y: 92, w: 220, h: 122 },
  statusCard: { x: 500, y: 238, w: 220, h: 120 }
};

const state = createGame(20260311);
window.__gameState = state;
window.__gameInputForTest = (action, payload) => input(state, action, payload);

let rafId = 0;
let lastFrame = performance.now();
const fx = {
  cookiePulseMs: 0,
  purchasePulseMs: 0,
  goldenPulseMs: 0
};

function getView() {
  return JSON.parse(renderGameToText(state));
}

function clamp01(value) {
  return Math.max(0, Math.min(1, value));
}

function easeOut(value) {
  const t = clamp01(value);
  return 1 - (1 - t) * (1 - t);
}

function formatCookies(value) {
  if (value >= 1000) {
    return `${Math.round(value).toLocaleString()} cookies`;
  }
  if (value >= 100) {
    return `${value.toFixed(1)} cookies`;
  }
  return `${value.toFixed(2).replace(/\.00$/, "")} cookies`;
}

function formatCompact(value) {
  if (value >= 1000) {
    return Math.round(value).toLocaleString();
  }
  return value.toFixed(2).replace(/\.00$/, "");
}

function triggerPulse(kind, duration = 240) {
  fx[kind] = Math.max(fx[kind], duration);
}

function tickFx(delta) {
  for (const key of Object.keys(fx)) {
    fx[key] = Math.max(0, fx[key] - delta);
  }
}

function drawRoundedRect(x, y, width, height, radius) {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + width - radius, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
  ctx.lineTo(x + width, y + height - radius);
  ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
  ctx.lineTo(x + radius, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function drawBackground(payload) {
  const palette = {
    "Spring Bloom": ["#fff3e3", "#f4c6bc", "#f7d28b"],
    "Summer Rush": ["#ffe4d1", "#ffbf75", "#f48d5f"],
    "Autumn Calm": ["#f8ebdc", "#d99e72", "#9b5939"],
    "Winter Chill": ["#f4ebe7", "#d8d7e6", "#ac9bb8"]
  }[payload.event.name] ?? ["#fff3e3", "#f4c6bc", "#f7d28b"];

  const gradient = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
  gradient.addColorStop(0, palette[0]);
  gradient.addColorStop(0.55, palette[1]);
  gradient.addColorStop(1, palette[2]);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.fillStyle = "rgba(255,255,255,0.34)";
  ctx.beginPath();
  ctx.arc(675, 120, 145, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "rgba(87, 45, 26, 0.08)";
  for (let i = 0; i < 24; i += 1) {
    ctx.fillRect((i * 37) % canvas.width, (i * 29) % canvas.height, 3, 3);
  }

  const counterGradient = ctx.createLinearGradient(0, 430, 0, canvas.height);
  counterGradient.addColorStop(0, "rgba(92, 55, 31, 0.12)");
  counterGradient.addColorStop(1, "rgba(52, 30, 18, 0.34)");
  ctx.fillStyle = counterGradient;
  ctx.fillRect(0, 428, canvas.width, 172);
}

function drawAccentCards(payload) {
  drawRoundedRect(board.accentCard.x, board.accentCard.y, board.accentCard.w, board.accentCard.h, 26);
  ctx.fillStyle = "rgba(33, 18, 14, 0.72)";
  ctx.fill();
  ctx.strokeStyle = "rgba(255, 237, 214, 0.55)";
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.fillStyle = "rgba(255, 239, 220, 0.78)";
  ctx.font = "600 16px 'Instrument Sans'";
  ctx.fillText("Seasonal Event", board.accentCard.x + 24, board.accentCard.y + 30);
  ctx.fillStyle = "#fff8f0";
  ctx.font = "700 29px 'Cormorant Garamond'";
  ctx.fillText(payload.event.name, board.accentCard.x + 24, board.accentCard.y + 68);
  ctx.font = "600 17px 'Instrument Sans'";
  ctx.fillText(`x${payload.event.multiplier.toFixed(2)} production`, board.accentCard.x + 24, board.accentCard.y + 98);

  drawRoundedRect(board.statusCard.x, board.statusCard.y, board.statusCard.w, board.statusCard.h, 26);
  ctx.fillStyle = "rgba(255, 246, 237, 0.65)";
  ctx.fill();
  ctx.strokeStyle = "rgba(108, 63, 38, 0.22)";
  ctx.stroke();

  ctx.fillStyle = "#55301f";
  ctx.font = "600 15px 'Instrument Sans'";
  ctx.fillText("Quest Focus", board.statusCard.x + 24, board.statusCard.y + 30);
  ctx.font = "700 24px 'Cormorant Garamond'";
  ctx.fillText(payload.activeQuest?.title ?? "Endless Bakery", board.statusCard.x + 24, board.statusCard.y + 66);
  ctx.font = "500 14px 'Instrument Sans'";
  wrapText(payload.activeQuest?.description ?? "Keep scaling production.", board.statusCard.x + 24, board.statusCard.y + 92, 175, 18);
}

function wrapText(text, x, y, maxWidth, lineHeight) {
  const words = text.split(" ");
  let line = "";
  let cursorY = y;
  for (const word of words) {
    const next = `${line}${word} `;
    if (ctx.measureText(next).width > maxWidth && line) {
      ctx.fillText(line.trim(), x, cursorY);
      line = `${word} `;
      cursorY += lineHeight;
    } else {
      line = next;
    }
  }
  if (line) {
    ctx.fillText(line.trim(), x, cursorY);
  }
}

function drawCookie(x, y, radius, baseFill, chipFill) {
  const cookieGradient = ctx.createRadialGradient(x - radius * 0.25, y - radius * 0.28, radius * 0.1, x, y, radius);
  cookieGradient.addColorStop(0, "#ffd8a6");
  cookieGradient.addColorStop(0.45, baseFill);
  cookieGradient.addColorStop(1, "#8e4e20");
  ctx.fillStyle = cookieGradient;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = "rgba(77, 36, 16, 0.48)";
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.fillStyle = chipFill;
  for (let i = 0; i < 12; i += 1) {
    const angle = (Math.PI * 2 * i) / 12;
    const chipRadius = radius * (0.08 + (i % 3) * 0.015);
    const spread = radius * (0.25 + (i % 4) * 0.12);
    ctx.beginPath();
    ctx.arc(x + Math.cos(angle) * spread, y + Math.sin(angle) * spread, chipRadius, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = "rgba(255,255,255,0.18)";
  ctx.beginPath();
  ctx.arc(x - radius * 0.22, y - radius * 0.28, radius * 0.28, 0, Math.PI * 2);
  ctx.fill();
}

function drawMainCookie(payload) {
  const pulse = easeOut(fx.cookiePulseMs / 240) * 0.07;
  const purchaseLift = easeOut(fx.purchasePulseMs / 240) * 0.04;
  const surgeWave = payload.surge.active ? 0.05 + Math.sin(performance.now() / 160) * 0.02 : 0;
  const scale = 1 + pulse + purchaseLift + surgeWave;
  const radius = board.cookie.r * scale;

  const ringProgress = payload.surge.active ? 1 : clamp01(payload.surge.charge / 100);
  ctx.save();
  ctx.translate(board.cookie.x, board.cookie.y);
  ctx.rotate(-Math.PI / 2);
  ctx.strokeStyle = payload.surge.active ? "rgba(129, 37, 61, 0.92)" : "rgba(123, 83, 47, 0.34)";
  ctx.lineWidth = 22;
  ctx.beginPath();
  ctx.arc(0, 0, radius + 20, 0, Math.PI * 2 * ringProgress);
  ctx.stroke();
  ctx.restore();

  ctx.fillStyle = "rgba(71, 33, 18, 0.20)";
  ctx.beginPath();
  ctx.ellipse(board.cookie.x + 10, board.cookie.y + 128, 140, 36, 0, 0, Math.PI * 2);
  ctx.fill();

  drawCookie(board.cookie.x, board.cookie.y, radius, "#cb7a33", "#523022");

  drawRoundedRect(board.pedestal.x, board.pedestal.y, board.pedestal.w, board.pedestal.h, 28);
  ctx.fillStyle = "rgba(255, 247, 238, 0.8)";
  ctx.fill();
  ctx.strokeStyle = "rgba(104, 60, 39, 0.18)";
  ctx.stroke();
  ctx.fillStyle = "#55301f";
  ctx.font = "700 28px 'Cormorant Garamond'";
  ctx.fillText("House Cookie", board.pedestal.x + 28, board.pedestal.y + 33);
  ctx.font = "500 16px 'Instrument Sans'";
  ctx.fillText("Bake fast. Buy the recommendation. Catch the gold.", board.pedestal.x + 28, board.pedestal.y + 56);
}

function drawGoldenCookie(payload) {
  if (!payload.goldenCookie) {
    return;
  }
  const pulse = easeOut(fx.goldenPulseMs / 240) * 0.08 + Math.sin(performance.now() / 150) * 0.03;
  const radius = payload.goldenCookie.radius * (1 + pulse);

  ctx.save();
  ctx.translate(payload.goldenCookie.x, payload.goldenCookie.y);
  ctx.fillStyle = "rgba(251, 211, 100, 0.18)";
  ctx.beginPath();
  ctx.arc(0, 0, radius + 26, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "rgba(255, 236, 180, 0.78)";
  ctx.lineWidth = 3;
  for (let i = 0; i < 8; i += 1) {
    ctx.rotate(Math.PI / 4);
    ctx.beginPath();
    ctx.moveTo(radius + 12, 0);
    ctx.lineTo(radius + 24, 0);
    ctx.stroke();
  }
  ctx.restore();

  drawCookie(payload.goldenCookie.x, payload.goldenCookie.y, radius, "#f1b542", "#8f5316");
}

function drawOverlay(payload) {
  if (payload.paused) {
    ctx.fillStyle = "rgba(20, 12, 9, 0.52)";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = "#fff5eb";
    ctx.font = "700 54px 'Cormorant Garamond'";
    ctx.fillText("Paused", 326, 310);
    ctx.font = "500 18px 'Instrument Sans'";
    ctx.fillText("Press P to return to the rush.", 286, 344);
  }
}

function drawCanvas(payload, delta) {
  tickFx(delta);
  drawBackground(payload);
  drawAccentCards(payload);
  drawMainCookie(payload);
  drawGoldenCookie(payload);
  drawOverlay(payload);
}

function renderQuestProgress(payload) {
  dom.questProgress.innerHTML = QUESTS.map((quest, index) => {
    const completed = payload.completion.completedQuestIds.includes(quest.id);
    const active = payload.activeQuest?.id === quest.id;
    return `
      <div class="quest-pill" data-completed="${completed}" data-active="${active}">
        <span>${index + 1}</span>
        <strong>${quest.title}</strong>
      </div>
    `;
  }).join("");
}

function renderShop(payload) {
  const recommendedId = payload.recommendedPurchase?.id ?? "";
  dom.shopList.innerHTML = payload.shop.map((item) => {
    const label = item.kind === "producer" ? `+${item.output} / sec` : `+${item.output} / click`;
    const stateLabel = item.maxed
      ? "Installed"
      : item.locked
        ? `Unlock at ${item.unlockAt} lifetime`
        : item.affordable
          ? "Ready to buy"
          : `Need ${formatCompact(Math.max(0, item.cost - payload.cookies))} more`;
    return `
      <article class="shop-card" data-recommended="${item.id === recommendedId}" data-locked="${item.locked}" data-maxed="${item.maxed}">
        <div class="shop-card-head">
          <div>
            <p class="shop-shortcut">${item.shortcut}</p>
            <h3>${item.name}</h3>
          </div>
          <strong>${formatCompact(item.cost)}</strong>
        </div>
        <p class="shop-description">${label}</p>
        <div class="shop-meta">
          <span>Owned ${item.owned}</span>
          <span>${stateLabel}</span>
        </div>
        <button class="button shop-button" type="button" data-buy-item="${item.id}">${item.locked ? "Inspect" : item.maxed ? "Installed" : "Buy"} <span>${item.shortcut}</span></button>
      </article>
    `;
  }).join("");
}

function syncControls(payload) {
  const modeLabel = payload.mode === "title" ? "title" : payload.paused ? "paused" : payload.completion.completed ? "complete" : "running";
  dom.stats.mode.textContent = modeLabel;
  dom.controls.start.innerHTML = payload.mode === "title" ? "Start Run <span>Enter</span>" : payload.paused ? "Resume Run <span>Enter</span>" : "Run Live <span>Enter</span>";
  dom.controls.pause.innerHTML = payload.paused ? "Resume <span>P</span>" : "Pause <span>P</span>";
  dom.controls.click.disabled = payload.mode === "title" || payload.paused;
  dom.controls.buy.disabled = payload.mode === "title";
  dom.controls.pause.disabled = payload.mode === "title";

  if (payload.recommendedPurchase) {
    dom.controls.buy.innerHTML = `Buy ${payload.recommendedPurchase.name} <span>A</span>`;
    dom.recommendedCopy.textContent = payload.recommendedPurchase.affordable
      ? `A buys ${payload.recommendedPurchase.name} right now.`
      : `A targets ${payload.recommendedPurchase.name} next.`;
  } else {
    dom.controls.buy.innerHTML = `Buy Recommended <span>A</span>`;
    dom.recommendedCopy.textContent = "A buys the next best move.";
  }
}

function syncDom(payload) {
  dom.shell.dataset.mode = payload.mode;
  dom.startCard.hidden = payload.mode !== "title";
  dom.completeBanner.hidden = !payload.completion.completed;
  dom.completeBanner.classList.toggle("is-visible", payload.completion.completed);

  dom.stageName.textContent = payload.stage.name;
  dom.stageNext.textContent = payload.stage.nextUnlock;
  dom.status.textContent = payload.statusMessage;
  dom.toast.textContent = payload.toast ?? "";
  dom.toast.classList.toggle("is-visible", Boolean(payload.toast));

  dom.stats.cookies.textContent = formatCompact(payload.cookies);
  dom.stats.total.textContent = `${formatCompact(payload.totalCookiesProduced)} lifetime`;
  dom.stats.cps.textContent = `${formatCompact(payload.rules.cookiesPerSecond)} / sec`;
  dom.stats.click.textContent = `${formatCompact(payload.rules.clickGain)} / click`;
  dom.stats.event.textContent = payload.event.name;
  dom.stats.eventTimer.textContent = `${Math.ceil(payload.event.remainingMs / 1000)}s left`;
  dom.stats.score.textContent = formatCompact(payload.score);

  dom.surgeFill.style.width = `${payload.surge.active ? 100 : payload.surge.charge}%`;
  dom.surgeCopy.textContent = payload.surge.active
    ? `Active x${payload.surge.multiplier.toFixed(1)} · ${Math.ceil(payload.surge.remainingMs / 1000)}s`
    : `${Math.round(payload.surge.charge)} / 100`;

  dom.questTitle.textContent = payload.activeQuest?.title ?? "Festival Launch complete";
  dom.questDescription.textContent = payload.activeQuest?.description ?? "Endless mode stays live. Keep scaling the bakery.";
  dom.questReward.textContent = payload.activeQuest ? `Reward: ${payload.activeQuest.reward}` : "Reward claimed";
  dom.questCounter.textContent = `${Math.min(payload.completion.completedQuestIds.length + 1, QUESTS.length)} / ${QUESTS.length}`;
  dom.notesEvent.textContent = `${payload.event.name} is active for ${Math.ceil(payload.event.remainingMs / 1000)} more seconds, shaping the current buy window.`;

  renderQuestProgress(payload);
  renderShop(payload);
  syncControls(payload);
}

function syncNow(delta = 16) {
  const payload = getView();
  drawCanvas(payload, delta);
  syncDom(payload);
}

function runInput(action, payload = {}) {
  if (action === "clickCookie") {
    triggerPulse("cookiePulseMs");
  }
  input(state, action, payload);
  if (state.lastAction === "buyItem" || state.lastAction === "buyRecommended") {
    triggerPulse("purchasePulseMs");
  }
  if (state.lastAction === "catchGoldenCookie") {
    triggerPulse("goldenPulseMs");
  }
  syncNow(16);
}

function toCanvasPoint(evt) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((evt.clientX - rect.left) / rect.width) * canvas.width,
    y: ((evt.clientY - rect.top) / rect.height) * canvas.height
  };
}

canvas.addEventListener("pointerdown", (evt) => {
  const point = toCanvasPoint(evt);
  if (state.mode === "title") {
    return;
  }
  runInput("pointerDown", point);
  const dx = point.x - board.cookie.x;
  const dy = point.y - board.cookie.y;
  if (dx * dx + dy * dy <= board.cookie.r * board.cookie.r && !state.paused) {
    runInput("clickCookie");
  }
});

dom.shopList.addEventListener("click", (evt) => {
  const button = evt.target.closest("[data-buy-item]");
  if (!button) {
    return;
  }
  runInput("buyItem", { itemId: button.dataset.buyItem });
});

dom.controls.start.addEventListener("click", () => runInput("start"));
dom.controls.overlayStart.addEventListener("click", () => runInput("start"));
dom.controls.click.addEventListener("click", () => runInput("clickCookie"));
dom.controls.buy.addEventListener("click", () => runInput("buyRecommended"));
dom.controls.pause.addEventListener("click", () => runInput("togglePause"));
dom.controls.reset.addEventListener("click", () => runInput("resetRun"));

window.addEventListener("keydown", (evt) => {
  const lower = evt.key.toLowerCase();
  if (evt.key === "Enter") {
    runInput("start");
    return;
  }
  if (evt.key === " ") {
    evt.preventDefault();
    if (state.mode !== "title" && !state.paused) {
      runInput("clickCookie");
    }
    return;
  }
  if (lower === "a") {
    if (state.mode !== "title") {
      runInput("buyRecommended");
    }
    return;
  }
  if (/^[1-7]$/.test(evt.key)) {
    if (state.mode !== "title") {
      runInput("buyByShortcut", { shortcut: evt.key });
    }
    return;
  }
  if (lower === "p") {
    if (state.mode !== "title") {
      runInput("togglePause");
    }
    return;
  }
  if (lower === "r") {
    runInput("resetRun");
    return;
  }
  if (lower === "f") {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
    } else {
      document.exitFullscreen().catch(() => {});
    }
  }
});

function frame(now) {
  const delta = Math.min(250, now - lastFrame);
  lastFrame = now;
  step(state, delta);
  syncNow(delta);
  rafId = requestAnimationFrame(frame);
}

document.addEventListener("fullscreenchange", () => syncNow(16));

window.advanceTime = (ms) => {
  const steps = Math.max(1, Math.round(ms / (1000 / 60)));
  for (let i = 0; i < steps; i += 1) {
    step(state, 1000 / 60);
  }
  syncNow(16);
};

window.render_game_to_text = () => renderGameToText(state);

syncNow(16);
rafId = requestAnimationFrame(frame);
window.addEventListener("beforeunload", () => cancelAnimationFrame(rafId));
