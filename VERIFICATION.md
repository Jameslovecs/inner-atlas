# Release verification

## Digital U 5.0 — Portable personal history

Verified December 8, 2026 (Pacific time), using synthetic records only.

- **116 automated tests pass**, including 25 history tests covering custom mapping, source field retention, exact sender aliases, unknown authors/timezones, chat boundaries, QQ layouts, MIME/MBOX parsing, invalid/binary/oversized inputs, UTF-16/GBK decoding, conservative theme filters, source identity, cross-file and concurrent deduplication, transactional rollback, paged search, export/remove/restore, tampered exports, source deletion isolation, private-default memory promotion, provenance round-trips, and explicit prompt inclusion.
- Browser: the fictional custom CSV is detected and mapped, shows two self-authored messages and one other person's message, and saves three history records. Preference filtering excludes the other person's concert preference. A chosen source becomes a private, unreviewed memory card with retained attribution. Reload preserves both source history and the memory. Reimport reports zero additions and three duplicates.
- Browser: **Export all history** produced a 2,141-byte JSON download with three records and one source. Filesystem inspection confirms original mapped fields and role labels are retained, and unrelated private memory content is absent. The browser download-event observer timed out, so the saved artifact was checked independently.
- Responsive browser checks at 390 × 844: source library and WeChat import controls fit a 390px document width; the import dialog has a 368px scroll width. Desktop layout was visually inspected. No console errors were observed in the completed flows.
- Offline MBOX splitter: a synthetic three-message mailbox becomes two parts with every subject preserved; the original file is unchanged and an existing output directory is rejected.
- Strict TypeScript, production build, and dependency audit pass; zero known dependency vulnerabilities. The browser runtime remains externalized to its pinned official CDN artifact for hosting size compatibility.
- No actual personal accounts were accessed. No paid service, OAuth connector, encrypted-backup decryption, cloud database, or cross-device sync was enabled. Existing memory data and version-1 memory backups remain compatible. Source-history and memory-card backups/deletion have clearly separate scopes.

Browser-native file selection retains the extension permission limitation documented below; pasted input and actual file parsers/decoders are tested. The app does not claim unlimited ingestion or universal WeChat/QQ export compatibility. Full library capacity is enforced by code, with boundary/transaction tests; a real 50,000-message browser archive was not performance-benchmarked.

## Digital U 4.0 — Daily learning and a simpler product

Verified December 8, 2026 (Pacific time), using synthetic records only.

- **91 automated tests pass**, including 18 new learning tests for literal source preservation, bounded review without dropped text, decimal amounts, input limits, conservative category selection, semantic confidence, selection scope, duplicate saves, related records, explicit updates and prior-version links, backup compatibility, atomic failures, private-default inheritance, undo with later changes, and profile questions.
- Browser: a natural-language check-in becomes five editable, selectable memories. Saving updates the personal profile. A private test record stays out of the automatically prepared prompt. Records persist after a full reload.
- Browser: a changed project budget surfaces its earlier memory. Explicit Update archives the original. Undo restores the earlier value without losing the other records.
- Browser: Plan my week carries a task to Use with AI, automatically selects relevant context, prepares a prompt, and copies it. Changing the task disables stale copying until it is prepared again.
- Real on-device MiniLM loading and inference succeed. A note about a profession in software development, not recognized by the keyword category rules, receives an **AI suggested category** of Work & projects. An uncertain reading-preference note keeps its editable fallback category. No generated fact or paraphrase is substituted for the original text.
- At 390 × 844, compact memory review, private saving, navigation, prompt generation, and copying work. Both review and prompt screens have 390px document width, with no horizontal overflow. Desktop layout is inspected. No browser console errors were observed in the completed flows.
- No paid provider, payment processing, external account reads, or personal-data ingestion was enabled. Existing local storage and version-1 backups remain compatible.
- Production preview: a first-time fictional example allows editing the available hours and category. The task prompt uses those corrected values and retains its fictional label. Reloading leaves My memory at zero records, confirming the example did not become personal data. TypeScript, production build, and dependency audit pass; the audit reports zero known vulnerabilities.

This release's learning means accumulating reviewed memories and using semantic matching, not training a personal language model. Generative advice still happens in the AI the visitor chooses. Browser-based file-picker limits and untested native devices remain as documented below.

## Digital U 3.0 — Context ownership and portable prompts

Verified December 8, 2026 (Pacific time), with synthetic context only.

- **73 automated tests pass**. Twenty-two new tests cover backward-compatible metadata, backup preservation, safe defaults, editing without losing source evidence, review age, reversible archive, task relevance, private/archived/old exclusions, explicit sharing, unselected-record isolation, conflicting facts, prompt boundaries, strict character budgets, missing/oversized tasks, safe JSON export scope, and labeled fictional examples. Regression tests also verify the full nested JSON size across many short records and reject tasks beyond the input limit without silently removing text.
- Strict TypeScript and the production build pass. The final dependency audit reports zero known vulnerabilities. The production preview generates the three-record example prompt with no browser console errors.
- The public HTTPS release also generates and copies the example prompt successfully. CI skips unused native ONNX GPU downloads with the dependency's supported `ONNXRUNTIME_NODE_INSTALL=skip` flag; browser inference remains unchanged.
- Browser: the three-record fictional example generates an editable prompt with clear sample labeling. It does not enter the personal vault.
- Browser: add a work context, pin it, mark it reviewed, and save a separate private test record. Relevant selection includes the work context and excludes the private marker. Explicit per-prompt opt-in includes the private record; removing that opt-in excludes it again.
- Browser: changing the task or editing a selected context disables copying the stale prompt. Rebuilding uses the updated text.
- Browser: archive and restore retain content. A full reload preserves the updated context, source, pin, and review status.
- Browser: **Copy for any AI** displays successful completion. **Save .txt** produced a 1,322-byte local download; filesystem inspection confirmed updated synthetic context was included and the private test marker was absent. The browser download-event observer timed out, but the downloaded artifact was independently verified.
- Mobile at 390 × 844: context management and prompt generation/copy work without horizontal overflow. Desktop layout and editable preview were inspected. No browser console errors were observed in the completed flows.
- Existing places, local semantic recall, imports, and version-1 backups are retained. The new optional metadata is round-tripped by the same validated storage reader. Archived records remain in full backups but are excluded from active memory views.

Full native file-picker import/restore retains the verification limit documented below. Prompt generation itself uses no model call or external account. Direct Gmail/Drive synchronization, encrypted storage, cross-device sync, and autonomous external app execution are not included.

## Digital U 2.0 — December 8, 2026 (Pacific time)

Used synthetic personal records and public map data only. No personal mailbox, Drive files, or location history was read for development.

- **51 automated tests pass**, including 19 new decision/source tests: changing preferences and day aims, explicit-visit learning, unknown noise/prices/hours, vegan versus vegetarian evidence, limited dietary availability, accessibility conflicts, sponsorship-independent scoring, unverified shared descriptions, missing coordinates, safe source links, route ordering and limits, bounded queries, response validation, and source timestamps. The 32 previous memory/import/backup tests still pass.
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
