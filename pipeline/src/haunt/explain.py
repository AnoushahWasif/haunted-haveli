"""What each command was for, in words anyone can read.

Rules, not a model: the same command always gets the same sentence, and a command no rule
knows says so instead of being guessed at. First match wins, so the order matters.
"""

from __future__ import annotations

import base64
import binascii
import re
from dataclasses import dataclass

# What the ghost does in the house, least to most serious.
ACTS = ("knock", "enter", "through", "look", "sweep", "lock", "box", "dig")


@dataclass(frozen=True, slots=True)
class Meaning:
    words: str
    act: str = "look"
    known: bool = True


_BASE64 = re.compile(r"[A-Za-z0-9+/]{40,}={0,2}")


def hidden_script(command: str) -> str | None:
    """The script a command carries as base64, decoded to text. It is only ever read."""
    if "base64" not in command:
        return None
    found = _BASE64.search(command)
    if not found:
        return None
    try:
        blob = found.group()
        return base64.b64decode(blob + "=" * (-len(blob) % 4)).decode("utf-8", "replace")
    except (binascii.Error, ValueError):
        return None


def _rule(pattern: str, words: str, act: str = "look") -> tuple[re.Pattern[str], Meaning]:
    return re.compile(pattern), Meaning(words, act)


_RULES = [
    # the crew that brings dota.tar.gz
    _rule(
        r"^echo .*>+ *\S*up\.txt",
        "Wrote down the password that opened the gate, to try on the neighbours’ doors",
    ),
    _rule(
        r"^cat \S*\.systemcache",
        "Checked for a secret mark: has this house been robbed by our gang already?",
    ),
    _rule(
        r"^echo .*> *\S*\.systemcache",
        "Left the gang’s secret mark, so the others know this house is taken",
    ),
    _rule(
        r"^echo .*> *\S*/\.var\d+$", "Scratched a tiny note, to see if anything can be written here"
    ),
    _rule(r"^cat \S*/\.var\d+", "Read the note back, to check it was really saved"),
    _rule(r"^rm -rf \S*/\.var\d+$", "Threw the test note away"),
    _rule(
        r"^rm -rf \S*dota", "Cleared out any older copy of its box, to make room for a fresh one"
    ),
    # the crew that hides as .dhpcd
    _rule(
        r"\.dhpcd -o \S+",
        "Started its hidden program and pointed it at an outside server. Those settings are the ones a crypto miner takes",
        "dig",
    ),
    _rule(r"^\S*\.dhpcd$", "Tested that its hidden program starts"),
    _rule(r"^(rm|rmdir|chattr)\b.*\.dhpcd", "Cleared the spot where it wants to hide its program"),
    _rule(
        r"^scp -t \S*\.dhpcd", "Carried in a program named to look like part of the system", "box"
    ),
    _rule(r"^rm -f /tmp/r /tmp/knrm|rm -rf /dev/shm/", "Threw away the tools it had used", "sweep"),
    _rule(r"^(~|/\S+)/[a-z0-9]{26}$", "Tested that a program with a made-up name can run here"),
    _rule(r"^rm -f (~|/\S+)/[a-z0-9]{26}$", "Threw the test program away"),
    # locks
    _rule(r"\bchpasswd\b", "Changed the password, so the owner is locked out", "lock"),
    _rule(r"\bpasswd\b", "Tried to change a password, so only it can come back", "lock"),
    _rule(r"^chattr .*/etc/shadow", "Loosened or tightened the lock on the password file", "lock"),
    _rule(
        r"HISTFILE.*ssh-\w+ ",
        "Turned off the diary the computer keeps, then hid its own key under the mat",
        "lock",
    ),
    _rule(
        r"HISTFILE|\bhistory -c\b|wtmp",
        "Turned off the diary the computer keeps, so nobody can read what it did",
        "sweep",
    ),
    _rule(
        r"^echo .*ssh-\w+ .*authorized_keys",
        "Hid its own key under the mat, to get back in without a password",
        "lock",
    ),
    _rule(r"^grep .*authorized_keys", "Checked whether its own key is already under the mat"),
    _rule(r"(mkdir|chmod) .*\.ssh\b", "Got the key drawer ready"),
    # boxes
    _rule(r"^scp -t ", "Carried in a file from outside", "box"),
    _rule(
        r"(wget|curl)\b.*https?://.*(perl|sh|chmod|\./)",
        "Fetched a program from outside and tried to run it",
        "box",
    ),
    _rule(r"(wget|curl) \S.*(https?://|\d+\.\d+\.\d+\.\d+)", "Fetched a file from outside", "box"),
    _rule(
        r"^sudo .*\.satan",
        "Tried to run the program it had just brought in, with full power",
        "box",
    ),
    _rule(
        r"^(\S*SHELL|\S*sh) /tmp/|^/tmp/\S+$",
        "Tried to run the program it had just brought in",
        "box",
    ),
    # the Mirai family, looking for a device to add to an army of them
    _rule(r"^tftp; wget;", "Checked which tools are here for carrying things in"),
    _rule(
        r"/bin/busybox|^busybox$",
        "Said a nonsense word and listened to the answer, to tell a real house from a fake one",
    ),
    _rule(
        r"^echo -e '(\\x[0-9a-fA-F]{2})+'",
        "Said a word in code and listened to the answer, to tell a real house from a fake one",
    ),
    _rule(
        r"^dd bs=|^cat \.s\b|^cat /bin/ls",
        "Looked inside a program to learn what kind of processor this is",
    ),
    _rule(r"^rm \.s; exit", "Tidied up its test file and left", "sweep"),
    _rule(
        r"^(enable|system|shell|sh|start|linuxshell|config terminal|help|ping ; sh|su)$",
        "Tried a magic word that opens a command line on cheap routers and cameras",
    ),
    # looking around
    _rule(
        r"^(Enter new UNIX password|curl: )",
        "Typed the computer’s own words back at it. Probably a bot that got confused",
    ),
    _rule(r"kill -0 ", "Checked that its program was still running"),
    _rule(r"^(wget|curl|tftp)$", "Checked which tools are here for carrying things in"),
    _rule(
        r"^(ls -lh \$\(which ls\)|which ls)$", "Checked that the tools here are real and not props"
    ),
    _rule(r"[Mm]iner", "Looked for a rival’s crypto miner already running"),
    _rule(r"ttyGSM|smsd|qmux", "Looked for a phone modem, the kind that can send text messages"),
    _rule(r"^/ip cloud print", "Asked a question only one brand of router understands"),
    _rule(r"^echo Hi \| cat", "Said hi, to see if anyone would answer"),
    _rule(r"^crontab -l", "Read the list of jobs this computer does on a timer"),
    _rule(r"^crontab -$", "Set its program to start again on a timer", "lock"),
    _rule(r"^chattr .*cron", "Unlocked the timer list, to change it"),
    _rule(r"^cat .*/rc\.local", "Read what starts when the computer is switched on"),
    _rule(
        r"^(cat /proc/cpuinfo.*wc -l|nproc)",
        "Counted the processors, to see how hard this computer could work",
    ),
    _rule(r"^(cat /proc/cpuinfo|lscpu)", "Asked what processor this is"),
    _rule(r"^free\b", "Measured the memory"),
    _rule(
        r"^(uname|cat /proc/version|cat /etc/(issue|os-release))",
        "Asked what kind of computer this is",
    ),
    _rule(r"^(top|ps)\b", "Looked at what is running"),
    _rule(r"^(w|who|last)$", "Checked if anyone else is home"),
    _rule(r"^(whoami|id)$", "Checked who the house thinks it is"),
    _rule(r"^(ifconfig|ip a|netstat|ss)\b", "Looked at the computer’s network connections"),
    _rule(r"^(echo ~|pwd)$", "Asked which room it is standing in"),
    _rule(r"^(ls|dir|cd|df|mount|cat /proc/mounts)\b", "Looked around"),
    _rule(r"^(exit|logout|quit)$", "Left"),
]

DOTA_KIT = "Opened a script hidden in scrambled text. It unpacks the box, starts hunting for other computers on the same network, then sets the gang’s kit running"
UNKNOWN = Meaning("We don’t know what this one was for", known=False)


def upload(filename: str) -> Meaning:
    return Meaning(f"Left a box in the house: {filename}", "box")


def explain(command: str) -> Meaning:
    script = hidden_script(command)
    if script and "dota.tar.gz" in script:
        return Meaning(DOTA_KIT, "dig")
    if script:
        return Meaning("Ran a script hidden in scrambled text", "box")
    text = command.strip().removeprefix("LC_ALL=C ").strip()
    for pattern, meaning in _RULES:
        if pattern.search(text):
            return meaning
    return UNKNOWN
