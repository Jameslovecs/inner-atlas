# Release verification

## Digital U 2.0 — December 8, 2026 (Pacific time)

Used synthetic personal records and public map data only. No personal mailbox, Drive files, or location history was read for development.

- **50 automated tests pass**, including 18 new decision/source tests: changing preferences and day aims, explicit-visit learning, unknown noise/prices/hours, vegan versus vegetarian evidence, limited dietary availability, accessibility conflicts, sponsorship-independent scoring, unverified shared descriptions, missing coordinates, safe source links, route ordering and limits, bounded queries, response validation, and source timestamps. The 32 previous memory/import/backup tests still pass.
- Strict TypeScript and production Vite build pass. `npm audit --audit-level=moderate` reports zero vulnerabilities in the locked dependencies. No new runtime dependency or paid service was added.
- Browser: preference chips → remember → reload retains preferences. Saving a discovered place creates a personal workspace without copying fictional demo memories.
- Browser: the dated, bundled Valley Fair example renders real OSM places immediately. Original source links, map database age, and unknowns are shown.
- Browser: live Photon lookup for Santana Row, San Jose returns selectable destinations. A live VK Maps query at 600 m returned 160 mapped records in 10 seconds. Matching displayed the top three locally; current OSM database date was December 9 UTC. A larger request returned HTTP 504 and the UI recovered with a readable message. Public service uptime is not guaranteed; there are no automatic retry loops.
- Browser: a synthetic shared finding appears immediately under Shared findings; absent coordinates remain unverified. Explicit positive-visit feedback updates the count and the reasons/scores of similar choices.
- Browser: adding two stops produces a correctly ordered Google Maps walking-route URL. Research brief opens, previews exactly what is shared, and copies successfully. Xiaohongshu links are labeled handoffs; no account login or scraping was performed.
- Responsive browser checks at 390 × 844 show no horizontal overflow in the planner and results. Desktop layout, dialogs, selected states, and errors were inspected. No browser console errors were observed in the completed flows.
- Public website keeps the existing URL and audience. GitHub retains the existing repository. Existing personal IndexedDB records and version-1 backups remain compatible.

The 600 m default keeps the first discovery request small; visitors can deliberately expand it. The embedded example remains available when outside APIs are unavailable. Missing or invalid provider configuration disables live calls instead of silently overriding a disabled provider.

## Current verification limits

Actual walking directions inside Google Maps, physical visits, live business opening status, Xiaohongshu account access, native mobile hardware, Safari, and Firefox were not tested. No happiness outcome is inferred from a click or save. No actual advertising, payments, external account writes, or autonomous browser execution is implemented. The pasted finding used during QA was synthetic and was never published as a real recommendation dataset.

## Previous memory-workspace release

Verified on December 1, 2026 with synthetic data only. No personal mailbox, Drive files, or location history was accessed for development.

### Automated

- 32 passing Vitest tests: CSV (including quoted multiline fields), records JSON, saved-place GeoJSON, three Timeline shapes, Markdown/plain text, MIME email and MBOX, size limits, malformed inputs, deduplication, coordinate/date validation, unsafe URLs, backup round-trip, grounded retrieval, abstention, city constraints, recommendations, and preference patterns.
- TypeScript typecheck and optimized Vite build pass.
- `npm audit` reports zero known vulnerabilities in the locked dependency tree at verification time.
- Source/docs scanned for common credential patterns before the initial commit. No secrets or imported personal records are part of the release.

### Browser checks

- Desktop app renders with a clearly identified fictional demo and useful starter questions.
- Source-backed recall returns the Japanese dinner memory and clickable evidence.
- Real on-device model download succeeds; a question about sitting alone with a novel retrieves the cafe reading memory.
- The production build also loads the real model and produces grounded suggestions with a Google Maps search link.
- Mobile checked at 390 × 844: no horizontal overflow; forms, import review, cards, and assistant remain usable.
- Paste-note → review → import transitions from sample to personal data without mixing collections.
- Add-place form saves a city, note, tags, and explicit positive rating.
- Personal records persist after a full browser reload.
- Opt-in map tiles render successfully after correcting referrer policy; markers and city filtering work; attribution remains visible.
- No browser console errors observed during these successful flows.

### Verification limits

The automated browser extension could open the file picker, but could not populate it because its “Allow access to file URLs” permission was disabled. No browser permission was changed. File parsers are tested with real format strings and size checks; paste import is verified end to end. Full native file-picker import and backup file-picker restore were not verified through that extension.

Safari, Firefox, mobile hardware performance, and very large real-world Google exports have not been exhaustively tested. The local-first app has no cloud sync. See README for functionality limits and data retention behavior.
