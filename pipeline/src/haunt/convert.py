"""The dataset's own format to the Cowrie events honeylab reads.

Each line of a day file is one session: `{"<session id>": [event, ...]}`, wrapped in a JSON
array that spans the file. Reading line by line keeps a 700 MB day out of memory.
"""

from __future__ import annotations

import gzip
import ipaddress
import json
import re
from collections import Counter
from collections.abc import Iterable, Iterator
from pathlib import Path

from honeylab.events import Event, EventError, parse_line

# Key exchanges, terminal sizes and the like are most of a day and say nothing a ghost needs.
_USED = {
    "cowrie.session.connect",
    "cowrie.session.closed",
    "cowrie.login.success",
    "cowrie.login.failed",
    "cowrie.command.input",
    "cowrie.session.file_download",
    "cowrie.session.file_upload",
    "cowrie.direct-tcpip.request",
}
_COPIED = ("protocol", "username", "password", "duration", "url", "shasum")
_UPLOAD_NAME = re.compile(r'Uploaded file "([^"]*)"')
_FORWARD_PORT = re.compile(r"request to .*:(\d{1,5}) from")


class Visitors:
    """Stand-in addresses for the dataset's hashed ones: honeylab needs something shaped like
    an address, and the hashes must not travel further. The same visitor keeps the same
    stand-in across nights."""

    def __init__(self) -> None:
        self._known: dict[str, str] = {}

    def address(self, hashed: str) -> str:
        if hashed not in self._known:
            first = int(ipaddress.IPv6Address("fd00::"))
            self._known[hashed] = str(ipaddress.IPv6Address(first + len(self._known) + 1))
        return self._known[hashed]


def sessions_in(lines: Iterable[str]) -> Iterator[list[dict]]:
    """The event list of each session in a day file."""
    for line in lines:
        text = line.strip()
        text = text.removeprefix("[") if text.startswith("[{") else text
        text = text.removesuffix(",")
        text = text.removesuffix("]") if text.endswith("}]") else text
        if text:
            yield from json.loads(text).values()


def cowrie_event(raw: dict, visitors: Visitors) -> dict | None:
    """One dataset event as a Cowrie log line, or None if it says nothing useful."""
    kind = raw.get("eventid")
    if kind not in _USED:
        return None
    message = raw.get("message")
    message = message if isinstance(message, str) else ""
    out = {
        "eventid": kind,
        "session": raw.get("session_id"),
        "timestamp": raw.get("timestamp"),
        "sensor": raw.get("sensor") or "",
        "src_ip": visitors.address(str(raw.get("src_ip_identifier"))),
    }
    out |= {name: raw[name] for name in _COPIED if raw.get(name) is not None}
    if kind == "cowrie.command.input":
        out["input"] = message.removeprefix("CMD: ")
    elif kind == "cowrie.session.file_download" and not out.get("url"):
        # Cowrie saves what `echo x > file` writes and logs it as a download. It isn't one.
        return None
    elif kind == "cowrie.session.file_upload":
        name = _UPLOAD_NAME.search(message)
        out["filename"] = raw.get("filename") or (name.group(1) if name else "a file")
    elif kind == "cowrie.direct-tcpip.request":
        port = _FORWARD_PORT.search(message)
        if port:
            out["dst_port"] = int(port.group(1))
    return out


def read_night(path: Path, visitors: Visitors, rejected: Counter[str] | None = None) -> list[Event]:
    events: list[Event] = []
    seen: set[str] = set()  # some days hold every event twice
    with gzip.open(path, "rt", encoding="utf-8") as lines:
        for session in sessions_in(lines):
            for raw in session:
                line = cowrie_event(raw, visitors)
                if line is None:
                    continue
                text = json.dumps(line, sort_keys=True)
                if text in seen:
                    continue
                seen.add(text)
                try:
                    events.append(parse_line(text))
                except EventError as problem:
                    if rejected is not None:
                        rejected[str(problem)] += 1
    return events
