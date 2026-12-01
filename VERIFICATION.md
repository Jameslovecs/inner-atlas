# Release verification

Verified on December 1, 2026 with synthetic data only. No personal mailbox, Drive files, or location history was accessed for development.

## Automated

- 32 passing Vitest tests: CSV (including quoted multiline fields), records JSON, saved-place GeoJSON, three Timeline shapes, Markdown/plain text, MIME email and MBOX, size limits, malformed inputs, deduplication, coordinate/date validation, unsafe URLs, backup round-trip, grounded retrieval, abstention, city constraints, recommendations, and preference patterns.
- TypeScript typecheck and optimized Vite build pass.
- `npm audit` reports zero known vulnerabilities in the locked dependency tree at verification time.
- Source/docs scanned for common credential patterns before the initial commit. No secrets or imported personal records are part of the release.

## Browser checks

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

## Verification limits

The automated browser extension could open the file picker, but could not populate it because its “Allow access to file URLs” permission was disabled. No browser permission was changed. File parsers are tested with real format strings and size checks; paste import is verified end to end. Full native file-picker import and backup file-picker restore were not verified through that extension.

Safari, Firefox, mobile hardware performance, and very large real-world Google exports have not been exhaustively tested. The local-first app has no cloud sync. See README for functionality limits and data retention behavior.
