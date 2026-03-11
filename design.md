# Design Notes

## Goal
Turn the original deterministic Cookie Clicker MVP into a session-driven bakery run that is understandable immediately, has meaningful progression, and stays fully verifiable in automation.

## Core Systems
- Deterministic fixed-step simulation (`100ms` ticks).
- Seasonal event rotation with multiplier + duration table.
- Layered economy with click upgrades, producer tiers, quest rewards, and a non-stacking seasonal surge meter.
- Deterministic golden-cookie spawn cadence with quest-linked surge rewards.
- Recommended-purchase system that keeps keyboard-first play viable.

## Controls
- `Enter`: start or resume the run.
- `Space`: bake cookies.
- `A`: buy the recommended next purchase.
- `1`-`7`: buy specific shop items.
- `P`: pause or resume.
- `R`: reset the run.
- `F`: fullscreen toggle.

## Determinism
- `window.advanceTime(ms)` steps the simulation in fixed increments.
- `window.render_game_to_text()` emits the same progression data used by the DOM shell.
- Playwright verification reaches progression milestones through real interaction rather than direct state mutation.

## Visual Direction
Cozy-luxe bakery editorial: warm cream surfaces, copper and cherry accents, serif display typography, layered translucent panels, restrained motion, and a canvas-first playfield wrapped by a guidance-heavy DOM shell.
