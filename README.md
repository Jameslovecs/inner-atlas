# Inner Atlas

**Your life, a little more connected.** A free personal memory workspace for places, notes, preferences, and source-backed recall. No account or API key required.

**Live app:** https://inner-atlas.jamesbonds520.chatgpt.site  
**Source:** https://github.com/Jameslovecs/inner-atlas

## Try it in two minutes

1. Open the app and explore the clearly labeled fictional sample atlas.
2. Ask **“What was that quiet Japanese place?”** and open the supporting memory.
3. Choose **Import memories → Paste a note**, preview the record, then import. This replaces the sample data with your personal workspace.
4. Add a real place, mark whether you visited, and rate it. Edit your preferences in **About me**.
5. Optionally enable **AI search**. It downloads a model and searches by meaning entirely inside your browser.
6. Use **Data & privacy → Export backup** regularly. Browser storage is not a cloud backup.

## What works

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

## What this release does not do

This is a usable local-first release, **not a generative chatbot or an automatic Google sync service**. Answers are assembled from retrieved records using transparent logic. Optional AI improves retrieval, not prose generation.

There is no live Gmail/Drive OAuth connection, background sync, cloud storage, cross-device sync, current Places ratings, live reservations, PDF/DOCX parsing, or full Google Takeout ZIP extraction. Imported location estimates and saved places need human review. Suggested Google Maps searches are not independently verified business recommendations.

The initial assistant is optimized for English. Keyword retrieval covers all records; semantic retrieval covers the most recently added 200 and the first 1,500 characters per record. Up to 20 conversation turns stay in memory until navigation/reload. Semantic search is opt-in each session; model assets may remain cached.

## Local development

Use Node.js 22.12+ and npm. Node 22 LTS is used in CI.

```sh
git clone https://github.com/Jameslovecs/inner-atlas.git
cd inner-atlas
npm ci
npm run dev
```

Open the URL Vite prints. No `.env` file, API key, database, or paid service is needed.

```sh
npm test          # importer, validation, backup, and assistant regression tests
npm run build    # strict TypeScript + production build
npm run preview  # serve the production build
npm audit        # dependency audit
```

## Deployment and operating cost

The app is static. Deploy the **contents of `dist/`** to any static HTTPS host, including free GitHub Pages or Cloudflare Pages tiers. The Vite base is relative, so subdirectory hosting works. There are no server functions, paid model calls, database charges, or subscription integrations in this code. Free hosting and public model/CDN services remain subject to provider limits.

The initial public deployment uses Sites. `.openai/hosting.json` contains the deployment identity and `dist` directory; it is **not a credential**. To deploy your own copy with Sites, create your own site and replace that identity using the Sites workflow. Do not deploy forks into someone else’s site.

For GitHub Pages, enable Pages in repository Settings and use a GitHub Actions static deployment that runs `npm ci`, `npm test`, and `npm run build`, uploads `dist` with `actions/upload-pages-artifact`, and deploys with `actions/deploy-pages`. No provider secret is required beyond the workflow-scoped GitHub token. Do not commit `dist` or user backups.

The build externalizes the pinned ONNX WASM runtime to its official npm distribution on jsDelivr. This prevents a >25 MiB binary from exceeding static-host asset limits. The model comes from Hugging Face. Neither receives memory text. Ordinary local search remains available if either service fails.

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
- No analytics, advertising, remote fonts, third-party photo requests, or automatic Google sign-in.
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
- `src/core.test.ts`: regression suite. `.github/workflows/ci.yml` runs tests, build, and audit.

## Next integrations

Live Gmail/Drive sync needs a separate, deliberate implementation: a Google Cloud project, a consent screen, appropriate OAuth scopes, per-user token storage, revocation, deletion, and any required verification/security review. Start Drive with Google Picker and `drive.file`; broad Gmail read scopes may require restricted-scope verification. Do not put client secrets into this static app. Maps Platform place data has caching/storage restrictions; storing a Place ID is different from mirroring business reviews. No paid API should be enabled without owner approval.

Official references: [Maps URLs](https://developers.google.com/maps/documentation/urls/get-started), [Places policies](https://developers.google.com/maps/documentation/places/web-service/policies), [Gmail scopes](https://developers.google.com/workspace/gmail/api/auth/scopes), [Drive scopes](https://developers.google.com/workspace/drive/api/guides/api-specific-auth), [Transformers.js](https://huggingface.co/docs/transformers.js), [MiniLM model](https://huggingface.co/Xenova/all-MiniLM-L6-v2).

## License

MIT for this project. Dependencies and model weights retain their own licenses. The bundled fictional records and original SVG illustrations are included under the project license. OpenStreetMap attribution remains visible in the map.
