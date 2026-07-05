# Google Gemini API

**Model:** `gemini-3.5-flash` (hardcoded in `services/localAI.js:55`)
**Access:** raw REST `fetch()` to `generativelanguage.googleapis.com` — no `@google/genai` SDK
dependency, one file owns the integration.
**Config:** `GEMINI_API_KEY` in `.env`
**Retry:** 2 attempts per call (`callGemini()`, `services/localAI.js:72`)
**Fallback chain:** Gemini → local regex parse (`localRegexParse()`) → Ollama structuring
(`structureWithOllama()`) → mock fallback (`getMockFallback()`) — AI being down never blocks a
screen, same fail-safe philosophy as Kafka.

**What it does (8 functions exported from `services/localAI.js`):**
| Function | Wired in | Purpose |
|---|---|---|
| `ocrImage()` | `controllers/scanController.js` | Paper-form → structured data |
| `scanImageStructured()` | `controllers/scanController.js` | OCR + structuring in one call |
| `generateMorningBriefing()` | `controllers/dashboardController.js:287` | Pending indents + low-stock + expiring + handoff → readable briefing |
| `generateShiftHandoffSummary()` | `controllers/handoffController.js:45` | Day's issuances/GRNs/indents + user note → shift summary |
| `generateSmartIndent()` | `controllers/indentController.js:327` | Recipe scaling + leftovers + stock → suggested indent |
| `generateExpiryMenuSuggestions()` | `controllers/recipeController.js:257` | Expiring stock → recipe suggestions |
| `checkAIHealth()` | health/status checks | AI reachability probe |
| `transcribeAudio()` | (defined, not yet wired to a route) | Voice input — unused hook |

**What's been done:**
- Found `generateShiftHandoffSummary` was fully coded and wired to a controller, but
  completely unreachable — `POST /api/handoffs` 403'd on every role including Admin because
  `handoffs.create` permission was never seeded (see `postgresql.md`). Fixed the permission
  gap, then proved the AI call live: real Gemini response summarized a real day's activity
  ("Successfully processed and completed 4 material issuances for the STAFF department...")
  — first-ever successful call on this endpoint (record id 1).
- No new Gemini wiring needed for reorder-suggestion or recipe-cost-drift features — both use
  plain deterministic math (average consumption, price delta) instead of AI, since the signal
  is exact and doesn't benefit from a language model's judgment.
- `transcribeAudio()` exists in the service file but has no route/controller calling it yet —
  confirmed via grep, left alone (matches Phase-1 scope: quick wins only, voice-to-indent
  (#4) is a bigger-lift item not yet started).
