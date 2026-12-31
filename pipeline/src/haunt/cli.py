"""`haunt build`: the raw days in, public/nights/*.json out."""

from __future__ import annotations

import argparse
import json
import sys
from collections import Counter
from pathlib import Path

from honeylab.sessions import build_sessions

from haunt.clean import PrivacyError, gate
from haunt.convert import Visitors, read_night
from haunt.fetch import NIGHTS, ChecksumError, fetch
from haunt.ghosts import build_night


def build(raw: Path, out: Path) -> None:
    visitors = Visitors()
    earlier: list[set[str]] = []
    index = []
    files: dict[str, str] = {}
    for date in NIGHTS:
        rejected: Counter[str] = Counter()
        sessions = build_sessions(read_night(fetch(raw, date), visitors, rejected))
        night = build_night(date, sessions, earlier)
        passwords = frozenset(a.password for s in sessions for a in s.logins)
        files[f"{date}.json"] = gate(night, passwords)
        earlier.append({s.src_ip for s in sessions})
        kinds = Counter(g["kind"] for g in night["ghosts"])
        steps = [s for script in night["scripts"] for s in script["steps"]]
        unknown = sum("unknown" in s for s in steps)
        index.append({"date": date, "ghosts": len(night["ghosts"]), **night["totals"]})
        print(
            f"{date}: {night['totals']} {dict(kinds)} left "
            f"{ {k: len(v) for k, v in night['left'].items()} } "
            f"back again {sum('before' in g for g in night['ghosts'])}, "
            f"scripts {len(night['scripts'])}, unexplained {unknown} of {len(steps)}, "
            f"rejected {dict(rejected)}, {len(files[f'{date}.json']) // 1024} KB"
        )
    files["index.json"] = json.dumps(index, separators=(",", ":"))
    # Nothing is written until every night has passed the gate.
    out.mkdir(parents=True, exist_ok=True)
    for name, text in files.items():
        (out / name).write_text(text + "\n", encoding="utf-8", newline="\n")


def main() -> int:
    parser = argparse.ArgumentParser(prog="haunt")
    parser.add_argument("command", choices=["build"])
    parser.add_argument("--raw", type=Path, default=Path("../data/raw"))
    parser.add_argument("--out", type=Path, default=Path("../public/nights"))
    args = parser.parse_args()
    try:
        build(args.raw, args.out)
    except (PrivacyError, ChecksumError) as problem:
        print(f"Stopped, nothing written: {problem}", file=sys.stderr)
        return 1
    return 0
