# Bring your history into Digital U

Start with a small, readable export. Review sender names, dates, and message boundaries before saving. The app processes imports in your browser; no personal source data belongs in this public repository.

For older Chinese TXT/CSV exports, set **File text encoding → Chinese (GB18030 / GBK)** before choosing the file. UTF-8 and UTF-16 files with a byte-order mark are detected automatically. An explicit UTF-16 option is also available. The app rejects undecodable bytes instead of silently replacing text.

## Gmail and other email

1. Open [Google Takeout](https://takeout.google.com/). Deselect other products and select **Mail**. Choose the mail data you want to export.
2. Create and download the export using the options Google offers. Unzip it on your own device.
3. In Digital U, open **My sources → Email**, and choose the `.mbox` mail file. For small individual messages, use an `.eml` export from your mail client instead.
4. Use a consistent source name, such as Personal Gmail. Enter your email addresses in the alias field, review the preview, and save.

See Google's [download-your-data instructions](https://support.google.com/accounts/answer/3024190). Account/admin restrictions and product export options may differ. Digital U does not sign in to Gmail or synchronize the mailbox. It imports message text and headers, not attachments or a byte-perfect mailbox archive. HTML-only messages are converted to plain text without loading images.

### Large mailboxes

The browser importer accepts up to 20 MiB and 5,000 messages per batch. Use a smaller mail export, or split a local MBOX with the included offline Python helper:

```sh
python3 scripts/split-mbox.py /path/to/mail.mbox --out personal-data/email-parts
```

The helper needs Python 3.10+ and only the standard library. It writes numbered MBOX parts, each at most 10 MiB / 2,000 messages by default. It does not access accounts, upload data, delete the input, or overwrite an existing output directory. If one message exceeds the limit, it stops with that message number; completed parts remain and the original mailbox is untouched. Export or handle that message separately instead of silently dropping it. Import each part under the same source name. Identical mapped records are skipped if you retry a part.

## WeChat

The shipped app accepts **readable data you supply**. It does not decrypt WeChat databases, read native backup/migration files, or provide a WeChat login connector. No compatible WeChat plugin was returned by the available plugin search during this release; this is not a claim that no integration exists anywhere.

- Copy readable messages into a TXT file, or paste them in the import screen.
- If you already have a lawful readable CSV/JSON export from a tool you trust, use the column mapper. Sender, timestamp, and body names can differ between exporters.
- Keep a separate original backup using your installed WeChat app's own help. A backup/migration operation is not automatically a readable export for Digital U.

This supported text layout splits individual messages and retains multiline bodies:

```text
[2026-01-10 18:30] Jamie: I prefer quiet cafes.
And short walks near the water.
[2026-01-10 18:31] Alex: I love crowded concerts.
```

If your copied text looks different, it may be kept as one document with unknown authorship. Review before saving. A table mapping is more precise than guessing unsupported chat layouts. Voice messages, images, stickers, and video are not transcribed.

## QQ

Use readable TXT/CSV/JSON that your version or chosen exporter provides, or copy selected conversation text. Native encrypted history backups are not supported. The app does not claim a live QQ connector or a universal built-in QQ export menu.

In addition to the bracketed layout above, this timestamp/sender layout is supported:

```text
2026-01-10 18:30:00 Jamie
I prefer quiet cafes.
2026-01-10 18:31:00 Alex
Let's meet on Saturday.
```

Version-specific backup/export instructions should come from your installed application's help. Use a mapped table if an export format differs. Unknown timezone information stays unknown.

## Other services and personal archives

Choose **Custom source** and import CSV, TSV, a JSON array, TXT, or Markdown. Map your own columns; unselected fields stay with the original row. There is no dependency on a particular model vendor. See [DATA_FORMAT.md](DATA_FORMAT.md) for the schema and adapter contract.

Google Drive documents must first be exported to a supported readable format; there is no Drive OAuth synchronization in this release. PDF, Office files, ZIP archives, proprietary databases, and rich media need a separate conversion step.

## Make history useful

1. Search by a person, phrase, conversation, or source date.
2. Try Preferences, Goals & plans, Boundaries, or Work & projects. These keyword filters look only at messages you labelled as your own.
3. Open a result. Verify who said it and whether it still applies.
4. Choose **Make a memory**, edit a concise card, and save it privately.
5. In **My memory**, review the card, choose its category and sharing setting, and mark it reviewed when appropriate.
6. In **Use with AI**, prepare a scoped prompt for the task at hand. Private cards require explicit inclusion; the full history library is never appended automatically.
