"""Visitors to ghosts: what each one did in the house, and the night they all share."""

from __future__ import annotations

from collections import Counter, defaultdict
from collections.abc import Iterable
from dataclasses import dataclass
from datetime import datetime

from honeylab.attack import RULES, View
from honeylab.campaigns import find_campaigns
from honeylab.sessions import Session

from haunt.clean import clean
from haunt.explain import ACTS, explain, upload
from haunt.guards import GUARDS, still_in

SLOT = 300  # seconds per bar of the knocking chart
MAX_STEPS = 45  # commands shown per visit; the rest are counted
MIN_CREW = 3  # machines running the same thing before it's called a crew
# A name or password is listed only when this many visitors tried it: common guesses are
# public knowledge, a rare one could be somebody's.
MIN_VISITORS = 25
TOP = 8

KINDS = {
    "dig": "digger",
    "box": "giver",
    "lock": "locksmith",
    "sweep": "wanderer",
    "look": "wanderer",
    "through": "through",
    "enter": "peeker",
    "knock": "knocker",
}


@dataclass(frozen=True, slots=True)
class Step:
    at: datetime
    typed: str
    words: str
    act: str
    known: bool
    techniques: tuple[str, ...] = ()


def _techniques(session: Session) -> dict[str, list[str]]:
    """ATT&CK technique ids by the command line that shows them, from honeylab's rules."""
    import honeylab.rules  # noqa: F401  (registers the rules)

    found: dict[str, list[str]] = defaultdict(list)
    view = View(session)
    for technique, rule in RULES:
        for evidence in rule(view):
            if evidence.kind == "command" and technique.id not in found[evidence.detail]:
                found[evidence.detail].append(technique.id)
    return found


def steps(session: Session) -> list[Step]:
    """Everything typed or sent in, in order, explained and cleaned. A command run again and
    again is kept once."""
    techniques = _techniques(session)
    passwords = frozenset(a.password for a in session.logins)
    out: list[Step] = []
    previous = ""
    for command in session.commands:
        text = command.input.strip()
        # Cowrie logs `$(which ls)` as part of its line and again on its own.
        if not text or f"$({text})" in previous:
            continue
        previous = text
        meaning = explain(text)
        out.append(
            Step(
                command.timestamp,
                clean(text, passwords),
                meaning.words,
                meaning.act,
                meaning.known,
                tuple(techniques.get(command.input, ())),
            )
        )
    for sent in session.uploads:
        name = clean((sent.filename or "a file").rsplit("/", 1)[-1])
        meaning = upload(name)
        out.append(Step(sent.timestamp, name, meaning.words, meaning.act, True, ("T1105",)))
    out.sort(key=lambda s: s.at)
    kept: list[Step] = []
    seen: set[str] = set()
    for step in out:
        if step.typed not in seen:
            seen.add(step.typed)
            kept.append(step)
    return kept


def acts(session: Session, done: list[Step]) -> list[str]:
    """What the ghost does in the house, each thing once, in the order it first did it."""
    order = []
    if session.logins:
        order.append("knock")
    if session.logged_in or done or session.forwards:
        order.append("enter")
    order += [step.act for step in done]
    if session.forwards:
        order.append("through")
    return list(dict.fromkeys(order))


def deepest(done: Iterable[str]) -> int:
    return max((ACTS.index(act) for act in done), default=0)


# Where a forwarding request was headed, by port: the address isn't in the dataset.
WEB = frozenset({80, 443})
MAIL = frozenset({25, 26, 110, 143, 465, 587, 993, 995, 2525})


def heading(port: int | None) -> str:
    return "web" if port in WEB else "mail" if port in MAIL else "other"


def _through(sessions: list[Session]) -> dict | None:
    ports = Counter(f.dst_port for s in sessions for f in s.forwards)
    if not ports:
        return None
    port, _ = ports.most_common(1)[0]
    to = Counter(heading(f.dst_port) for s in sessions for f in s.forwards)
    return {"asked": ports.total(), "port": port, "to": dict(sorted(to.items()))}


def _popular(sessions: list[Session], field: str) -> list[list]:
    by: dict[str, set[str]] = defaultdict(set)
    tries: Counter[str] = Counter()
    for s in sessions:
        for attempt in s.logins:
            value = getattr(attempt, field)
            by[value].add(s.src_ip)
            tries[value] += 1
    common = [v for v in by if v and len(by[v]) >= MIN_VISITORS]
    common.sort(key=lambda v: (-len(by[v]), v))
    return [[v, len(by[v]), tries[v]] for v in common[:TOP]]


def build_night(date: str, sessions: list[Session], earlier: list[set[str]]) -> dict:
    """The night file for one day. `earlier` holds the visitors of each night before it."""
    midnight = datetime.fromisoformat(f"{date}T00:00:00+00:00")

    def second(when: datetime) -> int:
        return min(max(int((when - midnight).total_seconds()), 0), 86399)

    visits: dict[str, list[Session]] = defaultdict(list)
    for s in sessions:
        visits[s.src_ip].append(s)

    crew_of: dict[str, int] = {}
    crews = []
    for campaign in find_campaigns(sessions):
        if campaign.sources >= MIN_CREW:
            for s in campaign.sessions:
                crew_of.setdefault(s.src_ip, len(crews))
            crews.append({"machines": campaign.sources, "visits": len(campaign.sessions)})

    knocks = [0] * (86400 // SLOT)
    road = {to: [0] * (86400 // SLOT) for to in ("web", "mail", "other")}
    scripts: dict[tuple, int] = {}
    ghosts = []
    left: dict[str, list[int]] = {"box": [], "lock": [], "dig": []}
    silent = 0
    entered = 0
    guards: dict[str, dict] = {
        g: {"in": 0, "left": {"box": [], "lock": [], "dig": []}} for g in GUARDS
    }

    for source, theirs in visits.items():
        for s in theirs:
            for attempt in s.logins:
                knocks[second(attempt.timestamp) // SLOT] += 1
            for ask in s.forwards:
                road[heading(ask.dst_port)][second(ask.timestamp) // SLOT] += 1
        done = [(s, steps(s)) for s in theirs]
        told = [(s, d, acts(s, d)) for s, d in done]
        if not any(a for _, _, a in told):
            silent += 1  # connected and left without trying anything
            continue
        # Someone already inside at midnight has no login in this file, so no rule can be
        # run over them. They count as inside whatever the guard.
        unseen = {s.id for s, _, a in told if not s.logins and "enter" in a}
        inside = {g: still_in(theirs, g) | unseen for g in GUARDS}
        for s, d, _ in told:
            for act, times in left.items():
                first = next((step.at for step in d if step.act == act), None)
                if first:
                    times.append(second(first))
                    for guard, visits_in in inside.items():
                        if s.id in visits_in:
                            guards[guard]["left"][act].append(second(first))
        # The visit shown is the first one that went furthest into the house.
        shown, its_steps, its_acts = max(
            told, key=lambda v: (deepest(v[2]), len(v[1]), -v[0].start.timestamp())
        )
        script = -1
        if its_steps:
            key = tuple((t.typed, t.words, t.act, t.known, t.techniques) for t in its_steps)
            script = scripts.setdefault(key, len(scripts))
        ghost = {
            "kind": KINDS[ACTS[deepest(its_acts)]],
            "at": second(shown.start),
            "stayed": round(shown.duration, 1),
            "visits": len(theirs),
            "tries": sum(len(s.logins) for s in theirs),
            "acts": its_acts,
        }
        if script >= 0:
            ghost["script"] = script
        if source in crew_of:
            ghost["crew"] = crew_of[source]
        if any("enter" in a for _, _, a in told):
            entered += 1
            for guard, visits_in in inside.items():
                guards[guard]["in"] += bool(visits_in)
            if kept := [g for g, visits_in in inside.items() if not visits_in]:
                ghost["kept"] = kept
        if nights := sum(source in before for before in earlier):
            ghost["before"] = nights
        if ghost["kind"] == "through":
            ghost["through"] = _through(theirs)
        ghosts.append(ghost)

    ghosts.sort(key=lambda g: (g["at"], -g["tries"], g["kind"]))
    return {
        "version": 1,
        "date": date,
        "totals": {
            "visitors": len(visits),
            "visits": len(sessions),
            "tries": sum(knocks),
            "opened": sum(s.logged_in for s in sessions),
            "entered": entered,
            "silent": silent,
        },
        "knocks": knocks,
        "road": road,
        "left": {act: sorted(times) for act, times in left.items()},
        "guards": {
            g: {"in": e["in"], "left": {a: sorted(t) for a, t in e["left"].items()}}
            for g, e in guards.items()
        },
        "names": _popular(sessions, "username"),
        "passwords": _popular(sessions, "password"),
        "crews": crews,
        "ghosts": ghosts,
        "scripts": [_script(key) for key in scripts],
    }


def _script(key: tuple) -> dict:
    shown = []
    for typed, words, act, known, techniques in key[:MAX_STEPS]:
        step = {"typed": typed, "words": words, "act": act}
        if not known:
            step["unknown"] = True
        if techniques:
            step["attack"] = list(techniques)
        shown.append(step)
    script: dict = {"steps": shown}
    if len(key) > MAX_STEPS:
        script["more"] = len(key) - MAX_STEPS
    return script
