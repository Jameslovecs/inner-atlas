#!/usr/bin/env python3
"""Split a local MBOX into browser-sized parts without network access."""
import argparse
import mailbox
from pathlib import Path


def split_mbox(source: Path, destination: Path, max_bytes: int, max_messages: int):
    if not source.is_file():
        raise ValueError("Input must be an existing MBOX file.")
    if destination.exists():
        raise ValueError("Choose a new output directory; existing files will not be overwritten.")
    if not 1 <= max_bytes <= 20 * 1024 * 1024 or not 1 <= max_messages <= 5000:
        raise ValueError("Use a part size of 1–20 MiB and 1–5,000 messages.")
    destination.mkdir(parents=True)
    box = mailbox.mbox(source, factory=None, create=False)
    output = None
    size = count = total = parts = 0
    try:
        for number, key in enumerate(box.iterkeys(), 1):
            # Preserve the envelope and original bytes, including MBOX escaping.
            with box.get_file(key, from_=True) as message:
                payload = message.read()
            if not payload.endswith(b"\n"):
                payload += b"\n"
            payload += b"\n"
            if len(payload) > max_bytes:
                raise ValueError(f"Message {number} exceeds the part size. Completed parts remain; the original is unchanged. Export this message separately or raise --max-mb (up to 20).")
            if output is None or count >= max_messages or size + len(payload) > max_bytes:
                if output:
                    output.close()
                parts += 1
                output = (destination / f"mail-{parts:04d}.mbox").open("xb")
                size = count = 0
            output.write(payload)
            size += len(payload)
            count += 1
            total += 1
    finally:
        if output:
            output.close()
        box.close()
    return total, parts


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("input", type=Path)
    parser.add_argument("--out", type=Path, required=True)
    parser.add_argument("--max-mb", type=int, default=10)
    parser.add_argument("--max-messages", type=int, default=2000)
    args = parser.parse_args()
    try:
        count, parts = split_mbox(args.input, args.out, args.max_mb * 1024 * 1024, args.max_messages)
    except (ValueError, OSError, mailbox.Error) as error:
        parser.exit(1, f"Stopped: {error}\n")
    print(f"Wrote {count} messages in {parts} parts. Import them under the same source name in Digital U.")


if __name__ == "__main__":
    main()
