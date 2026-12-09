# Digital U product thesis

Digital U remembers a person so they can carry a useful digital version of themselves into the world. The purpose is to support decisions that improve their day. More remembered facts and more time in the app are not goals on their own.

The first useful decision is small and frequent: “I am going to this mall or neighborhood. Given what I like and the time I have, what should I do?” A visitor chooses an aim, sees a short list with reasons, makes an outing, and later records what they enjoyed. Their explicit preferences and feedback improve the next comparison. External context is refreshed separately and always carries provenance and uncertainty.

## The learning loop

1. Ask what would make today better; preferences can change with the situation.
2. Retrieve a bounded set of real external options.
3. Compare them with confirmed preferences and positively rated visits.
4. Expose the reason and uncertainty before the user acts.
5. Let the user save, reject, visit, and revise a rating.

A wish list is not proof of enjoyment. Silence is not consent. Repeated visits are not automatically love. The current code uses explicit ratings and explains its heuristic; it does not infer a psychological profile or claim to predict happiness.

## What to measure in a future opt-in pilot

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
