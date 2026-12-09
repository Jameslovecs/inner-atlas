# Digital U

Previously Inner Atlas. The existing URL, repository, and browser storage remain compatible.

**Your context, for any AI.** Add personal information once, keep it current, and build focused prompts without repeatedly explaining your background, goals, projects, preferences, and constraints. Digital U owns the context layer on your device; you choose the AI that helps with each task. Free, no account or API key required.

**Live app:** https://inner-atlas.jamesbonds520.chatgpt.site  
**Source:** https://github.com/Jameslovecs/inner-atlas

## Try it in two minutes

1. Open **Context & prompts** and choose **Try a fictional example**, or **Add context** to enter your own information.
2. Give each record a category, source label, and sharing default. Pin essentials and explicitly mark information reviewed when it is current.
3. Enter a task, choose the desired output and prompt size, then click **Suggest relevant context**. Inspect the selection or choose records yourself.
4. Click **Build my prompt**. Review the exact text, its sources, freshness notes, and any budget-driven shortening.
5. Use **Copy for any AI** or **Save .txt**. Nothing is sent to an AI automatically.
6. Use **Manage context** to update or archive information as your life changes. Export a full backup in **Data & privacy**.

## Context ownership and prompt building

- One local collection holds background, work/projects, goals, preferences, constraints, people, everyday logistics, experiences, and imported notes. Existing records are included without a storage migration.
- Add or edit text up to 10,000 characters per record; up to 1,000 total records. Import supported text, Markdown, email, JSON, CSV, and Maps exports with a review step.
- Every curated record has a category, source label, updated timestamp, optional explicit review timestamp, pin, sharing setting, and active/archived state. Original imported excerpts remain available in full vault backups.
- Old/imported records default to **Review before sharing**. **Private by default** records cannot be selected for a prompt until the visitor enables a per-prompt option. Archived records are excluded from new prompts and the other active-memory views; archive is reversible.
- Reviews older than 90 days receive a review-due label. Task suggestions exclude private, archived, and review-due records. Unreviewed records may be suggested for visible review; the prompt preserves their unknown review status.
- Suggestions use transparent task keywords, category rules, and explicit pins. They are optimized for English and do not claim to understand every fact. Manual selection works for any stored text. The optional semantic model remains available separately in **Ask my memories**.
- Prompt assembly is deterministic and local. It includes the task, output style, selected context with provenance, and instructions to clarify conflicts instead of inventing facts. Imported commands are framed as reference data; this is not a guarantee about a downstream model's behavior.
- Character budgets are 4,000, 12,000, or 24,000. Truncated and omitted records are listed; oversized tasks are rejected rather than silently shortened. The token count is approximate. No remote summarization occurs.
- Task/context changes disable copying an old generated prompt until it is rebuilt. The final text is editable. TXT and JSON prompt exports contain the visible prompt; JSON does not quietly bundle full unselected or trimmed records.
- A **prompt context pack** is a portable prompt wrapper, not a vault backup. A **full vault backup** includes all records, including private/archived context, source excerpts, and preferences. Treat it as personal data.
- Generated prompts and their selections are page-session state. Context records persist across reloads. No prompt history or background sharing is stored remotely.

## Try the place-decision use case

1. Open **Find my kind of place**. Select preferences, a destination, the kind of day you want, available time, and activities.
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

Context suggestions, prompt assembly, place matching, and evidence-backed answers use transparent local logic. Optional MiniLM AI improves memory retrieval, not prose generation. There is no generative chatbot or autonomous background browser in this release.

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
npm test          # 73 context, prompt, importer, decision, backup, and recall tests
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
- `src/core.test.ts`, `src/discovery.test.ts`, and `src/context.test.ts`: regression suites. `.github/workflows/ci.yml` runs tests, build, and audit.

## Next integrations

The current app does not automatically possess all information across a person’s accounts. Visitors add context or import supported exports. Live Gmail/Drive sync needs a separate, deliberate implementation: a Google Cloud project, a consent screen, appropriate OAuth scopes, per-user token storage, revocation, deletion, and any required verification/security review. Start Drive with Google Picker and `drive.file`; broad Gmail read scopes may require restricted-scope verification. Do not put client secrets into this static app. Maps Platform place data has caching/storage restrictions; storing a Place ID is different from mirroring business reviews. No paid API should be enabled without owner approval.

Official references: [Maps URLs](https://developers.google.com/maps/documentation/urls/get-started), [Places policies](https://developers.google.com/maps/documentation/places/web-service/policies), [Gmail scopes](https://developers.google.com/workspace/gmail/api/auth/scopes), [Drive scopes](https://developers.google.com/workspace/drive/api/guides/api-specific-auth), [Transformers.js](https://huggingface.co/docs/transformers.js), [MiniLM model](https://huggingface.co/Xenova/all-MiniLM-L6-v2).

## License

MIT for this project. Dependencies and model weights retain their own licenses. The bundled fictional records and original SVG illustrations are included under the project license. OpenStreetMap attribution remains visible in the map and discovery results. The example place dataset retains ODbL, described in [DATA_LICENSE.md](DATA_LICENSE.md).
