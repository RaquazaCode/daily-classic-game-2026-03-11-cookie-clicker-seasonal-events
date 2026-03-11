# Design Notes

## Goal
Create a deterministic Cookie Clicker MVP where seasonal event cycles materially change strategy while remaining easy to verify in unattended automation runs.

## Core Systems
- Deterministic fixed-step simulation (`100ms` ticks).
- Seasonal-event rotation with multiplier + duration table.
- Main-cookie click loop + auto-clicker economy.
- Golden-cookie collision bonus on canvas with deterministic spawn cadence.

## Controls
- `Enter`: start
- `Space`: click cookie
- `A`: buy auto-clicker
- `P`: pause/resume
- `R`: reset
- `F`: fullscreen toggle

## Determinism
- `window.advanceTime(ms)` steps the simulation in fixed increments.
- `window.render_game_to_text()` emits a compact JSON state for verifiable automation.

## Visual Direction
Warm bakery palette, simple HUD cards, single-canvas playfield, high-contrast overlays for title and pause states.
