# Digital U

Previously Inner Atlas. The existing URL, repository, and browser storage remain compatible.

**An AI that starts with you.** A personal memory companion for your background, goals, preferences, and changing life. Check in naturally, confirm what matters, and carry the right context into your next AI conversation. Free, no account or API key required.

## New in v5: your history, owned by you

Open **My sources** to import email, readable WeChat/QQ chat exports, and custom tables. Map your columns, confirm your own sender identities, and review before saving. History is stored separately from curated memory cards, so imported conversation does not silently become a fact about you.

- Import UTF-8 TXT/Markdown, CSV/TSV, JSON, EML, or MBOX. Paste works too; a fictional sample makes the whole flow immediately testable.
- Search source text, people, conversation labels, and dates. English/Chinese keyword filters surface possible preferences, goals, boundaries, and work context in self-labelled messages.
- Turn chosen evidence into private, unreviewed memory cards. Speaker attribution and source references remain in memory backups and any explicitly selected AI prompt.
- Export/restore a model-independent **Digital U History v1** bundle. Stable content IDs prevent duplicate imports. Original table fields are retained, unknown authors/times stay unknown, and storage mutations are transactional.
- Capacity: 5,000 records / 20 MiB per raw batch; 50,000 history records / 40 million stored characters / 500 sources per browser. Memory cards retain their separate 1,000-card limit.
- Includes a [source export guide](docs/SOURCE_GUIDES.md), [standardized data format and adapter guide](docs/DATA_FORMAT.md), [JSON Schema](public/schemas/digital-u-history-v1.schema.json), [fictional portable example](public/examples/history-v1.json), and offline MBOX splitter for larger exports.

**Available now:** local imports, search, review, source management, portable exports, and scoped AI prompts. **Not included:** live Gmail/Drive OAuth sync, a WeChat/QQ login connector, decryption of native chat backups, cloud storage, cross-device sync, or automatic analysis of all account history. No paid service is enabled.

For a complete portable copy, export **source history in My sources** and **memory cards in Data & privacy**. Deleting a source leaves already created memory cards; deleting memory cards leaves source history. Both controls explain their scope.

**Live app:** https://inner-atlas.jamesbonds520.chatgpt.site  
**Source:** https://github.com/Jameslovecs/inner-atlas

## Try it in two minutes

1. On **Home**, write a few sentences about yourself. New visitors can choose **Try an example** without saving fictional information.
2. Click **Review memories**. Keep the useful entries, mark private ones, and open **Edit details** only when something needs correcting.
3. Click **Remember this**. Your profile updates and persists in this browser.
4. Choose **Plan my week**, **Make a decision**, or **Use with AI**. Describe the task and click **Prepare my prompt**.
5. Review the selected memories and exact prompt, then **Copy prompt** and paste into your preferred AI. The app never sends it automatically.
6. Return with new information. Update a related memory while retaining its previous version, or keep both. Manage everything in **My memory**, and export backups in **Data & privacy**.

## A memory that evolves

The main navigation is **Home**, **My memory**, and **Use with AI**. Place discovery, map views, memory search, and advanced prompt controls remain under **More tools**.

- A check-in accepts up to 10,000 characters. It splits your words into at most eight review cards, retaining overflow text in the final card. It does not turn third-person quotations into claims about you or invent facts.
- Categories start with editable text rules. Optional **private AI** runs real MiniLM inference in a browser Worker to suggest categories by meaning and improve prompt-context selection. Uncertain matches keep the text-rule category. Text is never sent for remote inference.
- Saving is explicit and marks selected records reviewed today. Original excerpts are retained separately from edited wording. Unchecked entries are not saved. Exact duplicate text is skipped.
- Related memories are surfaced for review. An explicit **Update** archives the old record and links the new version; **My memory** displays the previous text. There is no silent conflict resolution or replacement.
- A private record stays private when updated through a check-in. Change its sharing deliberately in My memory if needed.
- **Undo** reverses the last save while that Home session remains open. It refuses to overwrite a later edit and preserves unrelated records. Archives and previous versions remain in full backups.
- The profile is assembled from saved text, with sources and review state available in My memory. Its next question responds to missing categories. This is memory accumulation and retrieval, not training a new language model or inferring a hidden personality profile.
- The simple task flow automatically selects up to 12 relevant records into a 12,000-character prompt. Private, archived, and review-due records are excluded from automatic selections. Visitors can inspect or change the selection before copying.
- Fictional onboarding uses temporary state, keeps review edits when trying a task, labels the exported prompt, and never changes a personal vault.
- AI is optional and must be enabled on each working screen. Ordinary check-ins and prompt building work immediately without waiting for a model. A first download is approximately 25–50 MB plus the browser runtime; assets may remain cached.

## Context ownership and prompt building

- One local collection holds background, work/projects, goals, preferences, constraints, people, everyday logistics, experiences, and imported notes. Existing records are included without a storage migration.
- Add or edit text up to 10,000 characters per record; up to 1,000 total records. Import supported text, Markdown, email, JSON, CSV, and Maps exports with a review step.
- Every curated record has a category, source label, updated timestamp, optional explicit review timestamp, pin, sharing setting, and active/archived state. Original imported excerpts remain available in memory backups.
- Old/imported records default to **Review before sharing**. **Private by default** records cannot be selected for a prompt until the visitor enables a per-prompt option. Archived records are excluded from new prompts and the other active-memory views; archive is reversible.
- Reviews older than 90 days receive a review-due label. Task suggestions exclude private, archived, and review-due records. Unreviewed records may be suggested for visible review; the prompt preserves their unknown review status.
- Suggestions combine transparent task keywords, category rules, explicit pins, and optional on-device semantic matching in the simple task flow. They are optimized for English and do not claim to understand every fact. Manual selection works for any stored text. The semantic model is also available in **Ask my memories**.
- Prompt assembly is deterministic and local. It includes the task, output style, selected context with provenance, and instructions to clarify conflicts instead of inventing facts. Imported commands are framed as reference data; this is not a guarantee about a downstream model's behavior.
- The simple prompt budget is 12,000 characters. Advanced controls offer 4,000, 12,000, or 24,000. Truncated and omitted records are listed; oversized tasks are rejected rather than silently shortened. The token count is approximate. No remote summarization occurs.
- Task/context changes disable copying an old generated prompt until it is rebuilt. The final text is editable. TXT and JSON prompt exports contain the visible prompt; JSON does not quietly bundle full unselected or trimmed records.
- A **prompt context pack** is a portable prompt wrapper, not a backup. A **memory backup** includes private/archived memory cards, retained source excerpts, provenance, and preferences. A **history export** contains the source library separately. Treat both as personal data.
- Generated prompts and their selections are page-session state. Context records persist across reloads. No prompt history or background sharing is stored remotely.

## Try the place-decision use case

1. Open **More tools → Find my kind of place**. Select preferences, a destination, the kind of day you want, available time, and activities.
2. Choose the dated Valley Fair example for an immediate trial, or search your own mall/neighborhood and request mapped places.
3. Inspect three matches and their evidence. Build an outing of up to three stops and open its route in Google Maps.
4. Prepare a scoped Maps/Xiaohongshu research brief, or bring back a sourced finding to compare.
5. After a real visit, record what you enjoyed. Explicit feedback informs later decisions.

The purpose is less repeated explanation, less time deciding, and more useful outcomes. Match scores are explainable heuristics, not predictions of happiness or verified business review scores.

## Place discovery and personal decisions

- Explicit, button-triggered destination lookup with Photon; no autocomplete traffic or device geolocation.
- Bounded nearby OpenStreetMap queries through VK Maps Overpass. At most 160 source records per area; coverage is not exhaustive. Data retrieval time and provider database date are separate.
- Matching uses activities, proximity, the day's aim, explicit interests, and positively rated visits. Prices, opening status, quietness, queues, and missing accessibility/diet information stay unknown.
- Vegetarian data does not count as verified vegan availability. Limited dietary options and known accessibility conflicts are shown as cautions.
- Sources can change. Refresh discovery to query the provider again after the one-hour session cache expires; new areas have separate cache entries. It does not monitor places in the background.
- A dated Valley Fair dataset ships with the app so anyone can try matching even if external services are down. It is real OSM data, clearly labeled as a snapshot, never presented as live reviews. See [DATA_LICENSE.md](DATA_LICENSE.md).
- Maps directions follow the chosen stop order; straight-line distances are not walking routes. No route optimization, live travel time, opening-hours evaluation, or bookings.
- Shared findings keep their source link and unverified text. Missing coordinates remain missing; the app will not invent distance or directions. Shared findings have their own result filter.
- Saving preferences or a discovered place starts a personal workspace without copying the old fictional memory demo. Existing personal workspaces are preserved.

## Memory workspace

- Create, edit, search, filter, sort, and delete up to 1,000 memories.
- Keep visits, saved places, reservations, and notes distinct; ratings are explicit.
- Import supported Maps CSV/GeoJSON/Timeline JSON, EML/MBOX emails, TXT/Markdown notes, or JSON records. Preview and select entries before committing. Duplicate records are skipped.
- Preserve original source excerpts while editing a memory.
- Recall with clickable evidence, preference summaries, and grounded revisit suggestions.
- Optional real semantic AI: MiniLM embeddings with Transformers.js in a Web Worker. This helps find related meanings such as “alone with a novel” and a note about a quiet reading spot.
- View coordinate-bearing memories on an opt-in OpenStreetMap map; open Google Maps searches without an API key.
- Confirm your own preferences, review possible patterns in rated memories, and set a current intention.
- Export and restore a versioned JSON backup including preferences.
- Responsive desktop/mobile UI, keyboard controls, native modal focus management, empty states, error handling, and reduced-motion support.

## Current limits

Check-in segmentation, prompt assembly, place matching, and evidence-backed answers use transparent local logic. Optional MiniLM AI improves category suggestions and memory retrieval, not prose generation. There is no generative chatbot or autonomous background browser in this release. The product helps build an evolving personal context layer; it does not automatically possess all information in a visitor's accounts.

Xiaohongshu integration is an explicit search/research handoff plus pasted findings, not account access or automatic scraping. The generated brief permits read-only research and requires a separate approval for external writes or purchases. Digital U itself does not execute those actions. No ad network, sponsor dashboard, payment flow, or campaign delivery is enabled.

There is no live Gmail/Drive OAuth connection, background sync, cloud storage, cross-device sync, current Places ratings, live reservations, PDF/DOCX parsing, or full Google Takeout ZIP extraction. Imported location estimates and saved places need human review. Suggested Google Maps searches are not independently verified business recommendations.

The memory assistant is optimized for English. Keyword retrieval covers all records; semantic retrieval covers the most recently added 200 and the first 1,500 characters per record. Up to 20 conversation turns stay in memory until navigation/reload. Semantic search is opt-in each session; model assets may remain cached.

## Local development

Use Node.js 22.12+ and npm. Node 22 LTS is used in CI.

```sh
git clone https://github.com/Jameslovecs/inner-atlas.git
cd inner-atlas
ONNXRUNTIME_NODE_INSTALL=skip npm ci
npm run dev
```

Open the URL Vite prints. No `.env` file, API key, database, or paid service is needed.

The install flag skips unused native ONNX GPU downloads; browser inference uses `onnxruntime-web`. CI sets the same environment variable. In PowerShell, set `$env:ONNXRUNTIME_NODE_INSTALL = "skip"` before `npm ci`.

```sh
npm test          # 91 learning, context, prompt, importer, decision, backup, and recall tests
npm run build    # strict TypeScript + production build
npm run preview  # serve the production build
npm audit        # dependency audit
```

## Deployment and operating cost

The app is static. Deploy the **contents of `dist/`** to any static HTTPS host, including free GitHub Pages or Cloudflare Pages tiers. The Vite base is relative, so subdirectory hosting works. There are no server functions, paid model calls, database charges, or subscription integrations in this code. Free hosting and public model/CDN services remain subject to provider limits.

The initial public deployment uses Sites. `.openai/hosting.json` contains the deployment identity and `dist` directory; it is **not a credential**. To deploy your own copy with Sites, create your own site and replace that identity using the Sites workflow. Do not deploy forks into someone else’s site.

For GitHub Pages, enable Pages in repository Settings and use a GitHub Actions static deployment that runs `npm ci`, `npm test`, and `npm run build`, uploads `dist` with `actions/upload-pages-artifact`, and deploys with `actions/deploy-pages`. No provider secret is required beyond the workflow-scoped GitHub token. Do not commit `dist` or user backups.

The build externalizes the pinned ONNX WASM runtime to its official npm distribution on jsDelivr. This prevents a >25 MiB binary from exceeding static-host asset limits. The model comes from Hugging Face. Neither receives memory text. Ordinary local search remains available if either service fails.

## Free discovery providers and configuration

`public/discovery-config.json` contains public HTTPS endpoint URLs and two kill switches, `geocoderEnabled` and `placesEnabled`. There are no keys. It loads once per page load and is copied to `dist/`. Replace the endpoints with compatible providers before scaling; redeploy or refresh after configuration changes. Failed configuration disables external discovery while the example and local memories continue working.

Photon's [public demo policy](https://github.com/komoot/photon) permits very occasional project searches, not a large commercial application's traffic. This release uses explicit searches only, a 2.5-second client throttle, and an in-memory 24-hour destination cache. This is not a server-enforced global quota. Before marketing or ad-scale traffic, use a self-hosted or contracted geocoder and confirm its usage terms. No paid option has been enabled.

VK Maps is listed as allowing project use in the [OSM public instance directory](https://wiki.openstreetmap.org/wiki/Overpass_API#Public_Overpass_API_instances). Requests are bounded to 300–2,500 meters, 160 records, and a 20-second query budget; equivalent place requests are cached in memory for one hour. The public service has no application SLA. Requests are GET because tested public POST paths were unreliable. No automatic retry loops or requests to the restricted main OSM Overpass instance are used. Private.coffee was evaluated but returned intermittent server errors, so it is not the default provider.

Only the typed destination goes to Photon; only the selected area and fixed place categories go to VK Maps. Preferences and saved memory text are never included in these API calls. Opening an external research link sends the displayed query, including up to two selected preferences, to its named service. The full research brief is shared only if the visitor copies/pastes it elsewhere. No background sharing occurs.

## Import guide

| Source | How to prepare | Important behavior |
| --- | --- | --- |
| Gmail | Desktop message → three-dot menu → Download message (`.eml`) | Imported as a note, never automatically a confirmed visit. Attachments ignored. |
| Gmail mailbox | Export a small selection as `.mbox` | At most 200 messages per file. Full mailboxes usually exceed the size limit. |
| Google Docs | File → Download → Plain Text (`.txt`) | First line is the title. Markdown headings can split notes. |
| Google Maps saved places | Export with Google Takeout; select the CSV or GeoJSON file inside the downloaded archive | Imported as saved/unrated. Review names and locations. |
| Google Maps Timeline | Export from the phone app | Supports legacy `timelineObjects`, `semanticSegments`, and visit arrays with `geo:` locations. Movement segments are skipped. Coordinate-only visits are named “Timeline visit”; rename them yourself. |
| Other notes | `.txt`, `.md`, or paste | Text remains a note. No inferred personal facts. |
| Spreadsheet | CSV with `title` or `name` header | Optional fields below. |
| Inner Atlas backup | Data & privacy → Restore a backup | Replaces current records **and preferences** after confirmation. Generic Import only imports the records. |

Limits: 10 MB per file, 10 files / 20 MB per import batch, 1,000 retained records, 10,000 characters per note/source excerpt, 20 tags per memory. Keep originals; this is a focused memory workspace, not an archival mailbox replacement. Export formats vary across Google versions; unsupported formats fail with a readable error.

CSV example:

```csv
title,city,date,notes,tags,feeling,status,kind,latitude,longitude
My favorite cafe,Seattle,2026-11-20,"Quiet seats, excellent tea","tea;quiet",loved,visited,place,47.61,-122.33
```

Fields: `kind` = `place` or `note`; `status` = `visited`, `saved`, `reservation`, or `note`; `feeling` = `loved`, `liked`, `neutral`, `avoid`, or `unrated`. Dates use `YYYY-MM-DD`. `mapsUrl` is optional and restricted to supported HTTPS Google Maps hosts. Missing dates/coordinates stay missing. Saved records default to **unrated**, not liked.

## Privacy and security

- Records and preferences are stored in IndexedDB on the visitor’s device. They are never stored in this public repository or uploaded to an application server.
- No analytics, ad network, remote fonts, third-party photo requests, or automatic Google sign-in.
- Place searches make explicit public-provider requests; the providers receive the requested area/query, IP, and normal HTTP metadata. The in-product copy and research preview disclose the boundary.
- AI is opt-in. Hugging Face and jsDelivr receive normal asset download requests (including the visitor’s IP). Text inference happens locally in a Worker.
- Map tiles load only after a click. OpenStreetMap receives tile area requests and the visitor’s IP. Opening Google Maps sends the chosen place/search query to Google.
- Hosting providers receive standard requests for the public application files.
- This is not an encrypted vault. Anyone with access to your browser profile may access its storage. Browser eviction or clearing site data can remove it. Backups contain readable private text.
- Imported text is rendered by React as text, not HTML. Emails never render remote HTML/images. Map popup labels use `textContent`. Imported links are restricted. Size limits bound parsing/indexing.
- Credentials, `.env*`, local runtime state, dependencies, builds, and `personal-data/` are ignored. Never commit personal backups or OAuth tokens.
- Model cache may remain after deleting an atlas; it contains public model files, not personal embeddings. Clear browser site data to remove cached assets. Embeddings and conversations are not persisted.

## Architecture

- React + TypeScript + Vite, static deployment.
- `src/importers.ts`: bounded CSV, JSON, Timeline, GeoJSON, text, and MIME parsing.
- `src/lib.ts`: record normalization, validation, safe links, deduplication, backup restore.
- `src/assistant.ts`: lexical retrieval, grounded answers, patterns, revisit suggestions.
- `src/semantic.worker.ts`: MiniLM embeddings and cosine similarity; no remote inference.
- `src/storage.ts`: IndexedDB persistence and portable downloads.
- `src/App.tsx`: workspace lifecycle, import review, record management, data controls.
- `src/DiscoveryPanel.tsx`: destination, desired day, preferences, matches, outing, and research handoff.
- `src/discovery.ts`: explainable fit scoring, distance estimates, safe findings, source preservation, and route links.
- `src/places.ts`: configurable providers, bounded query generation, validation, caching, cancellation, and timeouts.
- `src/context.ts`: context metadata, freshness, relevance suggestions, bounded prompt compilation, portable prompt exports.
- `src/ContextStudio.tsx`: context management, sharing controls, editing, and exact prompt preview.
- `src/learning.ts`: bounded check-ins, category suggestions, related records, atomic updates, reversible saves, and profile sections.
- `src/DigitalHome.tsx`: daily check-in, compact review, evolving profile, and temporary onboarding example.
- `src/UseAI.tsx`: simple task-to-prompt workflow with reviewed scope and external AI handoff.
- `src/PrivateAI.tsx`: explicit model opt-in, progress, cancellation, and lifecycle cleanup.
- `src/core.test.ts`, `src/discovery.test.ts`, `src/context.test.ts`, and `src/learning.test.ts`: regression suites. `.github/workflows/ci.yml` runs tests, build, and audit.

## Next integrations

The current app does not automatically possess all information across a person’s accounts. Visitors add context or import supported exports. Live Gmail/Drive sync needs a separate, deliberate implementation: a Google Cloud project, a consent screen, appropriate OAuth scopes, per-user token storage, revocation, deletion, and any required verification/security review. Start Drive with Google Picker and `drive.file`; broad Gmail read scopes may require restricted-scope verification. Do not put client secrets into this static app. Maps Platform place data has caching/storage restrictions; storing a Place ID is different from mirroring business reviews. No paid API should be enabled without owner approval.

Official references: [Maps URLs](https://developers.google.com/maps/documentation/urls/get-started), [Places policies](https://developers.google.com/maps/documentation/places/web-service/policies), [Gmail scopes](https://developers.google.com/workspace/gmail/api/auth/scopes), [Drive scopes](https://developers.google.com/workspace/drive/api/guides/api-specific-auth), [Transformers.js](https://huggingface.co/docs/transformers.js), [MiniLM model](https://huggingface.co/Xenova/all-MiniLM-L6-v2).

## License

MIT for this project. Dependencies and model weights retain their own licenses. The bundled fictional records and original SVG illustrations are included under the project license. OpenStreetMap attribution remains visible in the map and discovery results. The example place dataset retains ODbL, described in [DATA_LICENSE.md](DATA_LICENSE.md).
