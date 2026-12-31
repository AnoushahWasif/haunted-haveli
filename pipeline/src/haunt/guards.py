"""Which break-ins an ordinary defence would have stopped.

The fake servers let people in on purpose, so nothing here was really refused. But every try
was recorded in order, so each rule can be run over the tries afterwards.
"""

from __future__ import annotations

from collections import defaultdict

from honeylab.sessions import Session

# What each switch, or pair of switches, means: (block after MAX_WRONG, refuse root)
RULES = {"block": (True, False), "root": (False, True), "both": (True, True)}
MAX_WRONG = 3
GUARDS = (*RULES, "keys")


def still_in(theirs: list[Session], guard: str) -> set[str]:
    """The visits of one visitor that would still have got in, as session ids.

    Each server counts on its own, as they would in real life, and a blocked address stays
    blocked for the rest of the day. With keys only, no password opens anything.
    """
    if guard == "keys":
        return set()
    block, no_root = RULES[guard]
    tries = defaultdict(list)
    for s in theirs:
        for attempt in s.logins:
            tries[s.sensor].append((attempt.timestamp, s.id, attempt))
    inside = set()
    for on_one_server in tries.values():
        wrong = 0
        for _, visit, attempt in sorted(on_one_server, key=lambda t: t[0]):
            if block and wrong >= MAX_WRONG:
                break
            if attempt.success and not (no_root and attempt.username == "root"):
                inside.add(visit)
            else:
                wrong += 1
    return inside
