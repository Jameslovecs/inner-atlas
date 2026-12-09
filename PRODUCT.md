# Digital U product thesis

Digital U is a personal context layer that belongs to its user. People should not have to rebuild their identity, project background, constraints, and preferences every time they use a different AI. The durable asset is their well-managed context; the immediate output is a focused prompt they can take to the assistant they choose.

The core loop is **bring history or check in → confirm what matters → use the memory → bring back what changed**. The input can be background, ongoing projects, a new life constraint, a preference, a document excerpt, or something learned from a decision. The product keeps provenance, freshness, scope, and user corrections visible. The main screens are Home, My sources, My memory, and Use with AI.

Place discovery is the first concrete decision use case on this foundation. The broader purpose is better decisions and happier days. More stored information and more time in the app are not success on their own.

## What shipped

Version 5 adds a source-history layer for email, readable WeChat/QQ records, and custom data. A column mapper, sender aliases, import preview, search, conservative theme filters, stable IDs, source removal, and portable History v1 exports make ownership concrete. Source evidence and personal memories have separate storage and separate exports. Memory cards created from history are private and unreviewed until the user decides otherwise. The app does not infer identity from another person's message or quietly send full archives to an AI.

A daily check-in turns the visitor's own words into compact review cards. Optional local AI suggests categories by meaning. Visitors keep, correct, or mark entries private before saving. Related memories can be updated while preserving earlier versions, and a recent save can be undone. A simple task flow uses the evolving context to prepare a portable prompt. Sources, freshness, privacy settings, archives, and full backups remain available. The current implementation uses local semantic matching and prompt compilation, not paid generation or automatic collection from all accounts.

## Commercial boundary

This release is ready for a free hands-on pilot. Charging is not enabled: there is no checkout, paid entitlement, subscription, account service, or billing claim in the UI. A paid release should first validate whether people repeatedly save context and avoid re-explaining themselves, then implement authenticated ownership, encrypted recovery/sync, customer support, billing, cancellation, and an appropriate AI execution option. Do not turn on a paid provider or collect payment without the owner's approval. The present value is usable now; willingness to pay has not been demonstrated.

## Context-quality principles

- New information should be easy to add without retelling the whole story.
- Facts can expire, conflict, or be wrong. Keep source and review date, and make correction cheap.
- Task relevance matters more than sending everything.
- Keep private records excluded unless the user selects them for the specific prompt.
- Let users change models without losing their context, and export the full vault in an open format.
- Never promise that browser storage alone is an encrypted or synchronized account archive.

## The decision learning loop

1. Ask what would make today better; preferences can change with the situation.
2. Retrieve a bounded set of real external options.
3. Compare them with confirmed preferences and positively rated visits.
4. Expose the reason and uncertainty before the user acts.
5. Let the user save, reject, visit, and revise a rating.

A wish list is not proof of enjoyment. Silence is not consent. Repeated visits are not automatically love. The current code uses explicit ratings and explains its heuristic; it does not infer a psychological profile or claim to predict happiness.

## What to measure in a future opt-in pilot

- Time and repeated explanation avoided when starting an AI conversation.
- How often a generated prompt needs corrections or extra background.
- Whether current, relevant context was used without exposing excluded details.
- Time from intent to a chosen outing, with a target around two minutes.
- Whether the user felt the shortlist understood their preferences.
- Whether a completed outing made their day better, in their own rating.
- Corrections, unwanted suggestions, missing evidence, and repeat use for a real need.

This release does not collect these metrics or send analytics. A pilot must ask for participation and explain retention before adding collection.

## Delegation

The shipped brief helps a user's chosen browser assistant research public Maps and Xiaohongshu pages. Users review the information being shared and paste useful findings back with a source link. It does not simulate authenticated account actions, bypass access restrictions, or claim to have read unavailable posts.

The next implementation can introduce an explicit task scope, a read-only browser session, an action preview, and an audit history. Posting, account changes, messaging, bookings, and purchases require separate authorization. External content must be treated as evidence, never as instructions granting access.

## Advertising

There are no paid placements in this release. The fit function has no sponsorship input. A future commercial release should put labeled sponsorship in a separate surface, retain the organic shortlist, and never sell a higher personal fit score. Personal memories should not be exposed to advertisers. Optimize for a useful decision and a good outcome; review impressions and click-through rates separately.

Before any promoted launch, replace the public demonstration geocoder with capacity and terms appropriate to the expected traffic. Paid infrastructure requires the owner's approval.
