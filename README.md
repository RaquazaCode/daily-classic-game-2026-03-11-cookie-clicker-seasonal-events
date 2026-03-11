# daily-classic-game-2026-03-11-cookie-clicker-seasonal-events

<div align="center">
  <p><strong>A deterministic seasonal bakery run with guided progression, recommended purchases, golden-cookie surge windows, and a cozy-luxe presentation.</strong></p>
</div>

<div align="center">
  <img src="./artifacts/playwright/board-start.png" alt="Start screen" width="720" />
  <br />
  <img src="./artifacts/playwright/board-mid.png" alt="Mid-run gameplay" width="720" />
</div>

## Quick Start

```bash
pnpm install
pnpm dev
```

## How To Play

- Press `Enter` or click `Start Run` to begin.
- Bake cookies with `Space` or by clicking the large cookie.
- Press `A` to buy the recommended upgrade.
- Use `1`-`7` to buy specific shop items directly.
- Catch golden cookies on the canvas before they fade.
- Press `P` to pause, `R` to reset, and `F` to toggle fullscreen.

## Rules

- Seasonal events rotate on a deterministic timer and change all production multipliers.
- The shop unlocks in a fixed order based on lifetime cookies produced.
- Recommended purchase logic always targets the cheapest unlocked affordable item, or the cheapest unlocked item when you are short on cookies.
- Golden cookies spawn on a deterministic cadence and award bonus cookies plus surge charge.
- Completing quests advances the run toward Festival Launch while endless play remains available afterward.

## Scoring

- `score = floor(current cookies + lifetime cookies * 0.1 + completed quests * 25 + goldenCookiesCaught * 20)`
- Click upgrades raise active income.
- Producer tiers raise idle income.
- Seasonal Surge multiplies both click and idle output by `2.5x` for `12` seconds.

## Twist

- **Seasonal events**: Spring Bloom, Summer Rush, Autumn Calm, and Winter Chill each impose a different deterministic tempo, so the value of active clicking, purchases, and surge timing shifts across the session.

## Verification

- `pnpm test`
- `pnpm build`
- `pnpm capture`
- Deterministic hooks exposed: `window.advanceTime(ms)` and `window.render_game_to_text()`.
- Playwright capture verifies a real run without direct state mutation.

## Project Layout

- `src/game-core.js`: deterministic economy, quests, surge logic, and text-state hooks.
- `src/main.js`: canvas rendering, DOM section renderers, input wiring, and browser hooks.
- `src/styles.css`: cozy-luxe responsive shell and interaction styling.
- `tests/game-core.test.mjs`: deterministic core-behavior coverage.
- `tests/capture.spec.mjs`: Playwright progression capture and artifact generation.
- `docs/plans/implementation-plan.md`: original run plan.

## GIF Captures

- `clip-season-start.gif`: opening flow from title card to first recommended purchase.
- `clip-golden-catch.gif`: golden-cookie catch and surge ignition.
- `clip-idle-growth.gif`: mid-run idle scaling and pause/resume verification.
