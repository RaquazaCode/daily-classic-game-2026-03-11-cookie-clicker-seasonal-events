Original prompt: Automation nightly run for Daily Classic Game. Build today's queued game with one twist, verify, publish repo/PR/deploy, and update automation records.

## Progress Log
- Created new canonical game folder and required directory structure.
- Selected game: Cookie Clicker.
- Twist: Seasonal events.
- Next: add failing tests for deterministic loop, scoring, pause/reset, and seasonal multiplier behavior.
- Implemented deterministic game core + browser renderer with seasonal-event twist.
- Added hooks: window.advanceTime(ms) and window.render_game_to_text().
- Added unit tests and Playwright capture spec with action payload using web_game_playwright_client-compatible schema.
- Replaced the single auto-clicker loop with a deterministic session ladder: click upgrades, producer tiers, quests, and Seasonal Surge.
- Rebuilt the UI around onboarding, stage progression, a visible shop rail, and explicit `A` purchase feedback.
- Replaced the capture test's direct state mutation with a real Playwright progression path and refreshed artifacts.
