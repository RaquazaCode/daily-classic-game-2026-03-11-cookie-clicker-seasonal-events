import { createGame, input, renderGameToText, step } from "./game-core.js";

const canvas = document.getElementById("game-canvas");
const ctx = canvas.getContext("2d");
const hud = {
  mode: document.getElementById("hud-mode"),
  cookies: document.getElementById("hud-cookies"),
  score: document.getElementById("hud-score"),
  auto: document.getElementById("hud-auto"),
  event: document.getElementById("hud-event"),
  status: document.getElementById("hud-status")
};
const controls = {
  start: document.getElementById("btn-start"),
  click: document.getElementById("btn-click"),
  buy: document.getElementById("btn-buy"),
  pause: document.getElementById("btn-pause"),
  reset: document.getElementById("btn-reset")
};

const state = createGame(20260311);
window.__gameState = state;
window.__gameInputForTest = (action, payload) => input(state, action, payload);

let rafId = 0;
let lastFrame = performance.now();

function drawBackground() {
  const gradient = ctx.createLinearGradient(0, 0, 0, canvas.height);
  gradient.addColorStop(0, "#fef3c7");
  gradient.addColorStop(1, "#f8fafc");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
}

function drawCookie(x, y, radius, fill) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#5b3f1a";
  for (let i = 0; i < 8; i += 1) {
    const angle = (Math.PI * 2 * i) / 8;
    ctx.beginPath();
    ctx.arc(x + Math.cos(angle) * radius * 0.55, y + Math.sin(angle) * radius * 0.55, radius * 0.1, 0, Math.PI * 2);
    ctx.fill();
  }
}

function draw() {
  drawBackground();

  drawCookie(250, 320, 120, "#d97706");
  ctx.fillStyle = "#111827";
  ctx.font = "700 24px Georgia";
  ctx.fillText("Main Cookie", 180, 470);

  if (state.goldenCookie) {
    drawCookie(state.goldenCookie.x, state.goldenCookie.y, state.goldenCookie.radius, "#fbbf24");
    ctx.strokeStyle = "#92400e";
    ctx.lineWidth = 4;
    ctx.strokeRect(state.goldenCookie.x - 42, state.goldenCookie.y - 42, 84, 84);
  }

  ctx.fillStyle = "#1f2937";
  ctx.font = "600 18px Georgia";
  ctx.fillText("Seasonal Event", 510, 210);
  ctx.font = "700 28px Georgia";
  ctx.fillText(JSON.parse(renderGameToText(state)).event.name, 510, 245);

  if (state.mode === "title") {
    ctx.fillStyle = "rgba(17, 24, 39, 0.78)";
    ctx.fillRect(80, 80, 640, 440);
    ctx.fillStyle = "#f9fafb";
    ctx.font = "700 44px Georgia";
    ctx.fillText("Cookie Clicker", 220, 170);
    ctx.font = "500 24px Georgia";
    ctx.fillText("Twist: Seasonal Events", 230, 220);
    ctx.font = "500 20px Georgia";
    ctx.fillText("Enter: Start | Space: Click | A: Buy Auto | P: Pause | R: Reset", 110, 290);
    ctx.fillText("Click the golden cookie before it fades for a bonus.", 150, 330);
  }

  if (state.paused && state.mode === "running") {
    ctx.fillStyle = "rgba(17, 24, 39, 0.65)";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = "#f9fafb";
    ctx.font = "700 42px Georgia";
    ctx.fillText("PAUSED", 320, 300);
  }
}

function syncHud() {
  const payload = JSON.parse(renderGameToText(state));
  hud.mode.textContent = payload.mode;
  hud.cookies.textContent = String(payload.cookies);
  hud.score.textContent = String(payload.score);
  hud.auto.textContent = String(payload.autoClickers);
  hud.event.textContent = `${payload.event.name} x${payload.event.multiplier}`;
  hud.status.textContent = payload.lastAction;
}

function frame(now) {
  const delta = Math.min(250, now - lastFrame);
  lastFrame = now;
  step(state, delta);
  draw();
  syncHud();
  rafId = requestAnimationFrame(frame);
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
  if (state.mode === "running") {
    input(state, "pointerDown", point);
  }
  const dx = point.x - 250;
  const dy = point.y - 320;
  if (dx * dx + dy * dy <= 120 * 120 && state.mode === "running") {
    input(state, "clickCookie");
  }
  draw();
  syncHud();
});

controls.start.addEventListener("click", () => input(state, "start"));
controls.click.addEventListener("click", () => input(state, "clickCookie"));
controls.buy.addEventListener("click", () => input(state, "buyAutoClicker"));
controls.pause.addEventListener("click", () => input(state, "togglePause"));
controls.reset.addEventListener("click", () => input(state, "resetRun"));

window.addEventListener("keydown", (evt) => {
  if (evt.key === "Enter") input(state, "start");
  if (evt.key.toLowerCase() === "a") input(state, "buyAutoClicker");
  if (evt.key === " ") {
    evt.preventDefault();
    input(state, "clickCookie");
  }
  if (evt.key.toLowerCase() === "p") input(state, "togglePause");
  if (evt.key.toLowerCase() === "r") input(state, "resetRun");
  if (evt.key.toLowerCase() === "f") {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
    } else {
      document.exitFullscreen().catch(() => {});
    }
  }
});

document.addEventListener("fullscreenchange", () => {
  draw();
  syncHud();
});

window.advanceTime = (ms) => {
  const steps = Math.max(1, Math.round(ms / (1000 / 60)));
  for (let i = 0; i < steps; i += 1) {
    step(state, 1000 / 60);
  }
  draw();
  syncHud();
};

window.render_game_to_text = () => renderGameToText(state);

draw();
syncHud();
rafId = requestAnimationFrame(frame);

window.addEventListener("beforeunload", () => cancelAnimationFrame(rafId));
