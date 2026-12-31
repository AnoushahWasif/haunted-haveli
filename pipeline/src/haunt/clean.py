"""Take everything private out of attacker text, and refuse to publish if something is left.

Addresses are replaced, not defanged: these machines were mostly hacked themselves, and in
the years since, their addresses have gone to other people. Passwords go too, because many
come from leaks of real accounts.
"""

from __future__ import annotations

import json
import re

from honeylab.events import safe_text
from honeylab.patterns import IPV4, IPV6_CANDIDATE, is_ipv6
from honeylab.redact import find_addresses

ADDRESS, PASSWORD, KEY, HIDDEN = "[address]", "[password]", "[their key]", "[hidden script]"
COMMAND_LIMIT = 220

_URL_HOST = re.compile(r"\b((?:https?|ftp|tftp)://)([^\s/'\"`;|&<>)]+)", re.IGNORECASE)
_EMAIL = re.compile(r"\b[\w.+-]+@[\w-]+(?:\.[\w-]+)+\b")
_KEY = re.compile(r"\b(ssh-(?:rsa|dss|ed25519)|ecdsa-\S+) [A-Za-z0-9+/=]{20,}(?: [^\s'\">]+)?")
_BLOB = re.compile(r"(?<![\w/.-])[A-Za-z0-9+/]{40,}={0,2}")
# A bare host given to a program that talks to one: `wget example.com/x`.
_FETCH_HOST = re.compile(
    r"\b((?:wget|curl|tftp|ftpget|ping|nc|ssh)\s(?:-\S+\s+)*)((?:[\w-]+\.)+[a-z]{2,})(?=[/\s:;]|$)",
    re.IGNORECASE,
)
_QUOTED = r"""(?P<quote>["'])(?:\\.|(?!(?P=quote)).)*(?P=quote)"""
_TO_PASSWD = re.compile(rf"echo (-e )?{_QUOTED}(?=\s*\|\s*(?:ch)?passwd)")
_PASSWORD_LIST = re.compile(r"""echo (["'])(\S+) .*?\1(?=\s*>+\s*\S*up\.txt)""")
_SUDO = re.compile(rf"(sudo -S\s*<<<\s*){_QUOTED}")
_LABELS = re.compile(r"\[(?:address|password|their key|hidden script)\]")
MIN_PASSWORD = 5  # shorter ones ("sh", "1234") match ordinary command text
# Bots also try command names and plain words as passwords. These say nothing about anyone,
# and hiding them would hide the command.
ORDINARY = frozenset(
    ["config", "enable", "ifconfig", "information", "nameserver", "nproc", "password"]
    + ["shell", "system", "terminal", "uname"]
)


def clean(text: str, passwords: frozenset[str] = frozenset()) -> str:
    """One typed command, safe to publish. `passwords` are those the same visit logged in
    with: bots write them into later commands."""
    # First, so a password can't match inside a label added below.
    for password in sorted(passwords - ORDINARY, key=len, reverse=True):
        if len(password) >= MIN_PASSWORD:
            text = text.replace(password, PASSWORD)
    text = _PASSWORD_LIST.sub(rf"echo \1\2 {PASSWORD}\1", text)
    text = _TO_PASSWD.sub(lambda m: f'echo {m.group(1) or ""}"{PASSWORD}"', text)
    text = _SUDO.sub(rf'\1"{PASSWORD}"', text)
    text = _KEY.sub(rf"\1 {KEY}", text)
    text = _BLOB.sub(HIDDEN, text)
    text = _URL_HOST.sub(rf"\1{ADDRESS}", text)
    text = _FETCH_HOST.sub(rf"\1{ADDRESS}", text)
    text = _EMAIL.sub("[email]", text)
    text = IPV4.sub(ADDRESS, text)
    text = IPV6_CANDIDATE.sub(lambda m: ADDRESS if is_ipv6(m.group()) else m.group(), text)
    return safe_text(text.strip(), COMMAND_LIMIT)


class PrivacyError(ValueError):
    """The finished file still holds something private. Says what kind, never the value."""


_GIVEN = re.compile(r"""echo (?:-e )?["']?(.*?)["']?\s*\|\s*(?:ch)?passwd""")
_LEFTOVERS = {
    "a link to a live host": re.compile(r"(?:https?|t?ftp)://(?!\[address\])", re.IGNORECASE),
    "an email address": _EMAIL,
    "a hash or key": re.compile(r"[A-Za-z0-9+/]{40,}"),
}


def gate(night: dict, passwords: frozenset[str] = frozenset()) -> str:
    """The night as JSON text, or PrivacyError. `passwords` are all those tried that night;
    none long enough to be recognisable may appear in a published command."""
    text = json.dumps(night, ensure_ascii=False, separators=(",", ":"))
    if find_addresses(text):
        raise PrivacyError("a network address")
    for what, pattern in _LEFTOVERS.items():
        if pattern.search(text):
            raise PrivacyError(what)
    typed = [step["typed"] for script in night["scripts"] for step in script["steps"]]
    for command in typed:
        given = _GIVEN.search(command)
        if given and given.group(1) != PASSWORD:
            raise PrivacyError("a password in a command")
    words = set(re.findall(r"[^\s\"'|;:<>()]+", _LABELS.sub("", "\n".join(typed))))
    if any(len(p) >= 8 for p in (words & passwords) - ORDINARY):
        raise PrivacyError("a password that was tried that night")
    return text
