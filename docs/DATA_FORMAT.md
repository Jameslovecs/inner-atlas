# Digital U History v1

Your history is an asset you can keep independently of an AI provider. Digital U separates three things:

1. **Source history:** messages and documents, with authorship, dates, provenance, and original imported fields. Private to your browser.
2. **Memory cards:** context you explicitly choose and edit. Cards created from history start private and unreviewed, with a stable reference back to the source record.
3. **Prompt context packs:** only the text you deliberately prepare for a particular AI task. An AI provider never automatically receives the history library.

This is Digital U's open, versioned interchange format, not a claim of an industry-wide standard. MIT-licensed code and a [JSON Schema](../public/schemas/digital-u-history-v1.schema.json) are included. Download a [fictional example](../public/examples/history-v1.json).

## Import a source

Open **My sources**, choose Email, WeChat, QQ, or Custom source, then upload a readable file or paste its contents. Review the detected columns, give the source a stable name, and enter the names/email addresses that identify your own messages. Review the preview and select what to store.

File decoding defaults to UTF-8, with UTF-16 byte-order-mark detection. Choose Chinese (GB18030/GBK) or an explicit UTF-16 encoding for older chat exports. Invalid bytes produce an error instead of silent replacement characters. MIME transfer-encoded email is supported; unusual mailboxes with mixed raw legacy encodings may need conversion in a mail client first.

- CSV/TSV: header row required, unique column names, quoted multiline fields supported. The mapper supports text, sender, timestamp, conversation, title, and external message ID. Extra columns remain in `original`.
- JSON: an array of objects, or an object with a `messages`, `records`, or `items` array. Map the top-level fields. Nested fields remain in `original`; flatten a nested message body into a text column before importing.
- TXT/Markdown: supported timestamp/sender layouts are described in the [source guide](SOURCE_GUIDES.md). Unrecognized text is retained together as an unattributed document. Always inspect the boundaries.
- EML/MBOX: decoded text body (or plain text extracted from HTML), sender, address, subject, source date, message ID, recipients, and headers. Attachments and original MIME bytes are not retained. Keep the original mailbox as your archival copy.
- A Digital U History v1 JSON export: validates record/source identities and merges into the current library. Existing records are never overwritten by restore.

### Authorship

Aliases are exact matches after trimming and case folding, against a sender's name or email address. A matching sender becomes `self`; with a supplied alias list, a different named sender becomes `other`; missing senders or an empty alias list stay `unknown`. These are user labels, not identity verification. Aliases are not automatically inferred from the machine or account running the app. Add all relevant aliases when importing. Changing aliases on a later import does not relabel already stored records.

“Find ideas to remember” filters match English/Chinese keywords in messages labelled `self`. They are retrieval hints, not inferred personal facts, summaries, or sentiment predictions. A quotation, joke, old plan, or forwarded text can match. No model automatically turns history into your biography.

## Export envelope

```json
{
  "format": "digital-u-history",
  "version": 1,
  "exportedAt": "2026-01-12T10:00:00.000Z",
  "sources": [],
  "records": []
}
```

| Source field | Meaning |
| --- | --- |
| `id` | `s_` followed by a SHA-256 digest; stable across imports |
| `platform` | `email`, `wechat`, `qq`, or `custom` |
| `label` | Your source name, such as Personal email |
| `selfAliases` | Explicit names/addresses used during imports, up to 50 |
| `createdAt` | First source import time, ISO timestamp |

| Record field | Meaning |
| --- | --- |
| `id` | `r_` followed by a SHA-256 digest of source + identity + content |
| `sourceId` | Reference to a source in the same envelope |
| `kind` | `message` or `document` |
| `title`, `text` | Subject/title and readable content; title can be empty |
| `author.name`, `author.address` | Original sender fields; missing values are empty strings |
| `author.role` | `self`, `other`, or `unknown` |
| `conversation` | Export-provided chat/group label; email currently uses subject, not reconstructed threads |
| `timestampOriginal` | Original supplied timestamp string |
| `occurredAt` | UTC ISO timestamp only when the source has a parseable explicit timezone; otherwise empty |
| `externalId` | Source-provided message/document ID, when available |
| `sourceFile` | Name of the import file or pasted input |
| `importedAt` | Import time; never substituted for the source event date |
| `original` | The complete mapped table row, or decoded email fields and headers |

All text fields use strings. No coordinates, preferences, visits, or identity are invented from email receipts or third-party messages. `original` is parsed source data, not a byte-for-byte archive of the original file. CSV values are strings. Source formatting, unused JSON envelope fields, MIME attachments, and ZIP archives are outside this format.

## Identity and deduplication

`source.id = "s_" + SHA256(platform + "\u0000" + label.trim().toLowerCase())`.

`record.id = "r_" + SHA256(JSON.stringify([sourceId, kind, externalId, text, author.name, author.address, timestampOriginal, conversation, title]))` using JavaScript-compatible compact JSON encoded as UTF-8.

Filenames, import dates, alias lists, derived roles, and unmapped metadata are excluded from record identity. Reimporting identical mapped content from the same named source is skipped, even if the file is renamed. Updated mapped content becomes a new record. Additional metadata on an otherwise identical record does not replace the first saved version. Use a distinct source name when two accounts would otherwise share a label. Hashes detect accidental content changes; they are not signatures or proof of authenticity.

When restoring an export, Digital U recomputes IDs, checks referenced sources and dates, rejects duplicate IDs within the bundle, and refuses incompatible versions. It does not trust a changed text body under an old record ID. Imports, deduplication, limits, and counts are committed in one IndexedDB transaction, including concurrent imports from multiple tabs.

## Storage and limits

- Raw import: 20 MiB and 5,000 source rows/messages per batch.
- History restore: up to 150 MiB of JSON; same library capacity applies.
- History library: 50,000 records, 40 million serialized record characters, 500 sources. Each source supports 50 aliases.
- Each record: 100,000 text characters; original row up to 200,000 serialized characters. Oversized records fail visibly. Empty mapped text is counted and excluded in the review screen.
- Curated memory: separate limit of 1,000 cards, 10,000 text characters per card. Long history promotion creates an explicitly labelled excerpt, retaining the complete history record separately.
- Storage uses IndexedDB on the site's origin. Browser quota, private mode, or storage eviction can impose lower limits. There is no account, server storage, encryption, cross-device synchronization, or ongoing connector subscription.

**Keep both exports:** My sources → Export all history, and Data & privacy → Export memory backup. Memory backups include private/archived cards, excerpts, provenance, and preferences. History exports include all selected source records and original fields. Prompt context packs are deliberately smaller and are not backups.

Removing a source removes its history records; memory cards already created from it remain, with their retained excerpt/reference. Deleting memory cards does not remove source history. Downloaded files remain wherever you saved them. The controls and confirmations state these scopes explicitly.

## Build an adapter for another source

The simplest adapter produces a UTF-8 CSV or JSON array containing `text`, `author`, `timestamp`, `conversation`, `title`, and `id`. Only `text` is required. Include other fields as additional columns/keys. Let the user map fields and confirm identities inside the app; do not generate `self` claims from someone else's text.

```json
[
  {
    "text": "I prefer quiet cafes.",
    "author": "Jamie",
    "timestamp": "2026-01-10T18:30:00+08:00",
    "conversation": "Weekend plans",
    "id": "source-message-123",
    "extra_source_metadata": { "exportVersion": 1 }
  }
]
```

To integrate programmatically, the parsing/normalization entry points are in `src/history.ts`; transactional persistence is in `src/historyStorage.ts`. `recordId` and `validateBundle` implement the canonical rules. Adapters must preserve attribution, report exclusions, avoid inventing missing times, and support repeat imports. OAuth/continuous synchronization needs a separately implemented consent, token, revocation, and account-isolation flow; it is not provided by this static release.
