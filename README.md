# daily-classic-game-2026-03-11-cookie-clicker-seasonal-events

<div align="center">
  <p><strong>Deterministic Cookie Clicker MVP with a rotating seasonal-event economy and golden-cookie collision bonus.</strong></p>
</div>

<div align="center">
  <img src="./artifacts/playwright/board-mid.png" alt="Gameplay preview" width="720" />
</div>

## Quick Start

```bash
pnpm install
pnpm dev
```

## How To Play

- Press `Enter` to start.
- Click the main cookie (or press `Space`) to gain cookies.
- Press `A` to buy an auto-clicker when affordable.
- Catch golden cookies on the board for instant bonus cookies.
- Press `P` to pause/resume and `R` to reset the run.
- Press `F` to toggle fullscreen.

## Rules

- Seasonal events rotate on a deterministic timer and apply production multipliers.
- Auto-clickers generate cookies every tick using the active seasonal multiplier.
- Golden cookies spawn on a deterministic interval and expire if not clicked in time.
- No progression occurs while paused.

## Scoring

- `score = floor(current cookies + goldenCookiesCaught * 20)`
- Higher seasonal multipliers increase click and idle growth rates.

## Twist

- **Seasonal events**: Spring, Summer, Autumn, and Winter cycles each apply a different multiplier and duration, creating deterministic tempo changes.

## Verification

- `pnpm test`
- `pnpm build`
- `pnpm capture`
- Deterministic hooks exposed: `window.advanceTime(ms)` and `window.render_game_to_text()`.

## Project Layout

- `src/game-core.js`: deterministic simulation and rules.
- `src/main.js`: canvas rendering, input wiring, browser hook exposure.
- `tests/game-core.test.mjs`: deterministic unit checks.
- `tests/capture.spec.mjs`: Playwright capture and render-text assertions.
- `docs/plans/implementation-plan.md`: run plan.

## GIF Captures

- `clip-season-start.gif`
- `clip-golden-catch.gif`
- `clip-idle-growth.gif`
