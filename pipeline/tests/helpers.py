"""Hand-made sessions in the dataset's format. Addresses are from the documentation ranges."""

from __future__ import annotations

import base64
import json

from honeylab.events import parse_line
from honeylab.sessions import Session, build_sessions

from haunt.convert import Visitors, cowrie_event

DAY = "2019-10-31"
KIT = base64.b64encode(
    b"#!/bin/bash\ncd /tmp\nmv /var/tmp/dota.tar.gz dota.tar.gz\ntar xf dota.tar.gz\n"
).decode()


def event(kind: str, message: str = "", at: str = "00:00:01", visitor: str = "a" * 64, **extra):
    session = extra.pop("session", "0" * 12)
    return {
        "session_id": session,
        "src_ip_identifier": visitor,
        "eventid": f"cowrie.{kind}",
        "timestamp": f"{DAY}T{at}.000000Z",
        "message": message,
        "sensor": "test",
        "username": None,
        "password": None,
        "url": None,
        **extra,
    }


def visit(
    *commands: str,
    visitor: str = "a" * 64,
    session: str = "0" * 12,
    at: str = "02:14",
    password: str = "Tr0ub4dor&3",
    accepted: bool = True,
    uploads: tuple[str, ...] = (),
) -> list[dict]:
    same = {"visitor": visitor, "session": session}
    login = "login.success" if accepted else "login.failed"
    out = [
        event("session.connect", at=f"{at}:00", **same),
        event(login, at=f"{at}:01", username="root", password=password, **same),
    ]
    for i, command in enumerate(commands):
        out.append(event("command.input", f"CMD: {command}", at=f"{at}:{2 + i:02}", **same))
    for name in uploads:
        message = f'SFTP Uploaded file "{name}" to var/lib/cowrie/downloads/x'
        out.append(event("session.file_upload", message, at=f"{at}:40", **same))
    out.append(event("session.closed", at=f"{at}:50", duration=38.2, **same))
    return out


def sessions(*visits: list[dict], visitors: Visitors | None = None) -> list[Session]:
    visitors = visitors or Visitors()
    lines = [cowrie_event(raw, visitors) for v in visits for raw in v]
    return build_sessions(parse_line(json.dumps(line)) for line in lines if line)
