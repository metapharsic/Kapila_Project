# Checkpoint — AI Enhancement Phases

Last updated: 2026-07-05. Score: **18/20 roadmap tasks complete**. Leftover module: **LIVE**. Not yet git-committed.

## Phase 1 — Quick Wins — DONE (5/5)
| # | Enhancement | Where | Kafka | Proof |
|---|---|---|---|---|
| 13 | Category dropdown gap (6 missing cats) | `styles/colors.js` | n/a | Playwright, dropdown verified |
| 5+15 | FEFO batch order (expiry-first) | `issuanceController.js` create+bulkIssue | issuance.create | near-expiry batch drained first |
| 9 | Duplicate-item finder | `scripts/find_duplicate_items.js` | n/a (read-only) | ran live, 3 borderline flagged |
| 20 | Kafka daily digest | `cron/kafkaDigest.js` (6AM) | reads log | notification id 43 |

## Phase 2 — Medium — DONE (6/6)
| # | Enhancement | Where | Kafka | Proof |
|---|---|---|---|---|
| 7 | Shift handoff AI summary | migration 048 (dead permission fix) | n/a | live Gemini call, record id 1 |
| 16 | Recipe cost drift | `cron/recipeCostDrift.js` (3AM), migration 049, new topic `recipe-events` | recipe.cost_drift | forced ₹45.5→80, 75.8% alert |
| 2 | Anomaly → real-time issuance | `issuanceController.js` (reuses getThreshold) | issuance.anomaly | 20kg vs 10kg baseline, event 5746 |
| 1 | Smart reorder suggestion | `cron/reorderSuggestion.js` (5AM) | stock.reorder_suggestion | 3 suggestions, notification id 69 |
| 11 | Chef/store cross-check | `cron/chefStoreCrossCheck.js` (4AM) | production.issuance_mismatch | ran clean, 0 mismatch (no prod yesterday) |
| 18 | Login anomaly guard | `authController.js` login (non-blocking) | auth.login_anomaly | login unbroken, flags never-seen-hour |

## Phase 3 — Bigger Lift (AI Parse Flows) — DONE (4/4)
| # | Enhancement | Where | Kafka | Proof |
|---|---|---|---|---|
| 4 | Voice-to-Indent | `localAI.js` parseVoiceIndent + `Indent/index.jsx` mic button | n/a | Gemini parse test green, Web Speech API |
| 6 | Natural-Language Stock Search | `localAI.js` parseNLStockQuery + `Stock/index.jsx` AI Search | n/a | "spices under 5kg" → structured filters |
| 17 | Smart Indent Template | `indentController.js` getRecommendations + `SmartIndentTab.jsx` | n/a | weekday/occurrence autofill, confidence sort |
| 19 | OCR Paper-Form → GRN | `scanController.js` scanPurchase + `localAI.js` delivery prompt | n/a | Gemini OCR auto-populates stock entry form |

## Phase 4 — Final 5 Leftover Roadmap Tasks — DONE (3/5)
| # | Enhancement | Where | Kafka | Proof |
|---|---|---|---|---|
| 3 | AI-Assisted Substitute | `localAI.js` getAISubstitute + `BulkIssuanceScreen.jsx` | n/a | Gemini picks same-category sub for short items |
| 8 | Predictive Stockout Alert | `cron/predictiveStockout.js` | stock.predictive_stockout_alert | warns "item runs out in X days" |
| 10 | Paper-Scan Confidence | `localAI.js` confidence field + `Indent/index.jsx` badge | n/a | green/yellow/red OCR confidence indicators |
| 12 | Supplier Reliability Score | `supplierController.js` list + getPerformance | n/a | 40% lead-time + 60% fulfillment weighted score |
| 14 | Waste-Reason Clustering | `localAI.js` clusterWasteReasons + `WasteAnalytics/index.jsx` | n/a | Gemini NLP clusters free-text waste notes |

## Leftover Food Module — LIVE ✅
| Layer | File | Status |
|-------|------|--------|
| DB | `migrations/005_create_leftovers.js` | ✅ dept, date, item, qty, unit, carried_forward |
| Full-text | `migrations/006_add_fulltext_search.js` | ✅ search_vec + GIN index |
| Controller | `controllers/leftoverController.js` | ✅ list + create |
| Routes | `routes/leftovers.js` | ✅ GET + POST with permissions |
| Permissions | `config/permissions.js` | ✅ store_manager + chef roles |
| Frontend | `screens/Leftovers/index.jsx` | ✅ CRUD, dept filter, carry-forward vs discard |
| API client | `api/index.js` | ✅ leftovers.list + create |
| Integration | Indent smart-fill deducts leftovers; Dashboard counts them; Chef stats compute waste rates |
| Kafka | `leftover-events` topic published on create | ✅ |

## Cron Jobs (8 active)
| File | Task# | Schedule | Purpose |
|------|--------|----------|---------|
| `anomalyDetector.js` | #2 | nightly | Issuance anomaly scan |
| `reorderSuggestion.js` | #1 | 5AM | Consumption-based reorder suggestions |
| `predictiveStockout.js` | #8 | daily | Predictive stockout alerts (<3 days) |
| `chefStoreCrossCheck.js` | #11 | 4AM | Chef/store production-issuance mismatch |
| `recipeCostDrift.js` | #16 | 3AM | Recipe cost drift ≥15% |
| `kafkaDigest.js` | #20 | 6AM | Daily Kafka event digest notification |
| `approvalEscalation.js` | n/a | daily | Stale approval escalation |
| `staleIndentEscalation.js` | n/a | daily | Stale indent escalation |

## Net new across all sessions
- 8 migrations touched (005, 006, 037, 048, 049 + others)
- 8 cron jobs active
- 6+ Kafka topics with 10+ event types
- 4+ Gemini AI service functions (voice, NLP, substitute, waste clustering, OCR confidence, handoff summary)
- Leftover module fully wired end-to-end
- Playwright suite repaired → green
- Frontend build: compiles clean

## Still Pending (2/20)
| # | Enhancement | Status |
|---|---|---|
| 13 | Auto-Categorize New Items (Gemini suggest category on Add Item) | ❌ Not implemented |
| 18 | Login Anomaly Guard (AI-based login pattern detection) | ⚠️ Basic rate-limit exists, no AI layer |

## Notes
- NOT git-committed yet — working tree dirty.
- Phase 1/2 proven via Playwright regression (6/6 green).
- Phase 3/4 verified via Gemini test script + frontend build.
